import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import '../../models/models.dart';
import '../../services/api_service.dart';
import '../../services/auth_provider.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';
import 'create_exam_screen.dart';
import 'exam_detail_screen.dart';

class TeacherExamsScreen extends StatefulWidget {
  const TeacherExamsScreen({super.key});

  @override
  State<TeacherExamsScreen> createState() => _TeacherExamsScreenState();
}

class _TeacherExamsScreenState extends State<TeacherExamsScreen>
    with SingleTickerProviderStateMixin {
  List<Exam> _allExams = [];
  bool _isLoading = true;
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    _load();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final user = context.read<AuthProvider>().user;
    if (user == null) return;
    setState(() => _isLoading = true);
    final exams = await ApiService.getTeacherExams();
    setState(() {
      _allExams = exams;
      _isLoading = false;
    });
  }

  List<Exam> _filtered(String status) =>
      _allExams.where((e) => e.status == status).toList();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('My Exams'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_circle_outline,
                color: AppColors.primary, size: 24),
            onPressed: () => Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const CreateExamScreen()),
            ).then((_) => _load()),
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          labelColor: AppColors.primary,
          unselectedLabelColor: AppColors.textHint,
          indicatorColor: AppColors.primary,
          indicatorWeight: 2,
          labelStyle: const TextStyle(
              fontSize: 13, fontWeight: FontWeight.w600),
          tabs: [
            Tab(text: 'Active (${_filtered('active').length})'),
            Tab(text: 'Scheduled (${_filtered('scheduled').length})'),
            Tab(text: 'Closed (${_filtered('closed').length})'),
          ],
        ),
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: AppColors.primary))
          : TabBarView(
              controller: _tabController,
              children: ['active', 'scheduled', 'closed'].map((status) {
                final exams = _filtered(status);
                return exams.isEmpty
                    ? EmptyState(
                        icon: Icons.quiz_outlined,
                        title: 'No ${status == 'scheduled' ? 'scheduled' : status} exams',
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: exams.length,
                        itemBuilder: (context, i) {
                          final exam = exams[i];
                          return ExamTile(
                            title: exam.title,
                            examType: exam.examType,
                            courseName: exam.courseName,
                            totalQuestions: exam.totalQuestions,
                            status: exam.status,
                            onTap: () => Navigator.push(
                              context,
                              MaterialPageRoute(
                                  builder: (_) =>
                                      ExamDetailScreen(exam: exam)),
                            ).then((_) => _load()),
                          ).animate(
                                  delay: Duration(milliseconds: i * 60))
                              .fadeIn()
                              .slideX(begin: 0.05);
                        },
                      );
              }).toList(),
            ),
    );
  }
}
