const express = require('express');
const plantController = require('../controllers/plantController');
const careLogController = require('../controllers/careLogController');
const { protect } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createPlantSchema,
  updatePlantSchema,
  createCareLogSchema,
} = require('../utils/validationSchemas');

const router = express.Router();

router.use(protect);

router.get('/', plantController.listPlants);
router.post('/', validate(createPlantSchema), plantController.createPlant);
router.get('/:id', plantController.getPlant);
router.put('/:id', validate(updatePlantSchema), plantController.updatePlant);
router.delete('/:id', plantController.deletePlant);

router.get('/:id/logs', careLogController.getPlantLogs);
router.post('/:id/logs', validate(createCareLogSchema), careLogController.createPlantLog);

module.exports = router;
