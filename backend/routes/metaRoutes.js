const express = require('express');

const metaController = require('../controllers/metaController');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.get('/academics', asyncHandler(metaController.getAcademicOptions));

module.exports = router;
