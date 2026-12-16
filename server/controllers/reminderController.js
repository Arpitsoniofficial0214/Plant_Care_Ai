const mongoose = require('mongoose');
const Reminder = require('../models/Reminder');
const AppError = require('../utils/AppError');

async function getReminders(req, res, next) {
  try {
    const reminders = await Reminder.find({ user: req.user._id, isDone: false })
      .populate('plant', 'name species photoUrl location wateringFrequencyDays')
      .sort({ nextDueDate: 1 })
      .lean();

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const overdue = [];
    const today = [];
    const upcoming = [];

    for (const r of reminders) {
      const due = new Date(r.nextDueDate);
      if (due < startOfToday) {
        overdue.push(r);
      } else if (due <= endOfToday) {
        today.push(r);
      } else {
        upcoming.push(r);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        today,
        upcoming,
        overdue,
        total: reminders.length,
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

async function markReminderDone(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid reminder ID.', 400));
    }

    const reminder = await Reminder.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isDone: true },
      { new: true }
    ).populate('plant', 'name species photoUrl location');

    if (!reminder) {
      return next(new AppError('Reminder not found.', 404));
    }

    return res.status(200).json({
      success: true,
      data: { reminder },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getReminders,
  markReminderDone,
};
