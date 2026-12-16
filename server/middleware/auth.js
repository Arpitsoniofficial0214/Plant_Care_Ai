const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const COOKIE_NAME = 'plantcare_token';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || config.JWT_SECRET;
  if (!secret) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500);
  }
  return secret;
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      name: user.name,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
}

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies[COOKIE_NAME]) {
    return req.cookies[COOKIE_NAME];
  }
  return null;
}

async function attachUser(req, res, next) {
  req.user = null;
  const token = extractToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub);
    if (user) {
      req.user = user;
    }
  } catch {
    // Invalid or expired token on optional middleware — treat as guest
  }
  return next();
}

async function protect(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please sign in.', 401));
    }
    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new AppError('User belonging to this token no longer exists.', 401));
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(new AppError('Invalid or expired authentication token.', 401));
  }
}

module.exports = {
  COOKIE_NAME,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  attachUser,
  protect,
  requireAuth: protect,
};
