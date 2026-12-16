const fs = require('fs');
const path = require('path');
const config = require('../config/env');

const LEVELS = { DEBUG: 10, INFO: 20, WARNING: 30, WARN: 30, ERROR: 40 };
const CURRENT_LEVEL = LEVELS[config.LOG_LEVEL] || LEVELS.INFO;

function formatLine(level, scope, message) {
  const ts = new Date().toISOString();
  return `${ts} | ${level.padEnd(7)} | ${scope} | ${message}`;
}

function writeLog(level, scope, message) {
  if ((LEVELS[level] || 20) < CURRENT_LEVEL) return;
  const line = formatLine(level, scope, message);
  if (level === 'ERROR') {
    console.error(line);
  } else if (level === 'WARNING') {
    console.warn(line);
  } else {
    console.log(line);
  }
  try {
    fs.mkdirSync(path.dirname(config.LOG_FILE), { recursive: true });
    fs.appendFileSync(config.LOG_FILE, `${line}\n`, 'utf8');
  } catch {
    // Non-fatal if log file cannot be written
  }
}

function getLogger(scope = 'plant_care') {
  return {
    debug: (msg) => writeLog('DEBUG', scope, msg),
    info: (msg) => writeLog('INFO', scope, msg),
    warn: (msg) => writeLog('WARNING', scope, msg),
    error: (msg) => writeLog('ERROR', scope, msg),
  };
}

module.exports = { getLogger };
