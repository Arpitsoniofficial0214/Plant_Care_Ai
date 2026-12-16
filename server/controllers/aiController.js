const mongoose = require('mongoose');
const Plant = require('../models/Plant');
const CareLog = require('../models/CareLog');
const ChatHistory = require('../models/ChatHistory');
const AppError = require('../utils/AppError');

function buildSystemPrompt(plant, recentLogs) {
  let prompt =
    'You are Plant Care AI, a concise and practical botanical assistant. Give clear, actionable plant care advice.';

  if (plant) {
    const details = [
      `Plant Name: ${plant.name}`,
      plant.species ? `Species: ${plant.species}` : null,
      plant.location ? `Location: ${plant.location}` : null,
      `Watering Frequency: every ${plant.wateringFrequencyDays} days`,
      plant.sunlight ? `Sunlight: ${plant.sunlight}` : null,
      plant.lastWatered ? `Last Watered: ${new Date(plant.lastWatered).toISOString().slice(0, 10)}` : 'Last Watered: unknown',
      plant.notes ? `Notes: ${plant.notes}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    prompt += `\n\nPlant Context:\n${details}`;

    if (recentLogs && recentLogs.length > 0) {
      const logLines = recentLogs
        .map((l) => `- ${new Date(l.date).toISOString().slice(0, 10)}: ${l.type}${l.note ? ` (${l.note})` : ''}`)
        .join('\n');
      prompt += `\n\nRecent Care Logs:\n${logLines}`;
    }
  }

  return prompt;
}

async function callExternalAI({ apiKey, systemPrompt, historyMessages, userMessage }) {
  const isGeminiKey = apiKey.startsWith('AIza');
  const customUrl = process.env.AI_API_URL;

  if (isGeminiKey && !customUrl) {
    const model = process.env.AI_MODEL || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const contents = [
      ...historyMessages.slice(-10).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
      { role: 'user', parts: [{ text: userMessage }] },
    ];

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new AppError(`AI provider request failed (${res.status}): ${errBody.slice(0, 200)}`, 502);
    }

    const json = await res.json();
    const reply =
      json?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
    if (!reply) {
      throw new AppError('AI provider returned an empty response.', 502);
    }
    return reply;
  }

  // OpenAI / OpenAI-compatible Chat Completions endpoint
  const url = customUrl || 'https://api.openai.com/v1/chat/completions';
  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  const messages = [
    { role: 'system', content: systemPrompt },
    ...historyMessages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new AppError(`AI provider request failed (${res.status}): ${errBody.slice(0, 200)}`, 502);
  }

  const json = await res.json();
  const reply = json?.choices?.[0]?.message?.content || '';
  if (!reply) {
    throw new AppError('AI provider returned an empty response.', 502);
  }
  return reply;
}

async function chat(req, res, next) {
  try {
    const apiKey = process.env.AI_API_KEY;
    if (!apiKey) {
      return next(
        new AppError(
          'AI_API_KEY is not configured on the server. Add AI_API_KEY to .env to enable AI chat.',
          503
        )
      );
    }

    const { message, plantId } = req.body;
    let plant = null;
    let recentLogs = [];

    if (plantId) {
      if (!mongoose.Types.ObjectId.isValid(plantId)) {
        return next(new AppError('Invalid plantId.', 400));
      }
      plant = await Plant.findOne({ _id: plantId, user: req.user._id }).lean();
      if (!plant) {
        return next(new AppError('Plant not found.', 404));
      }
      recentLogs = await CareLog.find({ plant: plant._id, user: req.user._id })
        .sort({ date: -1 })
        .limit(5)
        .lean();
    }

    const chatFilter = {
      user: req.user._id,
      plant: plant ? plant._id : null,
    };

    let chatDoc = await ChatHistory.findOne(chatFilter);
    if (!chatDoc) {
      chatDoc = new ChatHistory({
        ...chatFilter,
        messages: [],
      });
    }

    const systemPrompt = buildSystemPrompt(plant, recentLogs);
    const reply = await callExternalAI({
      apiKey,
      systemPrompt,
      historyMessages: chatDoc.messages,
      userMessage: message,
    });

    const now = new Date();
    chatDoc.messages.push(
      { role: 'user', content: message, createdAt: now },
      { role: 'assistant', content: reply, createdAt: new Date() }
    );
    await chatDoc.save();

    return res.status(200).json({
      success: true,
      data: {
        reply,
        chatId: chatDoc._id.toString(),
        plantId: plant ? plant._id.toString() : null,
        messages: chatDoc.messages,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const filter = { user: req.user._id };
    if (req.query.plantId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.plantId)) {
        return next(new AppError('Invalid plantId.', 400));
      }
      filter.plant = req.query.plantId;
    }

    const histories = await ChatHistory.find(filter)
      .populate('plant', 'name species photoUrl location')
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { histories },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  chat,
  getHistory,
};
