const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const config = require('./config/env');
const modelModule = require('./core/model');
const authRoutes = require('./routes/authRoutes');
const plantRoutes = require('./routes/plantRoutes');
const reminderRoutes = require('./routes/reminderRoutes');
const aiRoutes = require('./routes/aiRoutes');
const agroRoutes = require('./routes/agroRoutes');
const legacyRoutes = require('./routes/legacyRoutes');
const errorHandler = require('./middleware/errorHandler');
const { getLogger } = require('./utils/logger');

const logger = getLogger('app');

function createApp() {
  const app = express();

  modelModule.loadModel();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: process.env.CLIENT_URL || config.CLIENT_URL,
      credentials: true,
    })
  );

  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      data: null,
      error: 'Too many requests, please try again later.',
    },
  });

  app.use('/api', apiLimiter);
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // Static uploads and demo assets
  app.use('/uploads', express.static(config.UPLOAD_FOLDER));
  app.use('/demo', express.static(config.DEMO_DIR));

  // Core MERN REST API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/plants', plantRoutes);
  app.use('/api/reminders', reminderRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api', agroRoutes);

  // Leaf diagnosis, species knowledge base, stats, contact & health endpoints
  app.use('/api', legacyRoutes);

  // Serve built React frontend in production
  const clientDist = path.join(config.BASE_DIR, 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api|\/uploads|\/demo).*/, (req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  // 404 fallback for unknown API routes
  app.use('/api', (req, res) => {
    return res.status(404).json({
      success: false,
      data: null,
      error: 'API route not found.',
    });
  });

  app.use(errorHandler);

  logger.info('Express app created and configured.');
  return app;
}

module.exports = { createApp };
