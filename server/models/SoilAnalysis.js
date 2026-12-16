const mongoose = require('mongoose');

const soilAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    imageName: {
      type: String,
      default: 'manual-assessment',
    },
    agroZone: {
      type: String,
      required: true,
    },
    soilType: {
      type: String,
      required: true,
    },
    texture: {
      type: String,
      required: true,
    },
    estimatedPh: {
      type: String,
      required: true,
    },
    organicCarbon: {
      type: String,
      required: true,
    },
    moistureStatus: {
      type: String,
      required: true,
    },
    suitableCrops: {
      type: [String],
      default: [],
    },
    amendments: {
      type: [String],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

module.exports = mongoose.model('SoilAnalysis', soilAnalysisSchema);
