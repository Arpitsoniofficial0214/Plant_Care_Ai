const mongoose = require('mongoose');

const plantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Plant name is required'],
      trim: true,
      maxlength: 120,
    },
    species: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    photoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
      maxlength: 120,
    },
    wateringFrequencyDays: {
      type: Number,
      required: [true, 'Watering frequency is required'],
      min: 1,
      max: 365,
      default: 7,
    },
    sunlight: {
      type: String,
      trim: true,
      default: 'Indirect sunlight',
      maxlength: 120,
    },
    lastWatered: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

module.exports = mongoose.model('Plant', plantSchema);
