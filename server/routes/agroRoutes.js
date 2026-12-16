const express = require('express');
const agroController = require('../controllers/agroController');
const { attachUser } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.use(attachUser);

router.get('/weather-risk', agroController.getWeatherRisk);
router.get('/soilsense/zones', agroController.getSoilZones);
router.post('/soilsense/analyze', upload.single('image'), agroController.analyzeSoil);
router.get('/soilsense/history', agroController.getSoilHistory);
router.get('/remedies', agroController.getRemedies);
router.get('/msp', agroController.getMspPrices);
router.get('/tts', agroController.synthesizeTts);

module.exports = router;
