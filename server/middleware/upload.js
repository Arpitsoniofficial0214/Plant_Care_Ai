const multer = require('multer');
const config = require('../config/env');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.MAX_UPLOAD_BYTES,
  },
});

module.exports = { upload };
