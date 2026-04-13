class User {
  final String id;
  final String name;
  final String email;
  final String role;
  final String? university;
  final String? department;
  final List<String> departments;
  final String? year;
  final String? section;
  final bool isVerified;

  User({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.university,
    this.department,
    this.departments = const [],
    this.year,
    this.section,
    this.isVerified = false,
  });

  String get fullName => name;
  bool get emailVerified => isVerified;

  factory User.fromJson(Map<String, dynamic> json) => User(
        departments: (json['departments'] as List? ??
                (json['department'] != null
                    ? json['department']
                        .toString()
                        .split(',')
                        .map((value) => value.trim())
                        .where((value) => value.isNotEmpty)
                        .toList()
                    : const []))
            .map((value) => value.toString())
            .toList(),
        id: json['id']?.toString() ?? '',
        name: json['name'] ?? json['fullName'] ?? '',
        email: json['email'] ?? '',
        role: json['role'] ?? 'student',
        university: json['university'],
        department: json['department'] ??
            ((json['departments'] as List?)?.isNotEmpty == true
                ? json['departments'][0].toString()
                : null),
        year: json['year']?.toString(),
        section: json['section']?.toString(),
        isVerified: json['isVerified'] == true,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'email': email,
        'role': role,
        'university': university,
        'department': department,
        'departments': departments,
        'year': year,
        'section': section,
        'isVerified': isVerified,
      };
}

class Course {
  final String id;
  final String name;
  final String code;
  final int examCount;

  Course({
    required this.id,
    required this.name,
    required this.code,
    this.examCount = 0,
  });
}

class Question {
  final String id;
  final String text;
  final String type;
  final List<String> options;
  final int? correctAnswer;
  final int marks;

  Question({
    required this.id,
    required this.text,
    this.type = 'mcq',
    required this.options,
    this.correctAnswer,
    this.marks = 1,
  });

  String get questionText => text;
  String get optionA => options.isNotEmpty ? options[0] : '';
  String get optionB => options.length > 1 ? options[1] : '';
  String get optionC => options.length > 2 ? options[2] : '';
  String get optionD => options.length > 3 ? options[3] : '';

  factory Question.fromJson(Map<String, dynamic> json) => Question(
        id: json['id']?.toString() ?? '',
        text: json['text'] ?? json['questionText'] ?? '',
        type: json['type'] ?? 'mcq',
        options: (json['options'] as List? ?? const [])
            .map((option) => option.toString())
            .toList(),
        correctAnswer: json['correctAnswer'],
        marks: json['marks'] ?? 1,
      );
}

class TeacherSubmission {
  final String id;
  final String examId;
  final String studentId;
  final String studentName;
  final int score;
  final int totalMarks;
  final int percentage;
  final DateTime evaluatedAt;

  TeacherSubmission({
    required this.id,
    required this.examId,
    required this.studentId,
    required this.studentName,
    required this.score,
    required this.totalMarks,
    required this.percentage,
    required this.evaluatedAt,
  });

  factory TeacherSubmission.fromJson(Map<String, dynamic> json) =>
      TeacherSubmission(
        id: json['id']?.toString() ?? '',
        examId: json['examId']?.toString() ?? '',
        studentId: json['studentId']?.toString() ?? '',
        studentName: json['studentName'] ?? '',
        score: json['score'] ?? 0,
        totalMarks: json['totalMarks'] ?? 0,
        percentage: json['percentage'] ?? 0,
        evaluatedAt: DateTime.tryParse(json['evaluatedAt']?.toString() ?? '') ??
            DateTime.now(),
      );
}

class Exam {
  final String id;
  final String title;
  final String description;
  final String teacherId;
  final String? teacherName;
  final String? university;
  final String? department;
  final String? year;
  final String? section;
  final List<String> targetYears;
  final List<String> targetSections;
  final String course;
  final List<Question> questions;
  final int submissionsCount;
  final List<TeacherSubmission> submissions;
  final int totalMarks;
  final int duration;
  final bool isPublished;
  final DateTime createdAt;
  final DateTime? scheduledFor;
  final DateTime? deadline;
  final bool submitted;

  Exam({
    required this.id,
    required this.title,
    required this.description,
    required this.teacherId,
    this.teacherName,
    this.university,
    this.department,
    this.year,
    this.section,
    this.targetYears = const [],
    this.targetSections = const [],
    required this.course,
    this.questions = const [],
    this.submissionsCount = 0,
    this.submissions = const [],
    this.totalMarks = 0,
    this.duration = 60,
    this.isPublished = true,
    required this.createdAt,
    this.scheduledFor,
    this.deadline,
    this.submitted = false,
  });

  String get examType => 'exam';
  String get courseName => course;
  int get totalQuestions => questions.length;
  int get durationMinutes => duration;
  String get status {
    if (deadline != null && deadline!.isBefore(DateTime.now())) {
      return 'closed';
    }
    if (scheduledFor != null && scheduledFor!.isAfter(DateTime.now())) {
      return 'scheduled';
    }
    return isPublished ? 'active' : 'draft';
  }

  factory Exam.fromJson(Map<String, dynamic> json) => Exam(
        id: json['id']?.toString() ?? '',
        title: json['title'] ?? '',
        description: json['description'] ?? '',
        teacherId: json['teacherId']?.toString() ?? '',
        teacherName: json['teacherName'],
        university: json['university'],
        department: json['department'],
        year: json['year']?.toString(),
        section: json['section']?.toString(),
        targetYears: (json['targetYears'] as List? ?? const [])
            .map((value) => value.toString())
            .toList(),
        targetSections: (json['targetSections'] as List? ?? const [])
            .map((value) => value.toString())
            .toList(),
        course: json['course'] ?? '',
        questions: (json['questions'] as List? ?? const [])
            .map((question) => Question.fromJson(question))
            .toList(),
        submissionsCount: json['submissionsCount'] ?? 0,
        submissions: (json['submissions'] as List? ?? const [])
            .map((submission) => TeacherSubmission.fromJson(submission))
            .toList(),
        totalMarks: json['totalMarks'] ?? 0,
        duration: json['duration'] ?? 60,
        isPublished: json['isPublished'] != false,
        createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? '') ??
            DateTime.now(),
        scheduledFor: json['scheduledFor'] != null
            ? DateTime.tryParse(json['scheduledFor'].toString())
            : null,
        deadline: json['deadline'] != null
            ? DateTime.tryParse(json['deadline'].toString())
            : null,
        submitted: json['submitted'] == true,
      );
}

class ExamResult {
  final String id;
  final String examId;
  final String? examTitle;
  final String studentId;
  final int score;
  final int totalMarks;
  final int percentage;
  final DateTime evaluatedAt;
  final List<AnswerDetail>? details;

  ExamResult({
    required this.id,
    required this.examId,
    this.examTitle,
    required this.studentId,
    required this.score,
    required this.totalMarks,
    required this.percentage,
    required this.evaluatedAt,
    this.details,
  });

  int get correctAnswers =>
      details?.where((detail) => detail.isCorrect).length ??
      ((percentage * totalMarks) / 100).round();
  int get totalQuestions => details?.length ?? 0;
  DateTime get submittedAt => evaluatedAt;
  double get percentageValue => percentage.toDouble();
  double get percentageAsDouble => percentage.toDouble();

  String get grade {
    final p = percentage.toDouble();
    if (p >= 90) return 'A+';
    if (p >= 80) return 'A';
    if (p >= 70) return 'B';
    if (p >= 60) return 'C';
    if (p >= 50) return 'D';
    return 'F';
  }

  factory ExamResult.fromJson(Map<String, dynamic> json) => ExamResult(
        id: json['id']?.toString() ?? '',
        examId: json['examId']?.toString() ?? '',
        examTitle: json['examTitle'],
        studentId: json['studentId']?.toString() ?? '',
        score: json['score'] ?? 0,
        totalMarks: json['totalMarks'] ?? 0,
        percentage: json['percentage'] ?? 0,
        evaluatedAt:
            DateTime.tryParse(json['evaluatedAt']?.toString() ?? '') ??
                DateTime.now(),
        details: (json['details'] as List?)
            ?.map((detail) => AnswerDetail.fromJson(detail))
            .toList(),
      );
}

class AnswerDetail {
  final String questionId;
  final String questionText;
  final String selectedAnswer;
  final String correctAnswer;
  final bool isCorrect;

  AnswerDetail({
    required this.questionId,
    required this.questionText,
    required this.selectedAnswer,
    required this.correctAnswer,
    required this.isCorrect,
  });

  factory AnswerDetail.fromJson(Map<String, dynamic> json) => AnswerDetail(
        questionId: json['questionId']?.toString() ?? '',
        questionText: json['questionText'] ?? '',
        selectedAnswer: json['selectedAnswer'] ?? '',
        correctAnswer: json['correctAnswer'] ?? '',
        isCorrect: json['isCorrect'] == true,
      );
}

class StudentStats {
  final int availableExams;
  final int completedExams;
  final double avgScore;

  StudentStats({
    required this.availableExams,
    required this.completedExams,
    required this.avgScore,
  });
}

class AcademicOptions {
  final List<String> universities;
  final List<String> departments;
  final List<String> years;
  final List<String> sections;

  AcademicOptions({
    required this.universities,
    required this.departments,
    required this.years,
    required this.sections,
  });

  factory AcademicOptions.fromJson(Map<String, dynamic> json) => AcademicOptions(
        universities: (json['universities'] as List? ?? const [])
            .map((value) => value.toString())
            .toList(),
        departments: (json['departments'] as List? ?? const [])
            .map((value) => value.toString())
            .toList(),
        years: (json['years'] as List? ?? const [])
            .map((value) => value.toString())
            .toList(),
        sections: (json['sections'] as List? ?? const [])
            .map((value) => value.toString())
            .toList(),
      );
}

class AppNotification {
  final String id;
  final String type;
  final String title;
  final String message;
  final bool read;
  final DateTime createdAt;

  AppNotification({
    required this.id,
    required this.type,
    required this.title,
    required this.message,
    required this.read,
    required this.createdAt,
  });

  factory AppNotification.fromJson(Map<String, dynamic> json) => AppNotification(
        id: json['id']?.toString() ?? '',
        type: json['type']?.toString() ?? 'general',
        title: json['title']?.toString() ?? 'Notification',
        message: json['message']?.toString() ?? '',
        read: json['read'] == true,
        createdAt:
            DateTime.tryParse(json['createdAt']?.toString() ?? '') ??
                DateTime.now(),
      );
}
