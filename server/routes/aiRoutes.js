const express = require('express');
const aiController = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { aiChatSchema } = require('../utils/validationSchemas');

const router = express.Router();

router.use(protect);

router.post('/chat', validate(aiChatSchema), aiController.chat);
router.get('/history', aiController.getHistory);

module.exports = router;
