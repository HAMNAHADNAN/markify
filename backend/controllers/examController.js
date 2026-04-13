const examService = require('../services/examService');

async function getTeacherExams(req, res) {
  const exams = await examService.listTeacherExams(req.user.id);
  res.json({ exams });
}

async function createExam(req, res) {
  const exam = await examService.createExam(req.user, req.body);
  res.status(201).json({ exam });
}

async function updateExam(req, res) {
  const exam = await examService.updateExam(req.user, req.params.examId, req.body);
  res.json({ exam });
}

async function getTeacherExam(req, res) {
  const exam = await examService.getTeacherExam(req.user.id, req.params.examId);
  res.json({ exam });
}

async function getStudentDashboard(req, res) {
  const data = await examService.listStudentDashboard(req.user);
  res.json(data);
}

async function getStudentExam(req, res) {
  const exam = await examService.getStudentExam(req.params.examId, req.user);
  res.json({ exam });
}

async function submitExam(req, res) {
  const result = await examService.submitExam(req.params.examId, req.user, req.body.answers || {});
  res.status(201).json({ result });
}

async function getNotifications(req, res) {
  const notifications = await examService.listNotifications(req.user.id);
  res.json({ notifications });
}

async function markNotificationsRead(req, res) {
  const notifications = await examService.markNotificationsRead(req.user.id);
  res.json({ notifications });
}

module.exports = {
  getTeacherExams,
  getTeacherExam,
  createExam,
  updateExam,
  getStudentDashboard,
  getStudentExam,
  submitExam,
  getNotifications,
  markNotificationsRead,
};
