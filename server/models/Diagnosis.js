const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
  },
  { versionKey: false }
);

const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

const predictionSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    confidence: { type: Number, required: true },
  },
  { _id: false }
);

const diagnosisSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      unique: true,
      index: true,
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    image_name: {
      type: String,
      required: true,
    },
    image_path: {
      type: String,
      required: true,
    },
    top_prediction: {
      type: String,
      required: true,
    },
    top_confidence: {
      type: Number,
      required: true,
    },
    all_predictions: {
      type: [predictionSchema],
      default: [],
    },
    health_score: {
      type: Number,
      required: true,
    },
    severity: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH'],
      required: true,
    },
    target_crop: {
      type: String,
      default: 'auto',
    },
    detected_crop: {
      type: String,
      default: '',
    },
    recommendations: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    created_at: {
      type: String,
      default: () => new Date().toISOString(),
    },
  },
  {
    versionKey: false,
  }
);

diagnosisSchema.pre('save', async function assignSequentialId() {
  if (this.id == null) {
    const counter = await Counter.findByIdAndUpdate(
      'diagnosis_id',
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    this.id = counter.seq;
  }
});

diagnosisSchema.statics.syncCounter = async function syncCounter(minSeq) {
  await Counter.findByIdAndUpdate(
    'diagnosis_id',
    { $max: { seq: minSeq } },
    { upsert: true }
  );
};

module.exports = mongoose.model('Diagnosis', diagnosisSchema);
