const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const config = require('../config/env');
const Diagnosis = require('../models/Diagnosis');
const ContactMessage = require('../models/ContactMessage');
const modelModule = require('../core/model');
const { diagnoseImage, listSupportedClasses } = require('../core/classifier');
const { KNOWLEDGE_BASE, getRecommendation } = require('../core/careRecommender');
const { getSeverity } = require('../core/health');
const { SPECIES_DB } = require('../core/species');
const { CROP_CATEGORIES } = require('../core/cropCatalog');
const {
  validateImageFile,
  validateClassName,
  validatePagination,
} = require('../utils/validators');
const AppError = require('../utils/AppError');
const { getLogger } = require('../utils/logger');

const logger = getLogger('controllers.legacy');

function buildDiagnosisLookup(rawId) {
  const numericId = Number(rawId);
  if (Number.isInteger(numericId) && String(numericId) === String(rawId)) {
    return { id: numericId };
  }
  if (mongoose.Types.ObjectId.isValid(rawId)) {
    return { _id: rawId };
  }
  return null;
}

function formatDiagnosis(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  return {
    ...plain,
    _id: plain._id ? plain._id.toString() : undefined,
    user_id: plain.user_id ? plain.user_id.toString() : null,
  };
}

async function getHealth(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        model_loaded: modelModule.isModelLoaded(),
        labels_path: config.LABELS_PATH,
        db_connected: mongoose.connection.readyState === 1,
        version: '1.0.0',
        stack: 'MERN',
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function diagnose(req, res, next) {
  try {
    if (!req.file) {
      return next(new AppError("No image file provided. Use field name 'image'.", 400));
    }

    const originalName = req.file.originalname || '';
    if (!originalName) {
      return next(new AppError('Empty filename — please select a file.', 400));
    }

    const fileBuffer = req.file.buffer;
    const validation = await validateImageFile(originalName, fileBuffer);
    if (!validation.valid) {
      return next(new AppError(validation.error, 400));
    }

    if (!modelModule.isModelLoaded()) {
      modelModule.loadModel();
    }

    const ext = path.extname(originalName).toLowerCase() || '.png';
    const uniqueName = `${crypto.randomUUID().replace(/-/g, '')}${ext}`;
    const savePath = path.join(config.UPLOAD_FOLDER, uniqueName);

    fs.mkdirSync(config.UPLOAD_FOLDER, { recursive: true });
    fs.writeFileSync(savePath, fileBuffer);

    const targetCrop = String(req.body?.targetCrop || 'auto').trim() || 'auto';
    const result = await diagnoseImage(fileBuffer, {
      targetCrop,
      filename: originalName,
    });

    try {
      const record = await Diagnosis.create({
        user_id: req.user ? req.user._id : null,
        image_name: originalName,
        image_path: `data/uploads/${uniqueName}`,
        top_prediction: result.top_prediction,
        top_confidence: result.top_confidence,
        all_predictions: result.predictions,
        health_score: result.health_score,
        severity: result.severity,
        target_crop: result.target_crop,
        detected_crop: result.detected_crop,
        recommendations: result.recommendations,
        created_at: new Date().toISOString(),
      });
      result.diagnosis_id = record.id;
    } catch (dbErr) {
      logger.error(`Failed to save diagnosis to MongoDB: ${dbErr.message}`);
      result.diagnosis_id = null;
    }

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getDiagnosisHistory(req, res, next) {
  try {
    const page = Number(req.query.page || 1);
    const perPage = Number(req.query.per_page || 20);

    if (!Number.isInteger(page) || !Number.isInteger(perPage)) {
      return next(new AppError('page and per_page must be integers.', 400));
    }

    const validation = validatePagination(page, perPage);
    if (!validation.valid) {
      return next(new AppError(validation.error, 400));
    }

    const filter = {};
    if (req.query.scope === 'user' && req.user) {
      filter.user_id = req.user._id;
    }

    const total = await Diagnosis.countDocuments(filter);
    const offset = (page - 1) * perPage;
    const rows = await Diagnosis.find(filter)
      .sort({ created_at: -1, id: -1 })
      .skip(offset)
      .limit(perPage)
      .lean();

    const items = rows.map(formatDiagnosis);
    const pages = Math.max(1, Math.ceil(total / perPage));

    return res.status(200).json({
      success: true,
      data: {
        diagnoses: items,
        items,
        total,
        page,
        per_page: perPage,
        pages,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getDiagnosisStats(req, res, next) {
  try {
    const filter = {};
    if (req.query.scope === 'user' && req.user) {
      filter.user_id = req.user._id;
    }

    const total = await Diagnosis.countDocuments(filter);
    const healthyCount = await Diagnosis.countDocuments({
      ...filter,
      top_prediction: { $regex: /healthy/i },
    });
    const diseasedCount = total - healthyCount;

    const topDiseaseAgg = await Diagnosis.aggregate([
      {
        $match: {
          ...filter,
          top_prediction: { $not: /healthy/i },
        },
      },
      { $group: { _id: '$top_prediction', cnt: { $sum: 1 } } },
      { $sort: { cnt: -1 } },
      { $limit: 1 },
    ]);

    const topDisease = topDiseaseAgg.length > 0 ? topDiseaseAgg[0]._id : 'N/A';
    const healthyPct = total > 0 ? Number(((healthyCount / total) * 100).toFixed(1)) : 0.0;

    return res.status(200).json({
      success: true,
      data: {
        total,
        healthy_count: healthyCount,
        diseased_count: diseasedCount,
        healthy_pct: healthyPct,
        top_disease: topDisease,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getDiagnosisDetail(req, res, next) {
  try {
    const lookup = buildDiagnosisLookup(req.params.id);
    if (!lookup) {
      return next(new AppError(`Diagnosis ${req.params.id} not found.`, 404));
    }
    const record = await Diagnosis.findOne(lookup).lean();
    if (!record) {
      return next(new AppError(`Diagnosis ${req.params.id} not found.`, 404));
    }
    return res.status(200).json({
      success: true,
      data: formatDiagnosis(record),
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteDiagnosis(req, res, next) {
  try {
    const lookup = buildDiagnosisLookup(req.params.id);
    if (!lookup) {
      return next(new AppError(`Diagnosis ${req.params.id} not found.`, 404));
    }
    const deleted = await Diagnosis.findOneAndDelete(lookup);
    if (!deleted) {
      return next(new AppError(`Diagnosis ${req.params.id} not found.`, 404));
    }
    return res.status(200).json({
      success: true,
      data: { deleted_id: deleted.id, message: 'Diagnosis deleted.' },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getClasses(req, res, next) {
  try {
    const classes = listSupportedClasses();
    return res.status(200).json({
      success: true,
      data: {
        classes,
        categories: CROP_CATEGORIES,
        total: classes.length,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getSpecies(req, res, next) {
  try {
    const speciesList = Object.entries(SPECIES_DB).map(([name, info]) => ({
      name,
      ...info,
    }));
    return res.status(200).json({
      success: true,
      data: {
        species: speciesList,
        kb_count: Object.keys(KNOWLEDGE_BASE).length,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getRecommendations(req, res, next) {
  try {
    let className = req.params.className;
    const validation = validateClassName(className);
    if (!validation.valid) {
      return next(new AppError(validation.error, 400));
    }

    if (!Object.prototype.hasOwnProperty.call(KNOWLEDGE_BASE, className)) {
      const match = Object.keys(KNOWLEDGE_BASE).find(
        (k) => k.toLowerCase() === className.toLowerCase()
      );
      if (match) {
        className = match;
      } else {
        return next(new AppError(`Class '${className}' not found in knowledge base.`, 404));
      }
    }

    const severity = getSeverity(className);
    const isHealthy = className.toLowerCase().includes('healthy');
    const healthScore = isHealthy ? 95 : 30;
    const recs = getRecommendation(className, 0.9, healthScore, severity);
    return res.status(200).json({
      success: true,
      data: recs,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function submitContact(req, res, next) {
  try {
    const saved = await ContactMessage.create({
      ...req.body,
      created_at: new Date().toISOString(),
    });
    return res.status(201).json({
      success: true,
      data: {
        id: saved._id.toString(),
        name: saved.name,
        email: saved.email,
        subject: saved.subject,
        message:
          'Thank you for reaching out! Your message has been sent successfully. Our team will get back to you shortly.',
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getHealth,
  diagnose,
  getDiagnosisHistory,
  getDiagnosisStats,
  getDiagnosisDetail,
  deleteDiagnosis,
  getClasses,
  getSpecies,
  getRecommendations,
  submitContact,
};
