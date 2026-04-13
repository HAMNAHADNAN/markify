const { EntityFactory } = require('./entityFactory');

class TeacherExamDetailsBuilder {
  constructor(examRow) {
    this.examRow = examRow;
    this.questionRows = [];
    this.submissionRows = [];
  }

  withQuestionRows(questionRows) {
    this.questionRows = questionRows;
    return this;
  }

  withSubmissionRows(submissionRows) {
    this.submissionRows = submissionRows;
    return this;
  }

  build() {
    const exam = EntityFactory.exam(
      this.examRow,
      this.questionRows.map(EntityFactory.question),
      true,
    );

    const submissions = this.submissionRows
      .filter((row) => row.examId === this.examRow.id)
      .map(EntityFactory.teacherSubmission);

    const reportGroups = Array.from(
      submissions.reduce((groups, submission) => {
        const key = `${submission.year}-${submission.section}`;
        const existing = groups.get(key) || {
          year: submission.year,
          section: submission.section,
          studentCount: 0,
          totalScore: 0,
          totalPercentage: 0,
        };

        existing.studentCount += 1;
        existing.totalScore += submission.score;
        existing.totalPercentage += submission.percentage;
        groups.set(key, existing);
        return groups;
      }, new Map()).values(),
    ).map((group) => ({
      year: group.year,
      section: group.section,
      studentCount: group.studentCount,
      averageScore: Number((group.totalScore / group.studentCount).toFixed(1)),
      averagePercentage: Number((group.totalPercentage / group.studentCount).toFixed(1)),
    }));

    return {
      ...exam,
      submissions,
      reportGroups,
    };
  }
}

module.exports = { TeacherExamDetailsBuilder };
