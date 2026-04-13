class EntityFactory {
  static parseDepartments(value) {
    if (Array.isArray(value)) {
      return value.map((item) => String(item).trim()).filter(Boolean);
    }

    return String(value || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  static user(row) {
    const departments = this.parseDepartments(row.department);
    return {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      isVerified: Boolean(row.isVerified),
      university: row.university,
      department: departments[0] ?? null,
      departments,
      year: row.year ?? null,
      section: row.section ?? null,
      createdAt: new Date(),
    };
  }

  static question(row) {
    return {
      id: row.id,
      text: row.text,
      type: 'mcq',
      options: [row.option1, row.option2, row.option3, row.option4],
      correctAnswer: row.correctAnswer,
      marks: row.marks,
    };
  }

  static exam(row, questions = [], includeAnswers = false) {
    const targetYears = row.targetYears
      ? String(row.targetYears)
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean)
      : row.year
        ? [row.year]
        : [];
    const targetSections = row.targetSections
      ? String(row.targetSections)
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean)
      : row.section
        ? [row.section]
        : [];

    return {
      id: row.id,
      title: row.title,
      description: row.description ?? `Exam for ${row.course}`,
      teacherId: row.teacherId,
      teacherName: row.teacher_name,
      teacherEmail: row.teacher_email,
      university: row.university,
      department: row.department,
      year: targetYears[0] ?? null,
      section: targetSections[0] ?? null,
      targetYears,
      targetSections,
      course: row.course,
      questions: questions.map((question) => {
        if (includeAnswers) return question;
        const { correctAnswer, ...safeQuestion } = question;
        return safeQuestion;
      }),
      submissionsCount: Number(row.submissionsCount || 0),
      submissions: [],
      reportGroups: [],
      totalMarks: Number(row.totalMarks || 0),
      duration: Number(row.duration || 60),
      isPublished: Boolean(row.isPublished),
      createdAt: row.createdAt ? new Date(row.createdAt) : new Date(),
      scheduledFor: row.scheduledFor ? new Date(row.scheduledFor) : undefined,
      deadline: row.deadline ? new Date(row.deadline) : undefined,
    };
  }

  static result(row) {
    return {
      id: row.id,
      examId: row.examId,
      examTitle: row.exam_title,
      studentId: row.studentId,
      studentName: row.student_name,
      course: row.course,
      score: row.score,
      totalMarks: row.totalMarks,
      percentage: row.percentage,
      evaluatedAt: row.submittedAt ? new Date(row.submittedAt) : new Date(),
      details: row.details ? JSON.parse(row.details) : [],
      isPublished: true,
    };
  }

  static teacherSubmission(row) {
    return {
      id: row.id,
      examId: row.examId,
      studentId: row.studentId,
      studentName: row.student_name,
      studentEmail: row.student_email,
      university: row.student_university,
      department: row.student_department,
      year: row.student_year,
      section: row.student_section,
      score: row.score,
      totalMarks: row.totalMarks,
      percentage: row.percentage,
      evaluatedAt: new Date(),
    };
  }
}

module.exports = { EntityFactory };
