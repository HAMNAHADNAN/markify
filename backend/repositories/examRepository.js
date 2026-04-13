const db = require('../config/db');

async function createExam(connection, exam) {
  await connection.execute(
    `INSERT INTO exams (
      id, title, teacherId, description, university, department, \`year\`, \`section\`, targetYears, targetSections, course, duration, scheduledFor, deadline, totalMarks, isPublished
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      exam.id,
      exam.title,
      exam.teacherId,
      exam.description,
      exam.university,
      exam.department,
      exam.year,
      exam.section,
      exam.targetYears,
      exam.targetSections,
      exam.course,
      exam.duration,
      exam.scheduledFor,
      exam.deadline,
      exam.totalMarks,
      1,
    ],
  );
}

async function updateExam(connection, exam) {
  await connection.execute(
    `UPDATE exams
     SET title = ?, teacherId = ?, description = ?, university = ?, department = ?, \`year\` = ?, \`section\` = ?,
         targetYears = ?, targetSections = ?, course = ?, duration = ?, scheduledFor = ?, deadline = ?, totalMarks = ?, isPublished = ?
     WHERE id = ?`,
    [
      exam.title,
      exam.teacherId,
      exam.description,
      exam.university,
      exam.department,
      exam.year,
      exam.section,
      exam.targetYears,
      exam.targetSections,
      exam.course,
      exam.duration,
      exam.scheduledFor,
      exam.deadline,
      exam.totalMarks,
      1,
      exam.id,
    ],
  );
}

async function createQuestions(connection, examId, questions) {
  for (const question of questions) {
    const options = question.options || ['', '', '', ''];
    await connection.execute(
      `INSERT INTO questions (
        id, examId, text, option1, option2, option3, option4, correctAnswer, marks
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        question.id,
        examId,
        question.text,
        options[0] || '',
        options[1] || '',
        options[2] || '',
        options[3] || '',
        question.correctAnswer ?? 0,
        question.marks,
      ],
    );
  }
}

async function deleteQuestionsByExamId(connection, examId) {
  await connection.execute('DELETE FROM questions WHERE examId = ?', [examId]);
}

async function listTeacherExams(teacherId) {
  const [rows] = await db.query(
    `SELECT e.*, u.name AS teacher_name, COUNT(r.id) AS submissionsCount
     FROM exams e
     JOIN users u ON u.id = e.teacherId
     LEFT JOIN results r ON r.examId = e.id
     WHERE e.teacherId = ?
     GROUP BY e.id, u.name
     ORDER BY e.id DESC`,
    [teacherId],
  );

  return rows;
}

async function listStudentExams(filters) {
  const [rows] = await db.query(
    `SELECT e.*, u.name AS teacher_name, u.email AS teacher_email
     FROM exams e
     JOIN users u ON u.id = e.teacherId
     WHERE e.isPublished = 1
       AND e.university = ?
       AND e.department = ?
     ORDER BY e.id DESC`,
    [filters.university, filters.department],
  );

  return rows;
}

async function findExamById(examId) {
  const [rows] = await db.query(
    `SELECT e.*, u.name AS teacher_name, u.email AS teacher_email
     FROM exams e
     JOIN users u ON u.id = e.teacherId
     WHERE e.id = ?
     LIMIT 1`,
    [examId],
  );

  return rows[0] || null;
}

async function findQuestionsByExamId(examId) {
  const [rows] = await db.query('SELECT * FROM questions WHERE examId = ? ORDER BY id ASC', [examId]);
  return rows;
}

async function hasStudentAttempted(examId, studentId) {
  const [rows] = await db.query('SELECT id FROM results WHERE examId = ? AND studentId = ? LIMIT 1', [examId, studentId]);
  return Boolean(rows[0]);
}

async function createResult(connection, result) {
  await connection.execute(
    `INSERT INTO results (
      id, examId, studentId, score, percentage, details, submittedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      result.id,
      result.examId,
      result.studentId,
      result.score,
      result.percentage,
      result.details ? JSON.stringify(result.details) : null,
      result.submittedAt,
    ],
  );
}

async function listStudentResults(studentId) {
  const [rows] = await db.query(
    `SELECT r.*, e.title AS exam_title, e.course, e.totalMarks, u.name AS student_name
     FROM results r
     JOIN exams e ON e.id = r.examId
     JOIN users u ON u.id = r.studentId
     WHERE r.studentId = ?
     ORDER BY r.id DESC`,
    [studentId],
  );

  return rows;
}

async function listTeacherResults(teacherId) {
  const [rows] = await db.query(
    `SELECT
       r.*,
       e.title AS exam_title,
       e.course,
       e.totalMarks,
       s.name AS student_name,
       s.email AS student_email,
       s.university AS student_university,
       s.department AS student_department,
       s.\`year\` AS student_year,
       s.\`section\` AS student_section
     FROM results r
     JOIN exams e ON e.id = r.examId
     JOIN users s ON s.id = r.studentId
     WHERE e.teacherId = ?
     ORDER BY r.id DESC`,
    [teacherId],
  );

  return rows;
}

async function listStudentsByAcademicScope(university, department) {
  const [rows] = await db.query(
    `SELECT id, name, email, university, department, \`year\`, \`section\`
     FROM users
     WHERE role = 'student'
       AND university = ?
       AND department = ?`,
    [university, department],
  );

  return rows;
}

module.exports = {
  createExam,
  updateExam,
  createQuestions,
  deleteQuestionsByExamId,
  listTeacherExams,
  listStudentExams,
  findExamById,
  findQuestionsByExamId,
  hasStudentAttempted,
  createResult,
  listStudentResults,
  listTeacherResults,
  listStudentsByAcademicScope,
};
