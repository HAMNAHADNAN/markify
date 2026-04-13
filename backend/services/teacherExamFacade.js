const examRepository = require('../repositories/examRepository');
const { TeacherExamDetailsBuilder } = require('../patterns/teacherExamDetailsBuilder');
const { AppError } = require('../utils/errors');

class TeacherExamFacade {
  async listByTeacher(teacherId) {
    const examRows = await examRepository.listTeacherExams(teacherId);
    const submissionRows = await examRepository.listTeacherResults(teacherId);

    return Promise.all(
      examRows.map((examRow) => this.buildTeacherExam(examRow, submissionRows)),
    );
  }

  async getByTeacher(teacherId, examId) {
    const exams = await this.listByTeacher(teacherId);
    const exam = exams.find((item) => item.id === examId);

    if (!exam) {
      throw new AppError('Exam not found', 404);
    }

    return exam;
  }

  async buildTeacherExam(examRow, submissionRows) {
    const questionRows = await examRepository.findQuestionsByExamId(examRow.id);

    return new TeacherExamDetailsBuilder(examRow)
      .withQuestionRows(questionRows)
      .withSubmissionRows(submissionRows)
      .build();
  }
}

module.exports = { teacherExamFacade: new TeacherExamFacade() };
