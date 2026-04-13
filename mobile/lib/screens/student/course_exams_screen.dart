import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../models/models.dart';
import '../../services/api_service.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';
import 'quiz_screen.dart';

class CourseExamsScreen extends StatefulWidget {
  final Course course;
  const CourseExamsScreen({super.key, required this.course});

  @override
  State<CourseExamsScreen> createState() => _CourseExamsScreenState();
}

class _CourseExamsScreenState extends State<CourseExamsScreen> {
  List<Exam> _exams = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _isLoading = true);
    final exams = await ApiService.getStudentExams(courseId: widget.course.id);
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
        title: Text(widget.course.name),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new, size: 18),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: AppColors.primary),
            )
          : _exams.isEmpty
              ? const EmptyState(
                  icon: Icons.quiz_outlined,
                  title: 'No exams yet',
                  subtitle: 'Exams for this course will appear here',
                )
              : ListView.builder(
                  padding: const EdgeInsets.all(20),
                  itemCount: _exams.length,
                  itemBuilder: (context, i) {
                    final exam = _exams[i];
                    return ExamTile(
                      title: exam.title,
                      examType: exam.examType,
                      courseName: widget.course.name,
                      totalQuestions: exam.totalQuestions,
                      status: exam.status,
                      submitted: exam.submitted,
                      onTap: () {
                        if (exam.submitted) {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => ResultScreen(
                                examId: exam.id,
                                examTitle: exam.title,
                              ),
                            ),
                          );
                        } else if (exam.status == 'active') {
                          Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => QuizScreen(exam: exam),
                            ),
                          ).then((_) => _load());
                        }
                      },
                    )
                        .animate(delay: Duration(milliseconds: i * 80))
                        .fadeIn()
                        .slideX(begin: 0.05);
                  },
                ),
    );
  }
}

class ResultScreen extends StatefulWidget {
  final String examId;
  final String examTitle;
  final ExamResult? result;

  const ResultScreen({
    super.key,
    required this.examId,
    required this.examTitle,
    this.result,
  });

  @override
  State<ResultScreen> createState() => _ResultScreenState();
}

class _ResultScreenState extends State<ResultScreen> {
  ExamResult? _result;
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    if (widget.result != null) {
      _result = widget.result;
      _isLoading = false;
    } else {
      _load();
    }
  }

  Future<void> _load() async {
    final result = await ApiService.getStudentResult(widget.examId);
    setState(() {
      _result = result;
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: const Text('Result'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new, size: 18),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: AppColors.primary),
            )
          : _result == null
              ? const EmptyState(
                  icon: Icons.error_outline,
                  title: 'Result not found',
                )
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    children: [
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(28),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [AppColors.primary, AppColors.accent],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Column(
                          children: [
                            Text(
                              widget.examTitle,
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                                color: Colors.white70,
                              ),
                            ),
                            const SizedBox(height: 20),
                            Stack(
                              alignment: Alignment.center,
                              children: [
                                SizedBox(
                                  width: 120,
                                  height: 120,
                                  child: CircularProgressIndicator(
                                    value: _result!.percentage / 100,
                                    strokeWidth: 8,
                                    backgroundColor: Colors.white24,
                                    valueColor: const AlwaysStoppedAnimation(
                                      Colors.white,
                                    ),
                                  ),
                                ),
                                Column(
                                  children: [
                                    Text(
                                      '${_result!.percentage.toStringAsFixed(0)}%',
                                      style: const TextStyle(
                                        fontSize: 32,
                                        fontWeight: FontWeight.w800,
                                        color: Colors.white,
                                      ),
                                    ),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 10,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.white24,
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      child: Text(
                                        _result!.grade,
                                        style: const TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.w700,
                                          color: Colors.white,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                            const SizedBox(height: 20),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                              children: [
                                _ScoreStat(
                                  label: 'Score',
                                  value:
                                      '${_result!.score}/${_result!.totalMarks}',
                                ),
                                _ScoreStat(
                                  label: 'Submitted',
                                  value: _formatTime(_result!.submittedAt),
                                ),
                                _ScoreStat(
                                  label: 'Grade',
                                  value: _result!.grade,
                                ),
                              ],
                            ),
                          ],
                        ),
                      )
                          .animate()
                          .fadeIn(duration: 500.ms)
                          .scale(begin: const Offset(0.95, 0.95)),
                      const SizedBox(height: 20),
                      if ((_result!.details ?? const []).isEmpty)
                        const EmptyState(
                          icon: Icons.info_outline,
                          title: 'No answer review available',
                          subtitle: 'This result does not contain question-level details.',
                        )
                      else
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(18),
                          decoration: BoxDecoration(
                            color: AppColors.white,
                            borderRadius: BorderRadius.circular(18),
                            border: Border.all(color: AppColors.divider, width: 0.5),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Answer Review',
                                style: TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.w700,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                              const SizedBox(height: 14),
                              ..._result!.details!.map(
                                (detail) => Padding(
                                  padding: const EdgeInsets.only(bottom: 14),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        detail.questionText,
                                        style: const TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.w600,
                                          color: AppColors.textPrimary,
                                        ),
                                      ),
                                      const SizedBox(height: 10),
                                      AnswerOption(
                                        label: 'Y',
                                        text: 'Your answer: ${detail.selectedAnswer}',
                                        isSelected: true,
                                        isCorrect: detail.isCorrect,
                                      ),
                                      AnswerOption(
                                        label: 'C',
                                        text: 'Correct answer: ${detail.correctAnswer}',
                                        isSelected: false,
                                        isCorrect: true,
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      const SizedBox(height: 20),
                      SizedBox(
                        width: double.infinity,
                        height: 52,
                        child: OutlinedButton.icon(
                          onPressed: () => Navigator.pop(context),
                          icon: const Icon(Icons.arrow_back, size: 18),
                          label: const Text('Back to Exams'),
                        ),
                      ),
                    ],
                  ),
                ),
    );
  }

  String _formatTime(DateTime dt) {
    final h = dt.hour.toString().padLeft(2, '0');
    final m = dt.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }
}

class _ScoreStat extends StatelessWidget {
  final String label;
  final String value;

  const _ScoreStat({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Text(
            value,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              color: Colors.white,
            ),
          ),
          Text(
            label,
            style: const TextStyle(fontSize: 11, color: Colors.white70),
          ),
        ],
      ),
    );
  }
}
