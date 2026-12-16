const config = require('../config/env');
const modelModule = require('./model');
const { preprocessImage } = require('./preprocess');
const { assessHealth, getSeverity } = require('./health');
const { getRecommendation, KNOWLEDGE_BASE, listAllLabels } = require('./careRecommender');
const { extractSpeciesFromLabel, getSpeciesInfo } = require('./species');
const {
  getCommercialRemediesForCrop,
  buildCibrcCompliance,
  detectLesionRegions,
} = require('./agroIntelligence');
const { getLogger } = require('../utils/logger');

const logger = getLogger('core.classifier');

async function diagnoseImage(source, options = {}) {
  const topK = options.topK || config.TOP_K_PREDICTIONS;
  const threshold =
    options.confidenceThreshold !== undefined
      ? options.confidenceThreshold
      : config.CONFIDENCE_THRESHOLD;
  const targetCrop = String(options.targetCrop || 'auto').trim() || 'auto';

  logger.info(
    `Starting diagnosis — top_k=${topK}, threshold=${threshold.toFixed(2)}, targetCrop=${targetCrop}`
  );

  const imageTensor = await preprocessImage(source);
  const predictions = modelModule.predict(imageTensor, topK, {
    targetCrop,
    filename: options.filename || '',
  });

  logger.info(
    `Top prediction: ${predictions[0].label} (${(predictions[0].confidence * 100).toFixed(2)}%)`
  );

  const health = assessHealth(predictions, threshold);
  const recs = getRecommendation(
    health.label,
    health.confidence,
    health.health_score,
    health.severity
  );

  const speciesName = extractSpeciesFromLabel(health.label);
  const speciesInfo = speciesName ? getSpeciesInfo(speciesName) : null;
  const commercialRemedies = getCommercialRemediesForCrop(speciesName);
  const kbEntry = KNOWLEDGE_BASE[health.label] || null;
  const cibrcCompliance = buildCibrcCompliance(health.label, speciesName, kbEntry);
  const lesionDetections = detectLesionRegions(imageTensor, health.label);

  const causesText = String(recs.causes || '').toLowerCase();
  const pathogenType = health.label.toLowerCase().includes('healthy')
    ? 'Healthy'
    : causesText.includes('bacter')
      ? 'Bacterium'
      : causesText.includes('virus')
        ? 'Virus'
        : causesText.includes('oomycete')
          ? 'Oomycete'
          : 'Fungus';

  if (health.uncertain) {
    logger.warn(
      `Low confidence (${health.confidence.toFixed(2)} < ${threshold.toFixed(2)}) — result marked as uncertain.`
    );
  }

  return {
    top_prediction: health.label,
    top_confidence: Number(health.confidence.toFixed(4)),
    top_confidence_pct: Number((health.confidence * 100).toFixed(2)),
    predictions,
    health_score: health.health_score,
    severity: health.severity,
    uncertain: health.uncertain,
    target_crop: targetCrop,
    detected_crop: speciesName || 'Unknown',
    pathogen_type: pathogenType,
    recommendations: recs,
    species_info: speciesInfo,
    commercial_remedies: commercialRemedies,
    cibrc_compliance: cibrcCompliance,
    lesion_detections: lesionDetections,
  };
}

function listSupportedClasses() {
  let labels = modelModule.getLabels();
  if (!labels || labels.length === 0) {
    labels = listAllLabels();
  }

  return labels.map((label) => {
    const isHealthy = label.toLowerCase().includes('healthy');
    const species = extractSpeciesFromLabel(label);
    const kbEntry = KNOWLEDGE_BASE[label] || null;
    return {
      label,
      display_name: kbEntry ? kbEntry.display_name : label,
      is_healthy: isHealthy,
      species,
      severity: getSeverity(label),
      in_knowledge_base: kbEntry !== null,
    };
  });
}

module.exports = {
  diagnoseImage,
  listSupportedClasses,
};
