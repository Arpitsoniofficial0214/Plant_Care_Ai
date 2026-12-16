require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const Plant = require('./models/Plant');
const Reminder = require('./models/Reminder');
const Diagnosis = require('./models/Diagnosis');
const ContactMessage = require('./models/ContactMessage');

async function seed() {
  try {
    await connectDB();

    let user = await User.findOne({ email: 'gardener1@example.com' });
    if (!user) {
      user = await User.create({
        name: 'gardener1',
        email: 'gardener1@example.com',
        password: 'password123',
      });
      console.log('Seeded user: gardener1@example.com');
    }

    const plantCount = await Plant.countDocuments({ user: user._id });
    if (plantCount === 0) {
      const now = new Date();
      const threeDaysAgo = new Date(now.getTime() - 3 * 86400000);
      const tenDaysAgo = new Date(now.getTime() - 10 * 86400000);

      const createdPlants = await Plant.insertMany([
        {
          user: user._id,
          name: 'Monstera Deliciosa',
          species: 'Monstera deliciosa',
          location: 'Living Room Window',
          wateringFrequencyDays: 7,
          sunlight: 'Bright indirect light',
          lastWatered: threeDaysAgo,
          notes: 'Mist leaves weekly.',
        },
        {
          user: user._id,
          name: 'Roma Tomato',
          species: 'Solanum lycopersicum',
          location: 'Balcony Planter',
          wateringFrequencyDays: 2,
          sunlight: 'Full sun (6-8 hrs)',
          lastWatered: tenDaysAgo,
          notes: 'Check lower leaves for early blight spots.',
        },
      ]);

      await Reminder.insertMany([
        {
          plant: createdPlants[0]._id,
          user: user._id,
          type: 'watered',
          nextDueDate: new Date(threeDaysAgo.getTime() + 7 * 86400000),
          isDone: false,
        },
        {
          plant: createdPlants[1]._id,
          user: user._id,
          type: 'watered',
          nextDueDate: new Date(tenDaysAgo.getTime() + 2 * 86400000),
          isDone: false,
        },
      ]);
      console.log('Seeded sample plants and reminders.');
    }

    const diagCount = await Diagnosis.countDocuments();
    if (diagCount === 0) {
      await Diagnosis.insertMany([
        {
          id: 1,
          user_id: null,
          image_name: 'demo_apple_scab.jpg',
          image_path: 'demo/demo_apple_scab.jpg',
          top_prediction: 'Apple___Apple_scab',
          top_confidence: 0.87,
          all_predictions: [
            { label: 'Apple___Apple_scab', confidence: 0.87 },
            { label: 'Apple___Black_rot', confidence: 0.08 },
          ],
          health_score: 13,
          severity: 'HIGH',
          recommendations: {
            condition: 'Apple___Apple_scab',
            severity: 'HIGH',
            health_score: 13,
            confidence: 0.87,
            recommendations: [
              { category: 'Treatment', text: 'Apply fungicide containing captan or myclobutanil.' },
            ],
          },
          created_at: '2026-01-15T10:30:00+00:00',
        },
      ]);
      await Diagnosis.syncCounter(1);
    }

    const contactCount = await ContactMessage.countDocuments();
    if (contactCount === 0) {
      await ContactMessage.create({
        name: 'Jane Grower',
        email: 'jane@grower.org',
        subject: 'Plant Care Advice',
        message: 'Need help with tomato leaf spots.',
      });
    }

    console.log('✅ Database seed completed.');
  } finally {
    await disconnectDB();
  }
}

seed();
