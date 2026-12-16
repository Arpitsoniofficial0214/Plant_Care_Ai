const SoilAnalysis = require('../models/SoilAnalysis');
const {
  GOVT_CIBRC_PORTAL,
  GOVT_AGMARKNET_PORTAL,
  GOVT_ENAM_PORTAL,
  AGRO_ZONES,
  analyzeSoilClod,
  REMEDIES_CATALOG,
  CROP_MSP_DATA,
  computeWeatherRisk,
} = require('../core/agroIntelligence');
const { validateImageFile } = require('../utils/validators');
const AppError = require('../utils/AppError');

async function getWeatherRisk(req, res, next) {
  try {
    const region = String(req.query.region || 'local').trim();
    const result = computeWeatherRisk(region, req.query.temp, req.query.humidity);
    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getSoilZones(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      data: { zones: AGRO_ZONES },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function analyzeSoil(req, res, next) {
  try {
    const agroZone = String(req.body?.agroZone || 'indo-gangetic').trim();
    let imageBuffer = null;
    let imageName = 'zone-profile';

    if (req.file) {
      imageName = req.file.originalname || 'soil-sample.jpg';
      const validation = await validateImageFile(imageName, req.file.buffer);
      if (!validation.valid) {
        return next(new AppError(validation.error, 400));
      }
      imageBuffer = req.file.buffer;
    }

    const analysis = await analyzeSoilClod(imageBuffer, agroZone);

    const record = await SoilAnalysis.create({
      user: req.user ? req.user._id : null,
      imageName,
      agroZone: analysis.agroZone,
      soilType: analysis.soilType,
      texture: analysis.texture,
      estimatedPh: analysis.estimatedPh,
      organicCarbon: analysis.organicCarbon,
      moistureStatus: analysis.moistureStatus,
      suitableCrops: analysis.suitableCrops,
      amendments: analysis.amendments,
    });

    return res.status(201).json({
      success: true,
      data: {
        ...analysis,
        id: record._id.toString(),
        imageName,
        createdAt: record.createdAt,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getSoilHistory(req, res, next) {
  try {
    const filter = req.user ? { user: req.user._id } : {};
    const items = await SoilAnalysis.find(filter).sort({ createdAt: -1 }).limit(15).lean();
    return res.status(200).json({
      success: true,
      data: { analyses: items },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getRemedies(req, res, next) {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toLowerCase();
    const crop = String(req.query.crop || '').trim().toLowerCase();

    const filtered = REMEDIES_CATALOG.filter((item) => {
      if (category && !item.category.toLowerCase().includes(category)) return false;
      if (crop && !item.crops.some((c) => c.toLowerCase().includes(crop))) return false;
      if (q) {
        const haystack = [
          item.name,
          item.category,
          ...item.targetDiseases,
          ...item.crops,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return res.status(200).json({
      success: true,
      data: {
        remedies: filtered,
        total: filtered.length,
        govtPortalUrl: GOVT_CIBRC_PORTAL,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMspPrices(req, res, next) {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim().toLowerCase();

    const stateFilter = String(req.query.state || '').trim().toLowerCase();

    const allStates = Array.from(
      new Set(
        CROP_MSP_DATA.flatMap((item) => (item.mandiRates || []).map((m) => m.state))
      )
    ).sort();

    const filtered = CROP_MSP_DATA.filter((item) => {
      if (category && category !== 'all' && !item.category.toLowerCase().includes(category)) {
        return false;
      }
      if (q) {
        const haystack = `${item.crop} ${item.hindi} ${item.category} ${item.season}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    }).map((item) => {
      if (!stateFilter || stateFilter === 'all') return item;
      return {
        ...item,
        mandiRates: (item.mandiRates || []).filter((m) =>
          m.state.toLowerCase().includes(stateFilter)
        ),
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        prices: filtered,
        total: filtered.length,
        states: allStates,
        officialPortals: {
          agmarknet: GOVT_AGMARKNET_PORTAL,
          enam: GOVT_ENAM_PORTAL,
        },
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

function splitTextForTts(text, maxLen = 170) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[।.!?])\s+/);
  const chunks = [];
  let current = '';

  for (const s of sentences) {
    if ((current ? `${current} ${s}` : s).length <= maxLen) {
      current = current ? `${current} ${s}` : s;
    } else {
      if (current) chunks.push(current);
      if (s.length <= maxLen) {
        current = s;
      } else {
        for (let i = 0; i < s.length; i += maxLen) {
          chunks.push(s.slice(i, i + maxLen));
        }
        current = '';
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function synthesizeTts(req, res, next) {
  try {
    const text = String(req.query.text || '').trim();
    const lang = req.query.lang === 'hi' ? 'hi' : 'en';
    if (!text) {
      return next(new AppError('Text is required for TTS.', 400));
    }

    const chunks = splitTextForTts(text, 170).slice(0, 12);
    const buffers = [];

    for (const chunk of chunks) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodeURIComponent(
        chunk
      )}`;
      const ttsRes = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });
      if (!ttsRes.ok) {
        throw new AppError(`TTS upstream error (${ttsRes.status})`, 502);
      }
      const arrBuf = await ttsRes.arrayBuffer();
      buffers.push(Buffer.from(arrBuf));
    }

    const audioBuffer = Buffer.concat(buffers);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', audioBuffer.length);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(audioBuffer);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getWeatherRisk,
  getSoilZones,
  analyzeSoil,
  getSoilHistory,
  getRemedies,
  getMspPrices,
  synthesizeTts,
};
