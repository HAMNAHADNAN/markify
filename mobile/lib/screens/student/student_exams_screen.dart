import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../models/models.dart';
import '../../services/api_service.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';
import 'course_exams_screen.dart';
import 'quiz_screen.dart';

// ─── Student Exams List ───────────────────────────────────────
class StudentExamsScreen extends StatefulWidget {
  const StudentExamsScreen({super.key});

  @override
  State<StudentExamsScreen> createState() => _StudentExamsScreenState();
}

class _StudentExamsScreenState extends State<StudentExamsScreen> {
  List<Exam> _exams = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _isLoading = true);
    final exams = await ApiService.getStudentExams();
    setState(() {
      _exams = exams;
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('All Exams'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_outlined, size: 20),
            onPressed: _load,
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        color: AppColors.primary,
        child: _isLoading
            ? ListView.builder(
                padding: const EdgeInsets.all(20),
                itemCount: 5,
                itemBuilder: (_, __) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: ShimmerBox(
                      width: double.infinity, height: 72, radius: 14),
                ),
              )
            : _exams.isEmpty
                ? const EmptyState(
                    icon: Icons.quiz_outlined,
                    title: 'No exams available',
                    subtitle: 'Check back later for new exams',
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(20),
                    itemCount: _exams.length,
                    itemBuilder: (context, i) {
                      final exam = _exams[i];
                      return ExamTile(
                        title: exam.title,
                        examType: exam.examType,
                        courseName: exam.courseName,
                        totalQuestions: exam.totalQuestions,
                        status: exam.status,
                        submitted: exam.submitted,
                        onTap: () {
                          if (exam.submitted == true) {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) => ResultScreen(
                                    examId: exam.id, examTitle: exam.title),
                              ),
                            );
                          } else if (exam.status == 'active') {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                  builder: (_) => QuizScreen(exam: exam)),
                            ).then((_) => _load());
                          }
                        },
                      ).animate(delay: Duration(milliseconds: i * 60))
                          .fadeIn()
                          .slideX(begin: 0.05);
                    },
                  ),
      ),
    );
  }
}

// ─── Student Results History ──────────────────────────────────
class StudentResultsScreen extends StatefulWidget {
  const StudentResultsScreen({super.key});

  @override
  State<StudentResultsScreen> createState() => _StudentResultsScreenState();
}

class _StudentResultsScreenState extends State<StudentResultsScreen> {
  List<ExamResult> _results = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _isLoading = true);
    final results = await ApiService.getStudentAllResults();
    setState(() {
      _results = results;
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(title: const Text('My Results')),
      body: RefreshIndicator(
        onRefresh: _load,
        color: AppColors.primary,
        child: _isLoading
            ? const Center(
                child: CircularProgressIndicator(color: AppColors.primary))
            : _results.isEmpty
                ? const EmptyState(
                    icon: Icons.bar_chart_outlined,
                    title: 'No results yet',
                    subtitle: 'Complete exams to see your results here',
                  )
                : ListView.builder(
                    padding: const EdgeInsets.all(20),
                    itemCount: _results.length,
                    itemBuilder: (context, i) {
                      final r = _results[i];
                      return _ResultCard(
                        result: r,
                        onTap: () => Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => ResultScreen(
                              examId: r.examId,
                              examTitle: r.examTitle ?? 'Exam',
                              result: r,
                            ),
                          ),
                        ),
                      ).animate(delay: Duration(milliseconds: i * 60))
                          .fadeIn()
                          .slideX(begin: 0.05);
                    },
                  ),
      ),
    );
  }
}

class _ResultCard extends StatelessWidget {
  final ExamResult result;
  final VoidCallback onTap;

  const _ResultCard({required this.result, required this.onTap});

  Color get _gradeColor {
    final p = result.percentage;
    if (p >= 80) return AppColors.success;
    if (p >= 60) return AppColors.warning;
    return AppColors.error;
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppColors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.divider, width: 0.5),
          boxShadow: [
            BoxShadow(
                color: AppColors.cardShadow,
                blurRadius: 6,
                offset: const Offset(0, 2))
          ],
        ),
        child: Row(
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: _gradeColor.withOpacity(0.1),
                borderRadius: BorderRadius.circular(12),
              ),
              alignment: Alignment.center,
              child: Text(
                result.grade,
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  color: _gradeColor,
                ),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    result.examTitle ?? 'Exam #${result.examId}',
                    style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textPrimary),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    '${result.score}/${result.totalMarks} marks  -  ${result.percentage.toStringAsFixed(0)}%',
                    style: const TextStyle(
                        fontSize: 12, color: AppColors.textSecondary),
                  ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right, color: AppColors.textHint, size: 20),
          ],
        ),
      ),
    );
  }
}

