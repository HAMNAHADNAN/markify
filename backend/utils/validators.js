const { AppError } = require('./errors');
const { examConfig } = require('../config/examConfig');

function ensure(condition, message, statusCode = 400) {
  if (!condition) {
    throw new AppError(message, statusCode);
  }
}

function validateSignup(req, _res, next) {
  const { name, email, password, role, university, department, departments, year, section } = req.body;
  const hasDepartments =
    role === 'teacher'
      ? (Array.isArray(departments) && departments.some((item) => String(item).trim().length > 0)) ||
        (typeof department === 'string' && department.trim().length > 0)
      : typeof department === 'string' && department.trim().length > 0;

  ensure(name && email && password && role && university && hasDepartments, 'All signup fields are required');
  ensure(['student', 'teacher'].includes(role), 'Role must be student or teacher');
  if (role === 'student') {
    ensure(year && section, 'Year and section are required for students');
  }
  ensure(password.length >= 6, 'Password must be at least 6 characters');
  next();
}

function validateVerification(req, _res, next) {
  const { userId, code } = req.body;
  ensure(userId && code, 'User id and verification code are required');
  ensure(String(code).length === 6, 'Verification code must be 6 digits');
  next();
}

function validateLogin(req, _res, next) {
  const { email, password } = req.body;
  ensure(email && password, 'Email and password are required');
  next();
}

function validateExamCreation(req, _res, next) {
  const {
    title,
    description,
    university,
    department,
    targetYears,
    targetSections,
    course,
    duration,
    scheduledFor,
    deadline,
    questions,
  } = req.body;
  ensure(
    title &&
      description !== undefined &&
      university &&
      department &&
      Array.isArray(targetYears) &&
      targetYears.length > 0 &&
      Array.isArray(targetSections) &&
      targetSections.length > 0 &&
      course,
    'Exam details are incomplete',
  );
  ensure(
    Number(duration) >= examConfig.minDuration &&
      Number(duration) <= examConfig.maxDuration,
    `Duration must be between ${examConfig.minDuration} and ${examConfig.maxDuration} minutes`,
  );
  ensure(
    targetYears.every((year) => examConfig.allowedYears.includes(year)),
    'One or more selected years are invalid',
  );
  ensure(
    targetSections.every((section) => examConfig.allowedSections.includes(section)),
    'One or more selected sections are invalid',
  );
  if (scheduledFor) {
    ensure(!Number.isNaN(Date.parse(scheduledFor)), 'Scheduled start time is invalid');
  }
  if (deadline) {
    ensure(!Number.isNaN(Date.parse(deadline)), 'Deadline is invalid');
  }
  if (scheduledFor && deadline) {
    ensure(new Date(deadline).getTime() > new Date(scheduledFor).getTime(), 'Deadline must be after the scheduled start time');
  }
  ensure(Array.isArray(questions) && questions.length > 0, 'At least one question is required');

  for (const question of questions) {
    ensure(question.text && question.type && Number(question.marks) > 0, 'Each question needs text, type, and marks');
    ensure(examConfig.supportedQuestionTypes.includes(question.type), 'Unsupported question type');
    if (question.type === 'mcq') {
      ensure(Array.isArray(question.options) && question.options.length >= examConfig.minMcqOptions, 'MCQ questions need options');
      ensure(question.options.every((option) => typeof option === 'string' && option.trim().length > 0), 'All MCQ options must be filled');
      ensure(Number.isInteger(question.correctAnswer), 'MCQ questions need a correct answer');
    }
  }

  next();
}

function validateExamSubmission(req, _res, next) {
  ensure(req.body && typeof req.body.answers === 'object', 'Answers payload is required');
  next();
}

function validateProfileUpdate(req, _res, next) {
  const { name, university, department, departments, year, section } = req.body;

  ensure(name && university, 'Name and university are required');
  if (req.user.role === 'teacher') {
    ensure(
      (Array.isArray(departments) && departments.some((item) => String(item).trim().length > 0)) ||
        (typeof department === 'string' && department.trim().length > 0),
      'At least one department is required',
    );
  } else {
    ensure(typeof department === 'string' && department.trim().length > 0, 'Department is required');
    ensure(year && section, 'Year and section are required for students');
  }

  next();
}

module.exports = {
  validateSignup,
  validateVerification,
  validateLogin,
  validateExamCreation,
  validateExamSubmission,
  validateProfileUpdate,
};
