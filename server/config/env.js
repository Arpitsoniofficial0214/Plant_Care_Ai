const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const BASE_DIR = path.resolve(__dirname, '..', '..');
const envPath = path.join(BASE_DIR, '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config();
}

const DATA_DIR = path.join(BASE_DIR, 'data');
const MODELS_DIR = path.join(DATA_DIR, 'models');
const UPLOAD_FOLDER = path.resolve(BASE_DIR, process.env.UPLOAD_FOLDER || 'data/uploads');
const LABELS_PATH = path.resolve(BASE_DIR, process.env.LABELS_PATH || 'data/models/labels.json');
const DEMO_DIR = path.join(BASE_DIR, 'demo');
const LOGS_DIR = path.join(BASE_DIR, 'logs');
const LOG_FILE = path.resolve(BASE_DIR, process.env.LOG_FILE || 'logs/plant_care.log');

for (const dir of [DATA_DIR, MODELS_DIR, UPLOAD_FOLDER, LOGS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

const MAX_UPLOAD_MB = parseInt(process.env.MAX_UPLOAD_MB || '10', 10);

module.exports = {
  BASE_DIR,
  DATA_DIR,
  MODELS_DIR,
  UPLOAD_FOLDER,
  LABELS_PATH,
  DEMO_DIR,
  LOGS_DIR,
  LOG_FILE,

  IMAGE_SIZE: parseInt(process.env.IMAGE_SIZE || '224', 10),
  CONFIDENCE_THRESHOLD: parseFloat(process.env.CONFIDENCE_THRESHOLD || '0.5'),
  TOP_K_PREDICTIONS: parseInt(process.env.TOP_K_PREDICTIONS || '5', 10),

  MAX_UPLOAD_MB,
  MAX_UPLOAD_BYTES: MAX_UPLOAD_MB * 1024 * 1024,
  ALLOWED_EXTENSIONS: new Set(['png', 'jpg', 'jpeg', 'webp', 'bmp']),

  MONGODB_URI: process.env.MONGODB_URI || '',
  JWT_SECRET: process.env.JWT_SECRET || process.env.SECRET_KEY || '',
  PORT: parseInt(process.env.PORT || '5000', 10),
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  AI_API_KEY: process.env.AI_API_KEY || '',
  NODE_ENV: process.env.NODE_ENV || 'development',
  LOG_LEVEL: (process.env.LOG_LEVEL || 'INFO').toUpperCase(),
};
