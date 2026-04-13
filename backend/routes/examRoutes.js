const express = require('express');

const examController = require('../controllers/examController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { asyncHandler } = require('../utils/asyncHandler');
const { validateExamCreation, validateExamSubmission } = require('../utils/validators');

const router = express.Router();

router.get('/teacher', asyncHandler(requireAuth), asyncHandler(requireRole('teacher')), asyncHandler(examController.getTeacherExams));
router.get('/teacher/:examId', asyncHandler(requireAuth), asyncHandler(requireRole('teacher')), asyncHandler(examController.getTeacherExam));
router.post('/teacher', asyncHandler(requireAuth), asyncHandler(requireRole('teacher')), validateExamCreation, asyncHandler(examController.createExam));
router.put('/teacher/:examId', asyncHandler(requireAuth), asyncHandler(requireRole('teacher')), validateExamCreation, asyncHandler(examController.updateExam));
router.get('/notifications', asyncHandler(requireAuth), asyncHandler(examController.getNotifications));
router.post('/notifications/read', asyncHandler(requireAuth), asyncHandler(examController.markNotificationsRead));
router.get('/student/dashboard', asyncHandler(requireAuth), asyncHandler(requireRole('student')), asyncHandler(examController.getStudentDashboard));
router.get('/:examId', asyncHandler(requireAuth), asyncHandler(requireRole('student')), asyncHandler(examController.getStudentExam));
router.post('/:examId/submit', asyncHandler(requireAuth), asyncHandler(requireRole('student')), validateExamSubmission, asyncHandler(examController.submitExam));

module.exports = router;
