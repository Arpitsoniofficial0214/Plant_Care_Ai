const config = require('../config/env');
const { EXTRA_DISEASE_CLASSES } = require('./cropCatalog');
const { getLogger } = require('../utils/logger');

const logger = getLogger('core.health');

const SEVERITY_MAP = {
  // Apple
  'Apple___Apple_scab': 'HIGH',
  'Apple___Black_rot': 'HIGH',
  'Apple___Cedar_apple_rust': 'MEDIUM',
  'Apple___healthy': 'LOW',
  // Tomato
  'Tomato___Late_blight': 'HIGH',
  'Tomato___Early_blight': 'MEDIUM',
  'Tomato___Leaf_Miner': 'MEDIUM',
  'Tomato___Septoria_leaf_spot': 'MEDIUM',
  'Tomato___Spider_mites Two-spotted_spider_mite': 'MEDIUM',
  'Tomato___Target_Spot': 'MEDIUM',
  'Tomato___Tomato_mosaic_virus': 'HIGH',
  'Tomato___Tomato_Yellow_Leaf_Curl_Virus': 'HIGH',
  'Tomato___Bacterial_spot': 'HIGH',
  'Tomato___healthy': 'LOW',
  // Potato
  'Potato___Late_blight': 'HIGH',
  'Potato___Early_blight': 'MEDIUM',
  'Potato___healthy': 'LOW',
  // Grape
  'Grape___Black_rot': 'HIGH',
  'Grape___Esca_(Black_Measles)': 'HIGH',
  'Grape___Leaf_blight_(Isariopsis_Leaf_Spot)': 'MEDIUM',
  'Grape___healthy': 'LOW',
  // Corn
  'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot': 'MEDIUM',
  'Corn_(maize)___Common_rust_': 'MEDIUM',
  'Corn_(maize)___Northern_Leaf_Blight': 'HIGH',
  'Corn_(maize)___healthy': 'LOW',
  // Pepper
  'Pepper,_bell___Bacterial_spot': 'HIGH',
  'Pepper,_bell___healthy': 'LOW',
  // Strawberry
  'Strawberry___Leaf_scorch': 'MEDIUM',
  'Strawberry___healthy': 'LOW',
  // Cherry
  'Cherry_(including_sour)___Powdery_mildew': 'MEDIUM',
  'Cherry_(including_sour)___healthy': 'LOW',
  // Peach
  'Peach___Bacterial_spot': 'HIGH',
  'Peach___healthy': 'LOW',
  // Squash
  'Squash___Powdery_mildew': 'MEDIUM',
  // Soybean
  'Soybean___healthy': 'LOW',
  // Raspberry
  'Raspberry___healthy': 'LOW',
  // Blueberry
  'Blueberry___healthy': 'LOW',
  // Orange
  'Orange___Haunglongbing_(Citrus_greening)': 'HIGH',
};

for (const item of EXTRA_DISEASE_CLASSES) {
  SEVERITY_MAP[item.label] = item.severity;
}

function getSeverity(label) {
  if (Object.prototype.hasOwnProperty.call(SEVERITY_MAP, label)) {
    return SEVERITY_MAP[label];
  }
  if (label && label.toLowerCase().includes('healthy')) {
    return 'LOW';
  }
  logger.warn(`Unknown label '${label}' — defaulting severity to MEDIUM.`);
  return 'MEDIUM';
}

function computeHealthScore(label, confidence) {
  if (label && label.toLowerCase().includes('healthy')) {
    const score = 90 + Math.round(confidence * 10);
    return Math.min(score, 100);
  }
  const score = Math.round(100 * (1.0 - confidence));
  return Math.max(0, Math.min(score, 79));
}

function assessHealth(predictions, threshold = config.CONFIDENCE_THRESHOLD) {
  const thresh = threshold !== null && threshold !== undefined ? threshold : config.CONFIDENCE_THRESHOLD;

  if (!predictions || predictions.length === 0) {
    return {
      label: 'Unknown',
      confidence: 0.0,
      health_score: 0,
      severity: 'HIGH',
      uncertain: true,
    };
  }

  const top = predictions[0];
  const label = top.label;
  const confidence = top.confidence;
  const uncertain = confidence < thresh;
  const health_score = computeHealthScore(label, confidence);
  const severity = getSeverity(label);

  return {
    label,
    confidence,
    health_score,
    severity,
    uncertain,
  };
}

module.exports = {
  SEVERITY_MAP,
  getSeverity,
  computeHealthScore,
  assessHealth,
};
