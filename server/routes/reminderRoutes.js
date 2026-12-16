const express = require('express');
const reminderController = require('../controllers/reminderController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', reminderController.getReminders);
router.patch('/:id/done', reminderController.markReminderDone);

module.exports = router;
