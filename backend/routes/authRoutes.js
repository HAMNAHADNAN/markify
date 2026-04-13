const express = require('express');

const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');
const { asyncHandler } = require('../utils/asyncHandler');
const { validateLogin, validateProfileUpdate, validateSignup, validateVerification } = require('../utils/validators');

const router = express.Router();

router.post('/signup', validateSignup, asyncHandler(authController.signup));
router.post('/verify', validateVerification, asyncHandler(authController.verify));
router.post('/login', validateLogin, asyncHandler(authController.login));
router.get('/me', asyncHandler(requireAuth), asyncHandler(authController.me));
router.put('/me', asyncHandler(requireAuth), validateProfileUpdate, asyncHandler(authController.updateMe));
router.post('/logout', asyncHandler(requireAuth), asyncHandler(authController.logout));

module.exports = router;
