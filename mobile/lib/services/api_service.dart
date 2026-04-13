import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import '../models/models.dart';

class ApiService {
  static const String _defaultBaseUrl = 'http://10.0.2.2:5000/api';
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: _defaultBaseUrl,
  );
  static const _storage = FlutterSecureStorage();
  static const _tokenKey = 'auth_token';
  static const _userKey = 'user_data';

  static Future<void> saveToken(String token) async {
    await _storage.write(key: _tokenKey, value: token);
  }

  static Future<String?> getToken() async {
    return _storage.read(key: _tokenKey);
  }

  static Future<void> saveUser(User user) async {
    await _storage.write(key: _userKey, value: jsonEncode(user.toJson()));
  }

  static Future<User?> getSavedUser() async {
    final raw = await _storage.read(key: _userKey);
    if (raw == null) return null;
    return User.fromJson(jsonDecode(raw));
  }

  static Future<void> clearAuth() async {
    await _storage.delete(key: _tokenKey);
    await _storage.delete(key: _userKey);
  }

  static Future<Map<String, String>> _headers({bool includeAuth = true}) async {
    final token = includeAuth ? await getToken() : null;
    return {
      'Content-Type': 'application/json',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  static Future<dynamic> _request(
    String path, {
    String method = 'GET',
    Object? body,
    bool includeAuth = true,
  }) async {
    final uri = Uri.parse('$baseUrl$path');
    final response = http.Request(method, uri)
      ..headers.addAll(await _headers(includeAuth: includeAuth));

    if (body != null) {
      response.body = jsonEncode(body);
    }

    final streamed = await response.send();
    final httpResponse = await http.Response.fromStream(streamed);

    if (httpResponse.statusCode == 204) {
      return null;
    }

    final payload = httpResponse.body.isEmpty
        ? <String, dynamic>{}
        : jsonDecode(httpResponse.body);

    if (httpResponse.statusCode < 200 || httpResponse.statusCode >= 300) {
      throw Exception(payload['message'] ?? 'Request failed');
    }

    return payload;
  }

  static Future<Map<String, dynamic>> login(String email, String password) async {
    final body = await _request(
      '/auth/login',
      method: 'POST',
      body: {'email': email, 'password': password},
      includeAuth: false,
    );

    final user = User.fromJson(body['user']);
    await saveToken(body['token']);
    await saveUser(user);
    return {'success': true, 'user': user};
  }

  static Future<Map<String, dynamic>> register(Map<String, dynamic> data) async {
    final signupBody = await _request(
      '/auth/signup',
      method: 'POST',
      body: data,
      includeAuth: false,
    );

    final verifyBody = await _request(
      '/auth/verify',
      method: 'POST',
      body: {
        'userId': signupBody['userId'],
        'code': signupBody['verificationCode'],
      },
      includeAuth: false,
    );

    final user = User.fromJson(verifyBody['user']);
    await saveToken(verifyBody['token']);
    await saveUser(user);
    return {'success': true, 'user': user};
  }

  static Future<User?> fetchCurrentUser() async {
    final body = await _request('/auth/me');
    final user = User.fromJson(body['user']);
    await saveUser(user);
    return user;
  }

  static Future<User> updateProfile(Map<String, dynamic> data) async {
    final body = await _request('/auth/me', method: 'PUT', body: data);
    final user = User.fromJson(body['user']);
    await saveUser(user);
    return user;
  }

  static Future<void> logout() async {
    try {
      await _request('/auth/logout', method: 'POST');
    } catch (_) {}
    await clearAuth();
  }

  static Future<AcademicOptions> getAcademicOptions() async {
    final body = await _request('/meta/academics', includeAuth: false);
    return AcademicOptions.fromJson(body);
  }

  static Future<_StudentDashboardPayload> _getStudentDashboardPayload() async {
    final body = await _request('/exams/student/dashboard');
    final attemptedIds = (body['attemptedExamIds'] as List? ?? const [])
        .map((value) => value.toString())
        .toSet();
    final exams = (body['exams'] as List? ?? const [])
        .map((exam) => Exam.fromJson({
              ...exam,
              'submitted': attemptedIds.contains(exam['id']?.toString()),
            }))
        .toList();
    final results = (body['results'] as List? ?? const [])
        .map((result) => ExamResult.fromJson(result))
        .toList();
    return _StudentDashboardPayload(exams: exams, results: results);
  }

  static Future<List<Course>> getCourses() async {
    final payload = await _getStudentDashboardPayload();
    final grouped = <String, List<Exam>>{};
    for (final exam in payload.exams) {
      grouped.putIfAbsent(exam.course, () => []).add(exam);
    }

    return grouped.entries
        .map(
          (entry) => Course(
            id: entry.key,
            name: entry.key,
            code: entry.key,
            examCount: entry.value.length,
          ),
        )
        .toList()
      ..sort((a, b) => a.name.compareTo(b.name));
  }

  static Future<List<Exam>> getStudentExams({String? courseId}) async {
    final payload = await _getStudentDashboardPayload();
    if (courseId == null || courseId.isEmpty) {
      return payload.exams;
    }
    return payload.exams.where((exam) => exam.course == courseId).toList();
  }

  static Future<StudentStats?> getStudentStats() async {
    final payload = await _getStudentDashboardPayload();
    final average = payload.results.isEmpty
        ? 0.0
        : payload.results
                .map((result) => result.percentage.toDouble())
                .reduce((sum, next) => sum + next) /
            payload.results.length;

    return StudentStats(
      availableExams: payload.exams.where((exam) => !exam.submitted).length,
      completedExams: payload.results.length,
      avgScore: average,
    );
  }

  static Future<List<ExamResult>> getStudentAllResults() async {
    final payload = await _getStudentDashboardPayload();
    return payload.results;
  }

  static Future<ExamResult?> getStudentResult(String examId) async {
    final results = await getStudentAllResults();
    for (final result in results) {
      if (result.examId == examId) return result;
    }
    return null;
  }

  static Future<Exam> getStudentExam(String examId) async {
    final body = await _request('/exams/$examId');
    return Exam.fromJson(body['exam']);
  }

  static Future<Map<String, dynamic>> submitExam(
    String examId,
    Map<String, int> answers,
  ) async {
    final body = await _request(
      '/exams/$examId/submit',
      method: 'POST',
      body: {'answers': answers},
    );

    return {
      'success': true,
      'result': ExamResult.fromJson(body['result']),
    };
  }

  static Future<List<Exam>> getTeacherExams() async {
    final body = await _request('/exams/teacher');
    return (body['exams'] as List? ?? const [])
        .map((exam) => Exam.fromJson(exam))
        .toList();
  }

  static Future<Exam> getTeacherExam(String examId) async {
    final body = await _request('/exams/teacher/$examId');
    return Exam.fromJson(body['exam']);
  }

  static Future<Map<String, dynamic>> createExam(Map<String, dynamic> data) async {
    final body = await _request('/exams/teacher', method: 'POST', body: data);
    return {'success': true, 'exam': Exam.fromJson(body['exam'])};
  }

  static Future<Map<String, dynamic>> updateExam(String examId, Map<String, dynamic> data) async {
    final body = await _request('/exams/teacher/$examId', method: 'PUT', body: data);
    return {'success': true, 'exam': Exam.fromJson(body['exam'])};
  }

  static Future<List<AppNotification>> getNotifications() async {
    final body = await _request('/exams/notifications');
    return (body['notifications'] as List? ?? const [])
        .map((item) => AppNotification.fromJson(item))
        .toList();
  }

  static Future<List<AppNotification>> markNotificationsRead() async {
    final body = await _request('/exams/notifications/read', method: 'POST');
    return (body['notifications'] as List? ?? const [])
        .map((item) => AppNotification.fromJson(item))
        .toList();
  }
}

class _StudentDashboardPayload {
  final List<Exam> exams;
  final List<ExamResult> results;

  _StudentDashboardPayload({
    required this.exams,
    required this.results,
  });
}
