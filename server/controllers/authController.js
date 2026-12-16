const User = require('../models/User');
const { signToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const AppError = require('../utils/AppError');
const { getLogger } = require('../utils/logger');

const logger = getLogger('controllers.auth');

async function register(req, res, next) {
  try {
    const name = (req.body.name || req.body.username || '').trim();
    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    const user = await User.create({
      name,
      email,
      password,
      createdAt: new Date(),
    });

    const token = signToken(user);
    setAuthCookie(res, token);

    logger.info(`Registered new user: ${user.email}`);
    return res.status(201).json({
      success: true,
      data: {
        user: user.toSafeObject(),
        token,
        message: `Welcome to PlantCareAI, ${user.name}! Account created successfully.`,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const identifier = (
      req.body.email ||
      req.body.email_or_username ||
      req.body.username ||
      ''
    ).trim();
    const password = req.body.password;

    const user =
      (await User.findOne({ email: identifier.toLowerCase() }).select('+password')) ||
      (await User.findOne({ name: identifier }).select('+password'));

    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const token = signToken(user);
    setAuthCookie(res, token);

    logger.info(`User logged in: ${user.email}`);
    return res.status(200).json({
      success: true,
      data: {
        user: user.toSafeObject(),
        token,
        message: `Welcome back, ${user.name}!`,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      data: {
        user: req.user.toSafeObject(),
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    clearAuthCookie(res);
    return res.status(200).json({
      success: true,
      data: { message: 'You have been signed out.' },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  logout,
};
