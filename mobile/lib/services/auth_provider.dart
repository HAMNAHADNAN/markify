import 'package:flutter/material.dart';
import '../models/models.dart';
import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  User? _user;
  bool _isLoading = false;
  String? _error;

  User? get user => _user;
  bool get isLoading => _isLoading;
  String? get error => _error;
  bool get isLoggedIn => _user != null;
  bool get isTeacher => _user?.role == 'teacher';
  bool get isStudent => _user?.role == 'student';

  Future<void> init() async {
    final savedUser = await ApiService.getSavedUser();
    if (savedUser == null) {
      _user = null;
      notifyListeners();
      return;
    }

    try {
      _user = await ApiService.fetchCurrentUser();
    } catch (_) {
      await ApiService.clearAuth();
      _user = null;
    }

    notifyListeners();
  }

  Future<bool> login(String email, String password) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await ApiService.login(email, password);
      _isLoading = false;
      _user = result['user'];
      notifyListeners();
      return true;
    } catch (error) {
      _isLoading = false;
      _error = error.toString().replaceFirst('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<bool> register(Map<String, dynamic> data) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final result = await ApiService.register(data);
      _isLoading = false;
      _user = result['user'];
      notifyListeners();
      return true;
    } catch (error) {
      _isLoading = false;
      _error = error.toString().replaceFirst('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    await ApiService.logout();
    _user = null;
    notifyListeners();
  }

  Future<bool> updateProfile(Map<String, dynamic> data) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      _user = await ApiService.updateProfile(data);
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (error) {
      _isLoading = false;
      _error = error.toString().replaceFirst('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}
