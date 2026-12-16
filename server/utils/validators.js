const path = require('path');
const sharp = require('sharp');
const config = require('../config/env');

async function validateImageFile(filename, fileBuffer) {
  if (!filename) {
    return { valid: false, error: 'No filename provided.' };
  }

  const ext = path.extname(filename).replace(/^\./, '').toLowerCase();
  if (!config.ALLOWED_EXTENSIONS.has(ext)) {
    const allowed = Array.from(config.ALLOWED_EXTENSIONS).sort().join(', ');
    return { valid: false, error: `Unsupported file type '.${ext}'. Allowed: ${allowed}.` };
  }

  if (!fileBuffer || fileBuffer.length === 0) {
    return { valid: false, error: 'File is empty.' };
  }

  if (fileBuffer.length > config.MAX_UPLOAD_BYTES) {
    const mb = (fileBuffer.length / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File too large (${mb} MB). Maximum is ${config.MAX_UPLOAD_MB} MB.`,
    };
  }

  try {
    const metadata = await sharp(fileBuffer).metadata();
    if (!metadata || !metadata.width || !metadata.height) {
      return { valid: false, error: 'File does not appear to be a valid image.' };
    }
  } catch {
    return { valid: false, error: 'File does not appear to be a valid image.' };
  }

  return { valid: true, error: null };
}

function validateClassName(className) {
  if (!className || typeof className !== 'string') {
    return { valid: false, error: 'Class name must be a non-empty string.' };
  }
  if (className.length > 200) {
    return { valid: false, error: 'Class name is too long.' };
  }
  return { valid: true, error: null };
}

function validatePagination(page, perPage) {
  if (!Number.isInteger(page) || page < 1) {
    return { valid: false, error: 'Page number must be >= 1.' };
  }
  if (!Number.isInteger(perPage) || perPage < 1 || perPage > 200) {
    return { valid: false, error: 'per_page must be between 1 and 200.' };
  }
  return { valid: true, error: null };
}

module.exports = {
  validateImageFile,
  validateClassName,
  validatePagination,
};
