const mongoose = require('mongoose');
const Plant = require('../models/Plant');
const CareLog = require('../models/CareLog');
const Reminder = require('../models/Reminder');
const AppError = require('../utils/AppError');

async function getPlantLogs(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid plant ID.', 400));
    }

    const plant = await Plant.findOne({ _id: req.params.id, user: req.user._id }).lean();
    if (!plant) {
      return next(new AppError('Plant not found.', 404));
    }

    const logs = await CareLog.find({ plant: plant._id, user: req.user._id })
      .sort({ date: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { logs },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function createPlantLog(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid plant ID.', 400));
    }

    const plant = await Plant.findOne({ _id: req.params.id, user: req.user._id });
    if (!plant) {
      return next(new AppError('Plant not found.', 404));
    }

    const logDate = req.body.date ? new Date(req.body.date) : new Date();
    const log = await CareLog.create({
      plant: plant._id,
      user: req.user._id,
      type: req.body.type,
      note: req.body.note || '',
      date: logDate,
    });

    let nextReminder = null;

    if (req.body.type === 'watered') {
      plant.lastWatered = logDate;
      await plant.save();

      // Mark open watering reminders for this plant as done
      await Reminder.updateMany(
        { plant: plant._id, user: req.user._id, type: 'watered', isDone: false },
        { isDone: true }
      );

      // Auto-create the next watering reminder
      const nextDueDate = new Date(logDate.getTime());
      nextDueDate.setDate(nextDueDate.getDate() + (plant.wateringFrequencyDays || 7));

      nextReminder = await Reminder.create({
        plant: plant._id,
        user: req.user._id,
        type: 'watered',
        nextDueDate,
        isDone: false,
      });
    }

    return res.status(201).json({
      success: true,
      data: {
        log,
        plant,
        nextReminder,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getPlantLogs,
  createPlantLog,
};
