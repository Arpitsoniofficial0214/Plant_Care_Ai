const fs = require('fs');
const sharp = require('sharp');
const config = require('../config/env');
const { getLogger } = require('../utils/logger');

const logger = getLogger('core.preprocess');

/**
 * Load and preprocess an image buffer or file path into a normalized Float32Array
 * of RGB pixel values in [0, 1] with dimensions (size x size x 3).
 */
async function preprocessImage(source, imageSize = config.IMAGE_SIZE) {
  const size = imageSize || config.IMAGE_SIZE;

  let input;
  if (Buffer.isBuffer(source) || source instanceof Uint8Array) {
    input = Buffer.from(source);
  } else if (typeof source === 'string') {
    if (!fs.existsSync(source)) {
      throw new Error(`Image file not found: ${source}`);
    }
    input = source;
  } else {
    throw new Error(`Unsupported source type: ${typeof source}`);
  }

  try {
    const { data, info } = await sharp(input)
      .rotate()
      .toColorspace('srgb')
      .removeAlpha()
      .resize(size, size, { fit: 'fill', kernel: sharp.kernel.cubic })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const pixelCount = size * size;
    const floatData = new Float32Array(pixelCount * 3);

    if (info.channels === 3) {
      for (let i = 0; i < floatData.length; i += 1) {
        floatData[i] = data[i] / 255.0;
      }
    } else if (info.channels === 1) {
      for (let p = 0; p < pixelCount; p += 1) {
        const val = data[p] / 255.0;
        const idx = p * 3;
        floatData[idx] = val;
        floatData[idx + 1] = val;
        floatData[idx + 2] = val;
      }
    } else {
      for (let p = 0; p < pixelCount; p += 1) {
        const srcIdx = p * info.channels;
        const dstIdx = p * 3;
        floatData[dstIdx] = data[srcIdx] / 255.0;
        floatData[dstIdx + 1] = data[srcIdx + 1] / 255.0;
        floatData[dstIdx + 2] = data[srcIdx + 2] / 255.0;
      }
    }

    logger.debug(`Preprocessed image -> ${size}x${size}x3 (${floatData.length} floats)`);
    return {
      data: floatData,
      width: size,
      height: size,
      channels: 3,
    };
  } catch (err) {
    throw new Error(`Image preprocessing failed: ${err.message}`);
  }
}

module.exports = { preprocessImage };
