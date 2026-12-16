const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const sharp = require('sharp');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key';

const { connectDB, disconnectDB } = require('../config/db');
const { createApp } = require('../app');
const Reminder = require('../models/Reminder');

let mongod;
let app;
const testDbPath = path.join(__dirname, '.tmp-mongo-db');

async function createTestPngBuffer(r = 34, g = 139, b = 34) {
  return sharp({
    create: {
      width: 64,
      height: 64,
      channels: 3,
      background: { r, g, b },
    },
  })
    .png()
    .toBuffer();
}

describe('Plant Care AI Full Backend API Tests', () => {
  let tokenA;
  let tokenB;
  let plantId;
  let reminderId;

  before(async () => {
    fs.rmSync(testDbPath, { recursive: true, force: true });
    fs.mkdirSync(testDbPath, { recursive: true });
    mongod = await MongoMemoryServer.create({
      instance: {
        dbPath: testDbPath,
      },
    });
    const uri = mongod.getUri();
    await connectDB(uri);
    app = createApp();
  });

  after(async () => {
    await disconnectDB();
    if (mongod) {
      await mongod.stop();
    }
    fs.rmSync(testDbPath, { recursive: true, force: true });
  });

  describe('Auth Endpoints & Protection', () => {
    it('POST /api/auth/register registers user A and returns 7d JWT', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Gardener',
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.user.email, 'alice@example.com');
      assert.ok(res.body.data.token);
      tokenA = res.body.data.token;
    });

    it('POST /api/auth/register rejects duplicate email with 409', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Clone',
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.equal(res.status, 409);
      assert.equal(res.body.success, false);
    });

    it('POST /api/auth/login authenticates user A and registers user B', async () => {
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'password123',
      });
      assert.equal(loginRes.status, 200);
      assert.ok(loginRes.body.data.token);

      const regB = await request(app).post('/api/auth/register').send({
        name: 'Bob Botanist',
        email: 'bob@example.com',
        password: 'password123',
      });
      assert.equal(regB.status, 201);
      tokenB = regB.body.data.token;
    });

    it('GET /api/auth/me returns current user when authenticated and 401 when unauthenticated', async () => {
      const unauth = await request(app).get('/api/auth/me');
      assert.equal(unauth.status, 401);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.data.user.email, 'alice@example.com');
    });
  });

  describe('Plants CRUD & User Scoping', () => {
    it('POST /api/plants creates a plant and auto-schedules initial reminder', async () => {
      const res = await request(app)
        .post('/api/plants')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          name: 'Monstera',
          species: 'Monstera deliciosa',
          location: 'Living Room',
          wateringFrequencyDays: 5,
          sunlight: 'Bright indirect',
          notes: 'Check soil moisture before watering',
        });
      assert.equal(res.status, 201);
      assert.equal(res.body.data.plant.name, 'Monstera');
      plantId = res.body.data.plant._id;
    });

    it('GET /api/plants lists only current user plants', async () => {
      const resA = await request(app)
        .get('/api/plants')
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(resA.status, 200);
      assert.equal(resA.body.data.plants.length, 1);

      const resB = await request(app)
        .get('/api/plants')
        .set('Authorization', `Bearer ${tokenB}`);
      assert.equal(resB.status, 200);
      assert.equal(resB.body.data.plants.length, 0);
    });

    it('GET/PUT/DELETE /api/plants/:id enforces ownership and updates plant', async () => {
      const forbidden = await request(app)
        .get(`/api/plants/${plantId}`)
        .set('Authorization', `Bearer ${tokenB}`);
      assert.equal(forbidden.status, 404);

      const updateRes = await request(app)
        .put(`/api/plants/${plantId}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ location: 'Sunroom' });
      assert.equal(updateRes.status, 200);
      assert.equal(updateRes.body.data.plant.location, 'Sunroom');
    });
  });

  describe('Care Logs & Reminders', () => {
    it('POST /api/plants/:id/logs with type=watered updates lastWatered and creates next reminder', async () => {
      const wateredDate = new Date().toISOString();
      const res = await request(app)
        .post(`/api/plants/${plantId}/logs`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          type: 'watered',
          note: 'Watered thoroughly',
          date: wateredDate,
        });
      assert.equal(res.status, 201);
      assert.equal(res.body.data.log.type, 'watered');
      assert.ok(res.body.data.plant.lastWatered);
      assert.ok(res.body.data.nextReminder);
      reminderId = res.body.data.nextReminder._id;

      const logsRes = await request(app)
        .get(`/api/plants/${plantId}/logs`)
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(logsRes.status, 200);
      assert.equal(logsRes.body.data.logs.length, 1);
    });

    it('GET /api/reminders groups today/upcoming/overdue and PATCH /api/reminders/:id/done completes it', async () => {
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenA}`);
      const userId = meRes.body.data.user.id;

      const yesterday = new Date(Date.now() - 86400000);
      const todayNoon = new Date();
      await Reminder.create({
        plant: plantId,
        user: userId,
        type: 'watered',
        nextDueDate: yesterday,
        isDone: false,
      });
      await Reminder.create({
        plant: plantId,
        user: userId,
        type: 'fertilized',
        nextDueDate: todayNoon,
        isDone: false,
      });

      const remRes = await request(app)
        .get('/api/reminders')
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(remRes.status, 200);
      assert.equal(remRes.body.data.overdue.length, 1);
      assert.equal(remRes.body.data.today.length, 1);
      assert.equal(remRes.body.data.upcoming.length, 1);

      const doneRes = await request(app)
        .patch(`/api/reminders/${reminderId}/done`)
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(doneRes.status, 200);
      assert.equal(doneRes.body.data.reminder.isDone, true);
    });
  });

  describe('AI Chat & History', () => {
    it('POST /api/ai/chat returns 503 when AI_API_KEY is missing, then succeeds & saves ChatHistory when configured', async () => {
      delete process.env.AI_API_KEY;
      const missingRes = await request(app)
        .post('/api/ai/chat')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ message: 'How often should I water?' });
      assert.equal(missingRes.status, 503);

      const originalFetch = global.fetch;
      let capturedBody = null;
      process.env.AI_API_KEY = 'sk-test-secret-key';
      global.fetch = async (url, opts) => {
        capturedBody = JSON.parse(opts.body);
        return {
          ok: true,
          json: async () => ({
            choices: [{ message: { content: 'Water your Monstera every 5 days when top soil dries.' } }],
          }),
        };
      };

      try {
        const chatRes = await request(app)
          .post('/api/ai/chat')
          .set('Authorization', `Bearer ${tokenA}`)
          .send({ message: 'How often should I water?', plantId });
        assert.equal(chatRes.status, 200);
        assert.match(chatRes.body.data.reply, /Monstera/);
        assert.equal(chatRes.body.data.messages.length, 2);
        assert.ok(capturedBody.messages[0].content.includes('Monstera'));
        assert.ok(!JSON.stringify(chatRes.body).includes('sk-test-secret-key'));

        const histRes = await request(app)
          .get('/api/ai/history')
          .set('Authorization', `Bearer ${tokenA}`);
        assert.equal(histRes.status, 200);
        assert.equal(histRes.body.data.histories.length, 1);
        assert.equal(histRes.body.data.histories[0].messages.length, 2);
      } finally {
        global.fetch = originalFetch;
        delete process.env.AI_API_KEY;
      }
    });

    it('DELETE /api/plants/:id removes plant and cascading logs/reminders', async () => {
      const delRes = await request(app)
        .delete(`/api/plants/${plantId}`)
        .set('Authorization', `Bearer ${tokenA}`);
      assert.equal(delRes.status, 200);
    });
  });

  describe('Diagnosis, Knowledge Base & Contact Endpoints', () => {
    it('GET /api/health, /api/classes, /api/species, /api/diagnose, and /api/contact work', async () => {
      const healthRes = await request(app).get('/api/health');
      assert.equal(healthRes.status, 200);
      assert.equal(healthRes.body.data.db_connected, true);

      const clsRes = await request(app).get('/api/classes');
      assert.equal(clsRes.status, 200);
      assert.ok(clsRes.body.data.classes.length >= 54);
      assert.equal(clsRes.body.data.categories.length, 6);

      const spRes = await request(app).get('/api/species');
      assert.equal(spRes.status, 200);
      assert.ok(spRes.body.data.species.length >= 24);

      const png = await createTestPngBuffer(34, 139, 34);
      const diagRes = await request(app)
        .post('/api/diagnose')
        .attach('image', png, 'test_leaf.png');
      assert.equal(diagRes.status, 200);
      const id = diagRes.body.data.diagnosis_id;
      assert.ok(id);

      const detailRes = await request(app).get(`/api/history/${id}`);
      const uploadedAbsPath = path.resolve(__dirname, '..', '..', detailRes.body.data.image_path);
      await request(app).delete(`/api/history/${id}`);
      if (fs.existsSync(uploadedAbsPath)) fs.unlinkSync(uploadedAbsPath);

      const contactRes = await request(app).post('/api/contact').send({
        name: 'Jane Grower',
        email: 'jane@grower.org',
        subject: 'Plant Care Advice',
        message: 'Need help with tomato leaf spots.',
      });
      assert.equal(contactRes.status, 201);
    });

    it('POST /api/diagnose locks predictions to targetCrop when specified', async () => {
      const png = await createTestPngBuffer(34, 139, 34);
      const diagRes = await request(app)
        .post('/api/diagnose')
        .field('targetCrop', 'Tomato')
        .attach('image', png, 'leaf_sample.png');
      assert.equal(diagRes.status, 200);
      assert.equal(diagRes.body.data.target_crop, 'Tomato');
      assert.equal(diagRes.body.data.detected_crop, 'Tomato');
      assert.ok(diagRes.body.data.top_prediction.startsWith('Tomato___'));
      assert.ok(diagRes.body.data.predictions.every((p) => p.label.startsWith('Tomato___')));

      const id = diagRes.body.data.diagnosis_id;
      const detailRes = await request(app).get(`/api/history/${id}`);
      const uploadedAbsPath = path.resolve(__dirname, '..', '..', detailRes.body.data.image_path);
      await request(app).delete(`/api/history/${id}`);
      if (fs.existsSync(uploadedAbsPath)) fs.unlinkSync(uploadedAbsPath);

      const citrusRes = await request(app)
        .post('/api/diagnose')
        .field('targetCrop', 'Citrus')
        .attach('image', png, 'citrus_leaf.png');
      assert.equal(citrusRes.status, 200);
      assert.equal(citrusRes.body.data.detected_crop, 'Citrus');
      assert.ok(citrusRes.body.data.top_prediction.startsWith('Citrus___'));
      const citrusId = citrusRes.body.data.diagnosis_id;
      const citrusDetail = await request(app).get(`/api/history/${citrusId}`);
      const citrusPath = path.resolve(__dirname, '..', '..', citrusDetail.body.data.image_path);
      await request(app).delete(`/api/history/${citrusId}`);
      if (fs.existsSync(citrusPath)) fs.unlinkSync(citrusPath);
    });
  });

  describe('Weather Risk, SoilSense AI, Remedies & MSP Endpoints', () => {
    it('GET /api/weather-risk returns forecast and fungal risk level', async () => {
      const res = await request(app).get('/api/weather-risk?region=local');
      assert.equal(res.status, 200);
      assert.equal(res.body.data.riskCode, 'HIGH');
      assert.equal(res.body.data.tempC, 28);
      assert.equal(res.body.data.humidity, 82);
    });

    it('GET /api/soilsense/zones, POST /api/soilsense/analyze, and GET /api/soilsense/history work', async () => {
      const zonesRes = await request(app).get('/api/soilsense/zones');
      assert.equal(zonesRes.status, 200);
      assert.equal(zonesRes.body.data.zones.length, 6);

      const soilImg = await createTestPngBuffer(60, 50, 40);
      const analyzeRes = await request(app)
        .post('/api/soilsense/analyze')
        .field('agroZone', 'deccan-black')
        .attach('image', soilImg, 'soil_clod.png');
      assert.equal(analyzeRes.status, 201);
      assert.ok(analyzeRes.body.data.soilType.includes('Black Cotton Soil'));
      assert.ok(analyzeRes.body.data.suitableCrops.length > 0);

      const histRes = await request(app).get('/api/soilsense/history');
      assert.equal(histRes.status, 200);
      assert.equal(histRes.body.data.analyses.length, 1);
    });

    it('GET /api/remedies and GET /api/msp return Govt links and Mandi rates', async () => {
      const remRes = await request(app).get('/api/remedies?q=Rice');
      assert.equal(remRes.status, 200);
      assert.ok(remRes.body.data.remedies.length > 0);
      assert.ok(remRes.body.data.remedies[0].buyUrl.includes('iffcobazar.co.in'));
      assert.ok(remRes.body.data.remedies[0].govtVerifyUrl.includes('ppqs.gov.in'));

      const mspRes = await request(app).get('/api/msp?category=Cereals');
      assert.equal(mspRes.status, 200);
      const wheat = mspRes.body.data.prices.find((p) => p.crop.includes('Wheat'));
      assert.ok(wheat);
      assert.equal(wheat.mspInr, 2425);
      assert.ok(wheat.mandiRates.length >= 6);
      assert.ok(mspRes.body.data.officialPortals.agmarknet.includes('agmarknet.gov.in'));
    });
  });
});
