const express = require('express');
const legacyController = require('../controllers/legacyController');
const { attachUser } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { validate } = require('../middleware/validate');
const { contactSchema } = require('../utils/validationSchemas');

const router = express.Router();

router.use(attachUser);

router.get('/health', legacyController.getHealth);
router.post('/diagnose', upload.single('image'), legacyController.diagnose);
router.get('/history', legacyController.getDiagnosisHistory);
router.get('/stats', legacyController.getDiagnosisStats);
router.get('/history/:id', legacyController.getDiagnosisDetail);
router.delete('/history/:id', legacyController.deleteDiagnosis);
router.get('/classes', legacyController.getClasses);
router.get('/species', legacyController.getSpecies);
router.get('/recommendations/:className', legacyController.getRecommendations);
router.post('/contact', validate(contactSchema), legacyController.submitContact);

module.exports = router;
