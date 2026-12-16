const mongoose = require('mongoose');
const Plant = require('../models/Plant');
const CareLog = require('../models/CareLog');
const Reminder = require('../models/Reminder');
const AppError = require('../utils/AppError');

function addDays(baseDate, days) {
  const next = new Date(baseDate.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

async function listPlants(req, res, next) {
  try {
    const plants = await Plant.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      data: { plants },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function createPlant(req, res, next) {
  try {
    const payload = {
      ...req.body,
      user: req.user._id,
      lastWatered: req.body.lastWatered ? new Date(req.body.lastWatered) : null,
    };

    const plant = await Plant.create(payload);

    // Auto-schedule an initial watering reminder
    const baseDate = plant.lastWatered || new Date();
    const nextDueDate = addDays(baseDate, plant.wateringFrequencyDays || 7);
    await Reminder.create({
      plant: plant._id,
      user: req.user._id,
      type: 'watered',
      nextDueDate,
      isDone: false,
    });

    return res.status(201).json({
      success: true,
      data: { plant },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function getPlant(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid plant ID.', 400));
    }

    const plant = await Plant.findOne({ _id: req.params.id, user: req.user._id }).lean();
    if (!plant) {
      return next(new AppError('Plant not found.', 404));
    }

    return res.status(200).json({
      success: true,
      data: { plant },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function updatePlant(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid plant ID.', 400));
    }

    const updates = { ...req.body };
    if (updates.lastWatered !== undefined) {
      updates.lastWatered = updates.lastWatered ? new Date(updates.lastWatered) : null;
    }

    const plant = await Plant.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updates,
      { new: true, runValidators: true }
    );

    if (!plant) {
      return next(new AppError('Plant not found.', 404));
    }

    return res.status(200).json({
      success: true,
      data: { plant },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function deletePlant(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid plant ID.', 400));
    }

    const plant = await Plant.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!plant) {
      return next(new AppError('Plant not found.', 404));
    }

    await Promise.all([
      CareLog.deleteMany({ plant: plant._id, user: req.user._id }),
      Reminder.deleteMany({ plant: plant._id, user: req.user._id }),
    ]);

    return res.status(200).json({
      success: true,
      data: { deletedId: plant._id.toString(), message: 'Plant deleted.' },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPlants,
  createPlant,
  getPlant,
  updatePlant,
  deletePlant,
};
