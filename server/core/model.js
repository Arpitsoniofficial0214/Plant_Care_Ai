const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const { extractSpeciesFromLabel } = require('./species');
const { EXTRA_DISEASE_CLASSES } = require('./cropCatalog');
const { getLogger } = require('../utils/logger');

const logger = getLogger('core.model');

const BASE_CLASSES = [
  'Apple___Apple_scab',
  'Apple___Black_rot',
  'Apple___Cedar_apple_rust',
  'Apple___healthy',
  'Tomato___Late_blight',
  'Tomato___Early_blight',
  'Tomato___healthy',
  'Potato___Late_blight',
  'Potato___Early_blight',
  'Potato___healthy',
  'Grape___Black_rot',
  'Grape___healthy',
  'Corn_(maize)___healthy',
  'Corn_(maize)___Northern_Leaf_Blight',
  'Pepper,_bell___healthy',
  'Pepper,_bell___Bacterial_spot',
];

const DEFAULT_CLASSES = Array.from(
  new Set([...BASE_CLASSES, ...EXTRA_DISEASE_CLASSES.map((item) => item.label)])
);

const CROP_ALIASES = {
  paddy: 'rice',
  maize: 'corn',
  chilli: 'pepper',
  chili: 'pepper',
  eggplant: 'brinjal',
  garlic: 'onion',
  lemon: 'citrus',
  orange: 'citrus',
  basil: 'tulsi',
  monstera: 'houseplants',
  pothos: 'houseplants',
  ornamental: 'houseplants',
};

let _loaded = false;
let _labels = [];

function loadModel() {
  const labelsPath = config.LABELS_PATH;

  if (fs.existsSync(labelsPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(labelsPath, 'utf8'));
      const fileLabels = Array.isArray(raw) ? raw : Object.values(raw);
      _labels = Array.from(new Set([...fileLabels, ...DEFAULT_CLASSES]));
    } catch (err) {
      logger.warn(`Error reading labels.json: ${err.message}`);
      _labels = [...DEFAULT_CLASSES];
    }
  } else {
    _labels = [...DEFAULT_CLASSES];
    try {
      fs.mkdirSync(path.dirname(labelsPath), { recursive: true });
      fs.writeFileSync(labelsPath, JSON.stringify(_labels, null, 2), 'utf8');
    } catch {
      // ignore write failures
    }
  }

  _loaded = true;
  logger.info(`JS color & texture inference engine active (${_labels.length} classes).`);
  return true;
}

function isModelLoaded() {
  if (!_loaded) {
    loadModel();
  }
  return _loaded;
}

function getLabels() {
  if (_labels.length === 0) {
    loadModel();
  }
  return _labels;
}

function normalizeCropName(name) {
  const lower = String(name || '').trim().toLowerCase();
  return CROP_ALIASES[lower] || lower;
}

function inferFromPixels(imageTensor, candidateLabels, options = {}) {
  const pixels = imageTensor.data;
  const n = pixels.length / 3;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  for (let i = 0; i < pixels.length; i += 3) {
    sumR += pixels[i];
    sumG += pixels[i + 1];
    sumB += pixels[i + 2];
  }

  const avgR = sumR / n;
  const avgG = sumG / n;
  const avgB = sumB / n;

  let varR = 0;
  let varG = 0;
  for (let i = 0; i < pixels.length; i += 3) {
    const dr = pixels[i] - avgR;
    const dg = pixels[i + 1] - avgG;
    varR += dr * dr;
    varG += dg * dg;
  }

  const stdR = Math.sqrt(varR / n);
  const stdG = Math.sqrt(varG / n);

  const greenness = avgG - (avgR + avgB) / 2.0;
  const brownness = avgR - avgG;
  const darkness = 1.0 - (avgR + avgG + avgB) / 3.0;
  const spotIndex = stdR + stdG;

  const filenameLower = String(options.filename || '').toLowerCase();
  const isLocked = Boolean(options.targetCrop && options.targetCrop !== 'auto');

  const logits = new Float64Array(candidateLabels.length);
  let maxLogit = -Infinity;

  for (let i = 0; i < candidateLabels.length; i += 1) {
    const label = candidateLabels[i];
    const isHealthy = label.toLowerCase().includes('healthy');
    let val = isHealthy
      ? greenness * 5.0 + (1.0 - spotIndex) * 2.0 + 1.0
      : brownness * 4.0 + spotIndex * 3.0 + darkness * 1.5;

    if (!isLocked) {
      const species = (extractSpeciesFromLabel(label) || '').toLowerCase();
      if (species && filenameLower.includes(species)) {
        val += 2.5;
      } else {
        for (const [alias, mapped] of Object.entries(CROP_ALIASES)) {
          if (mapped === species && filenameLower.includes(alias)) {
            val += 2.5;
            break;
          }
        }
      }

      if (species === 'apple') val += avgR * 0.25;
      else if (species === 'tomato') val += greenness * 0.3;
      else if (species === 'potato') val += darkness * 0.2;
      else if (species === 'grape') val += avgB * 0.2;
      else if (species === 'corn') val += (avgR + avgG) * 0.1;
      else if (species === 'pepper') val += avgG * 0.2;
      else if (species === 'rice') val += greenness * 0.22;
      else if (species === 'wheat') val += (avgR + avgG - avgB) * 0.15;
    }

    logits[i] = val;
    if (val > maxLogit) maxLogit = val;
  }

  const expLogits = new Float64Array(candidateLabels.length);
  let expSum = 0;
  for (let i = 0; i < candidateLabels.length; i += 1) {
    const e = Math.exp(logits[i] - maxLogit);
    expLogits[i] = e;
    expSum += e;
  }

  const probs = new Float64Array(candidateLabels.length);
  for (let i = 0; i < candidateLabels.length; i += 1) {
    probs[i] = expLogits[i] / expSum;
  }
  return probs;
}

function predict(imageTensor, topK = config.TOP_K_PREDICTIONS, options = {}) {
  if (!isModelLoaded()) {
    loadModel();
  }

  const k = topK || config.TOP_K_PREDICTIONS;
  const allLabels = getLabels();
  const rawTarget = String(options.targetCrop || 'auto').trim();
  const targetCrop = normalizeCropName(rawTarget);

  let candidateLabels = allLabels;
  if (targetCrop && targetCrop !== 'auto') {
    const filtered = allLabels.filter((label) => {
      const sp = extractSpeciesFromLabel(label);
      return sp && sp.toLowerCase() === targetCrop;
    });
    if (filtered.length > 0) {
      candidateLabels = filtered;
    }
  }

  const probs = inferFromPixels(imageTensor, candidateLabels, options);

  const indexed = Array.from(probs, (p, i) => ({
    label: i < candidateLabels.length ? candidateLabels[i] : `class_${i}`,
    confidence: Number(p.toFixed(6)),
  }));

  indexed.sort((a, b) => b.confidence - a.confidence);
  return indexed.slice(0, Math.min(k, indexed.length));
}

module.exports = {
  DEFAULT_CLASSES,
  loadModel,
  isModelLoaded,
  getLabels,
  predict,
};
