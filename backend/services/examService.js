const crypto = require('crypto');

const db = require('../config/db');
const { examConfig } = require('../config/examConfig');
const { EntityFactory } = require('../patterns/entityFactory');
const { evaluationStrategyRegistry } = require('../patterns/evaluationStrategies');
const { notificationManager } = require('../patterns/notificationManager');
const { questionFactory } = require('../patterns/questionFactory');
const examRepository = require('../repositories/examRepository');
const notificationRepository = require('../repositories/notificationRepository');
const { teacherExamFacade } = require('./teacherExamFacade');
const { AppError } = require('../utils/errors');
const { emailService } = require('./emailService');

function matchesAcademicProfile(examRow, student) {
  return (
    examRow.university === student.university &&
    examRow.department === student.department &&
    String(examRow.targetYears || examRow.year || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
      .includes(student.year) &&
    String(examRow.targetSections || examRow.section || '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
      .includes(student.section)
  );
}

function buildTargetMessage(targetYears, targetSections) {
  return `${targetYears.join(', ')} year / ${targetSections.join(', ')} section`;
}

function isExamVisibleNow(examRow) {
  if (examRow.scheduledFor && new Date(examRow.scheduledFor).getTime() > Date.now()) {
    return false;
  }

  if (examRow.deadline && new Date(examRow.deadline).getTime() < Date.now()) {
    return false;
  }

  return true;
}

function isExamRelevantForStudent(examRow) {
  if (examRow.deadline && new Date(examRow.deadline).getTime() < Date.now()) {
    return false;
  }

  return true;
}

async function persistNotifications(event) {
  const notifications = (event.recipients || []).map((recipient) => ({
    id: recipient.id || crypto.randomUUID(),
    userId: recipient.userId,
    type: recipient.type || event.type,
    title: recipient.title || event.title,
    message: recipient.message || event.message,
    metadata: recipient.metadata || event.metadata || {},
    createdAt: recipient.createdAt || event.createdAt || new Date(),
  }));

  if (!notifications.length) return;

  await db.transaction(async (connection) => {
    await notificationRepository.createMany(connection, notifications);
  });
}

async function ensureStartedExamNotifications(student, examRows) {
  const startableExams = examRows.filter(
    (examRow) =>
      examRow.scheduledFor &&
      new Date(examRow.scheduledFor).getTime() <= Date.now() &&
      (!examRow.deadline || new Date(examRow.deadline).getTime() >= Date.now()),
  );

  for (const examRow of startableExams) {
    const alreadySent = await notificationRepository.hasNotificationForExam(
      student.id,
      'exam.started',
      examRow.id,
    );

    if (alreadySent) {
      continue;
    }

    const startEvent = {
      id: crypto.randomUUID(),
      createdAt: new Date(),
      metadata: { examId: examRow.id, audience: 'student' },
      recipients: [
        {
          userId: student.id,
          type: 'exam.started',
          title: 'Exam started',
          message: `${examRow.title} is now live and ready to attempt.`,
          metadata: { examId: examRow.id, audience: 'student' },
        },
      ],
    };

    notificationManager.notify(startEvent);
    await persistNotifications(startEvent);
    await emailService.sendExamStartedEmail({
      student,
      examTitle: examRow.title,
    });
  }
}

async function listTeacherExams(teacherId) {
  return teacherExamFacade.listByTeacher(teacherId);
}

async function getTeacherExam(teacherId, examId) {
  return teacherExamFacade.getByTeacher(teacherId, examId);
}

async function createExam(teacher, payload) {
  return persistExam({ teacher, payload });
}

async function updateExam(teacher, examId, payload) {
  const existing = await teacherExamFacade.getByTeacher(teacher.id, examId);
  if (Array.isArray(existing.submissions) && existing.submissions.length > 0) {
    throw new AppError('You cannot edit an exam after students have submitted it', 409);
  }

  return persistExam({
    teacher,
    payload,
    examId,
    isUpdate: true,
  });
}

async function persistExam({ teacher, payload, examId = crypto.randomUUID(), isUpdate = false }) {
  const builtQuestions = payload.questions.map((question) => questionFactory.create(question));
  const totalMarks = builtQuestions.reduce((sum, question) => sum + question.marks, 0);
  const targetYears = [...new Set(payload.targetYears)];
  const targetSections = [...new Set(payload.targetSections)];
  const scheduledFor = payload.scheduledFor ? new Date(payload.scheduledFor) : null;
  const deadline = payload.deadline ? new Date(payload.deadline) : null;

  await db.transaction(async (connection) => {
    const examInput = {
      id: examId,
      title: payload.title,
      teacherId: teacher.id,
      description: payload.description,
      university: payload.university,
      department: payload.department,
      year: targetYears[0],
      section: targetSections[0],
      targetYears: targetYears.join(','),
      targetSections: targetSections.join(','),
      course: payload.course,
      duration: Number(payload.duration || examConfig.defaultDuration),
      scheduledFor,
      deadline,
      totalMarks,
    };

    if (isUpdate) {
      await examRepository.updateExam(connection, examInput);
      await examRepository.deleteQuestionsByExamId(connection, examId);
    } else {
      await examRepository.createExam(connection, examInput);
    }

    await examRepository.createQuestions(
      connection,
      examId,
      builtQuestions,
    );
  });

  const created = await examRepository.findExamById(examId);
  const questions = await examRepository.findQuestionsByExamId(examId);
  const exam = EntityFactory.exam(created, questions.map(EntityFactory.question), true);
  const candidateStudents = await examRepository.listStudentsByAcademicScope(
    payload.university,
    payload.department,
  );
  const targetStudentIds = candidateStudents
    .filter((student) =>
      targetYears.includes(student.year) && targetSections.includes(student.section),
    )
    .map((student) => student.id);

  const publishEvent = {
    id: crypto.randomUUID(),
    type: isUpdate ? 'exam.updated' : 'exam.created',
    recipients: [
      {
        userId: teacher.id,
        type: isUpdate ? 'exam.updated' : 'exam.created',
        title: isUpdate ? 'Exam updated' : 'Exam published',
        message: `You ${isUpdate ? 'updated' : 'published'} ${payload.title} for ${buildTargetMessage(targetYears, targetSections)}.`,
        metadata: { examId: exam.id, audience: 'teacher' },
      },
      ...candidateStudents
        .filter((student) =>
          targetYears.includes(student.year) && targetSections.includes(student.section),
        )
        .map((student) => ({
          userId: student.id,
          type: isUpdate ? 'exam.available.updated' : 'exam.available',
          title: isUpdate ? 'Exam updated for you' : 'New exam available',
          message: `${payload.title} is available for your class${scheduledFor ? ` starting at ${new Date(scheduledFor).toLocaleString()}` : ''}.`,
          metadata: { examId: exam.id, audience: 'student' },
        })),
    ],
    createdAt: new Date(),
    metadata: { examId: exam.id, scheduledFor, deadline },
  };

  notificationManager.notify(publishEvent);
  await persistNotifications(publishEvent);

  await emailService.sendExamPublishedEmails({
    teacher,
    examTitle: payload.title,
    recipients: candidateStudents.filter((student) =>
      targetYears.includes(student.year) && targetSections.includes(student.section),
    ),
    scheduledFor,
    deadline,
    isUpdate,
  });

  return exam;
}

async function listStudentDashboard(student) {
  const examRows = (await examRepository.listStudentExams(student)).filter(
    (examRow) => matchesAcademicProfile(examRow, student) && isExamRelevantForStudent(examRow),
  );
  await ensureStartedExamNotifications(student, examRows);
  const resultRows = await examRepository.listStudentResults(student.id);

  const exams = [];
  for (const examRow of examRows) {
    const questionRows = await examRepository.findQuestionsByExamId(examRow.id);
    exams.push(EntityFactory.exam(examRow, questionRows.map(EntityFactory.question), false));
  }

  return {
    exams,
    results: resultRows.map(EntityFactory.result),
    attemptedExamIds: resultRows.map((row) => row.examId),
  };
}

async function getStudentExam(examId, student) {
  const examRow = await examRepository.findExamById(examId);
  if (!examRow) {
    throw new AppError('Exam not found', 404);
  }

  if (examRow.scheduledFor && new Date(examRow.scheduledFor).getTime() > Date.now()) {
    throw new AppError('This exam is scheduled for later', 403);
  }

  if (examRow.deadline && new Date(examRow.deadline).getTime() < Date.now()) {
    throw new AppError('This exam is no longer accepting submissions', 403);
  }

  if (!matchesAcademicProfile(examRow, student)) {
    throw new AppError('This exam is not assigned to your academic profile', 403);
  }

  const questionRows = await examRepository.findQuestionsByExamId(examId);
  return EntityFactory.exam(examRow, questionRows.map(EntityFactory.question), false);
}

async function submitExam(examId, student, answers) {
  const alreadyAttempted = await examRepository.hasStudentAttempted(examId, student.id);
  if (alreadyAttempted) {
    throw new AppError('You have already submitted this exam', 409);
  }

  const examRow = await examRepository.findExamById(examId);
  if (!examRow) {
    throw new AppError('Exam not found', 404);
  }

  if (examRow.scheduledFor && new Date(examRow.scheduledFor).getTime() > Date.now()) {
    throw new AppError('This exam has not started yet', 403);
  }

  if (examRow.deadline && new Date(examRow.deadline).getTime() < Date.now()) {
    throw new AppError('This exam deadline has passed', 403);
  }

  const questionRows = await examRepository.findQuestionsByExamId(examId);
  let score = 0;
  const details = [];

  for (const question of questionRows) {
    const strategy = evaluationStrategyRegistry.get('mcq');
    const selectedIndex = answers[question.id];
    const earned = strategy.evaluate(
      { correct_answer: question.correctAnswer, marks: question.marks },
      selectedIndex,
    );
    score += earned;
    details.push({
      questionId: question.id,
      questionText: question.text,
      selectedAnswer:
        Number.isInteger(selectedIndex) && question[`option${Number(selectedIndex) + 1}`]
          ? question[`option${Number(selectedIndex) + 1}`]
          : 'Not answered',
      correctAnswer: question[`option${Number(question.correctAnswer) + 1}`] || '',
      isCorrect: earned > 0,
    });
  }

  const percentage = examRow.totalMarks ? Math.round((score / examRow.totalMarks) * 100) : 0;
  const resultId = crypto.randomUUID();
  const submittedAt = new Date();

  await db.transaction(async (connection) => {
    await examRepository.createResult(connection, {
      id: resultId,
      examId,
      studentId: student.id,
      score,
      percentage,
      details,
      submittedAt,
    });
  });

  const resultRows = await examRepository.listStudentResults(student.id);
  const created = resultRows.find((row) => row.id === resultId);
  const result = EntityFactory.result(created);

  const resultEvent = {
    id: crypto.randomUUID(),
    recipients: [
      {
        userId: examRow.teacherId,
        type: 'result.created',
        title: 'Student submitted an exam',
        message: `${student.name} submitted ${examRow.title} and scored ${percentage}%.`,
        metadata: { examId, resultId, audience: 'teacher', percentage },
      },
      {
        userId: student.id,
        type: 'result.available',
        title: 'Your result is ready',
        message: `You submitted ${examRow.title} and scored ${percentage}%.`,
        metadata: { examId, resultId, audience: 'student', percentage },
      },
    ],
    createdAt: new Date(),
    metadata: { examId, resultId, percentage },
  };

  notificationManager.notify(resultEvent);
  await persistNotifications(resultEvent);

  await emailService.sendResultEmails({
    teacherEmail: examRow.teacher_email,
    teacherName: examRow.teacher_name,
    examTitle: examRow.title,
    student,
    percentage,
  });

  return result;
}

async function listNotifications(userId) {
  const notifications = await notificationRepository.listByUser(userId);
  return notifications.map((notification) => ({
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    read: Boolean(notification.isRead),
    createdAt: notification.createdAt,
    metadata: notification.metadata ? JSON.parse(notification.metadata) : {},
  }));
}

async function markNotificationsRead(userId) {
  await db.transaction(async (connection) => {
    await notificationRepository.markAllRead(connection, userId);
  });

  return listNotifications(userId);
}

module.exports = {
  listTeacherExams,
  getTeacherExam,
  createExam,
  updateExam,
  listStudentDashboard,
  getStudentExam,
  submitExam,
  listNotifications,
  markNotificationsRead,
};
