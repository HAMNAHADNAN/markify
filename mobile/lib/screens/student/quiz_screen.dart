import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../models/models.dart';
import '../../services/api_service.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';
import 'course_exams_screen.dart';

class QuizScreen extends StatefulWidget {
  final Exam exam;
  const QuizScreen({super.key, required this.exam});

  @override
  State<QuizScreen> createState() => _QuizScreenState();
}

class _QuizScreenState extends State<QuizScreen> {
  List<Question> _questions = [];
  int _currentIndex = 0;
  Map<String, int> _answers = {};
  bool _isLoading = true;
  bool _isSubmitting = false;
  int _remainingSeconds = 0;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    final exam = await ApiService.getStudentExam(widget.exam.id);
    setState(() {
      _questions = exam.questions;
      _isLoading = false;
      _remainingSeconds = exam.durationMinutes * 60;
    });
    _startTimer();
  }

  void _startTimer() {
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (_remainingSeconds <= 0) {
        t.cancel();
        _submitExam();
      } else {
        setState(() => _remainingSeconds--);
      }
    });
  }

  String get _timerLabel {
    final m = (_remainingSeconds ~/ 60).toString().padLeft(2, '0');
    final s = (_remainingSeconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  Color get _timerColor {
    if (_remainingSeconds <= 60) return AppColors.error;
    if (_remainingSeconds <= 300) return AppColors.warning;
    return AppColors.primary;
  }

  void _selectAnswer(int optionIndex) {
    final q = _questions[_currentIndex];
    setState(() => _answers[q.id] = optionIndex);
  }

  void _nextQuestion() {
    if (_currentIndex < _questions.length - 1) {
      setState(() => _currentIndex++);
    }
  }

  void _prevQuestion() {
    if (_currentIndex > 0) {
      setState(() => _currentIndex--);
    }
  }

  Future<void> _submitExam() async {
    _timer?.cancel();

    // Confirm dialog
    if (_answers.length < _questions.length) {
      final confirmed = await showDialog<bool>(
        context: context,
        builder: (_) => AlertDialog(
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          title: const Text('Submit Exam?'),
          content: Text(
            'You have answered ${_answers.length} of ${_questions.length} questions. '
            'Unanswered questions will be marked incorrect.',
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Cancel')),
            ElevatedButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Submit')),
          ],
        ),
      );
      if (confirmed != true) {
        _startTimer();
        return;
      }
    }

    setState(() => _isSubmitting = true);
    final result = await ApiService.submitExam(widget.exam.id, _answers);
    setState(() => _isSubmitting = false);

    if (!mounted) return;
    if (result['success']) {
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => ResultScreen(
            examId: widget.exam.id,
            examTitle: widget.exam.title,
            result: result['result'],
          ),
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(result['message'] ?? 'Submission failed'),
          backgroundColor: AppColors.error,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: Text(widget.exam.title),
        leading: IconButton(
          icon: const Icon(Icons.close, size: 20),
          onPressed: () => showDialog(
            context: context,
            builder: (_) => AlertDialog(
              shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16)),
              title: const Text('Exit Exam?'),
              content: const Text('Your progress will be lost.'),
              actions: [
                TextButton(
                    onPressed: () => Navigator.pop(context),
                    child: const Text('Stay')),
                TextButton(
                    onPressed: () {
                      _timer?.cancel();
                      Navigator.pop(context);
                      Navigator.pop(context);
                    },
                    child: const Text('Exit',
                        style: TextStyle(color: AppColors.error))),
              ],
            ),
          ),
        ),
        actions: [
          // Timer
          Container(
            margin: const EdgeInsets.only(right: 16),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: _timerColor.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Row(
              children: [
                Icon(Icons.timer_outlined, size: 14, color: _timerColor),
                const SizedBox(width: 4),
                Text(
                  _timerLabel,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: _timerColor,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: AppColors.primary))
          : _questions.isEmpty
              ? const EmptyState(
                  icon: Icons.quiz_outlined,
                  title: 'No questions found')
              : Column(
                  children: [
                    // Progress
                    Container(
                      color: AppColors.white,
                      padding: const EdgeInsets.symmetric(
                          horizontal: 20, vertical: 12),
                      child: Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'Question ${_currentIndex + 1} of ${_questions.length}',
                                style: const TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.textSecondary),
                              ),
                              Text(
                                '${_answers.length} answered',
                                style: const TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                    color: AppColors.primary),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(4),
                            child: LinearProgressIndicator(
                              value: (_currentIndex + 1) / _questions.length,
                              backgroundColor: AppColors.divider,
                              valueColor: const AlwaysStoppedAnimation(
                                  AppColors.primary),
                              minHeight: 4,
                            ),
                          ),
                        ],
                      ),
                    ),

                    Expanded(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.all(20),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Question
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(18),
                              decoration: BoxDecoration(
                                color: AppColors.white,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(
                                    color: AppColors.divider, width: 0.5),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                            horizontal: 10, vertical: 4),
                                        decoration: BoxDecoration(
                                          color: AppColors.chipBg,
                                          borderRadius:
                                              BorderRadius.circular(8),
                                        ),
                                        child: Text(
                                          'Q${_currentIndex + 1}',
                                          style: const TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w700,
                                            color: AppColors.primary,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 8),
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                            horizontal: 10, vertical: 4),
                                        decoration: BoxDecoration(
                                          color: AppColors.warning
                                              .withOpacity(0.1),
                                          borderRadius:
                                              BorderRadius.circular(8),
                                        ),
                                        child: Text(
                                          '${_questions[_currentIndex].marks} mark${_questions[_currentIndex].marks > 1 ? 's' : ''}',
                                          style: const TextStyle(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w600,
                                            color: AppColors.warning,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 12),
                                  Text(
                                    _questions[_currentIndex].questionText,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w500,
                                      color: AppColors.textPrimary,
                                      height: 1.5,
                                    ),
                                  ),
                                ],
                              ),
                            ).animate().fadeIn().slideY(begin: 0.05),

                            const SizedBox(height: 16),

                            // Options
                            ...([
                              ('A', _questions[_currentIndex].optionA),
                              ('B', _questions[_currentIndex].optionB),
                              ('C', _questions[_currentIndex].optionC),
                              ('D', _questions[_currentIndex].optionD),
                            ].asMap().entries.map((entry) {
                              final idx = entry.key;
                              final label = entry.value.$1;
                              final text = entry.value.$2;
                              final qId = _questions[_currentIndex].id;
                              final selected = _answers[qId] == idx;
                              return AnswerOption(
                                label: label,
                                text: text,
                                isSelected: selected,
                                onTap: () => _selectAnswer(idx),
                              )
                                  .animate(
                                      delay: Duration(
                                          milliseconds: idx * 60))
                                  .fadeIn()
                                  .slideX(begin: 0.05);
                            })),

                            const SizedBox(height: 16),

                            // Question navigator dots
                            Wrap(
                              spacing: 6,
                              runSpacing: 6,
                              children: List.generate(
                                _questions.length,
                                (i) {
                                  final answered =
                                      _answers.containsKey(_questions[i].id);
                                  final isCurrent = i == _currentIndex;
                                  return GestureDetector(
                                    onTap: () =>
                                        setState(() => _currentIndex = i),
                                    child: Container(
                                      width: 32,
                                      height: 32,
                                      decoration: BoxDecoration(
                                        color: isCurrent
                                            ? AppColors.primary
                                            : answered
                                                ? AppColors.success
                                                : AppColors.white,
                                        borderRadius:
                                            BorderRadius.circular(8),
                                        border: Border.all(
                                          color: isCurrent
                                              ? AppColors.primary
                                              : answered
                                                  ? AppColors.success
                                                  : AppColors.divider,
                                        ),
                                      ),
                                      alignment: Alignment.center,
                                      child: Text(
                                        '${i + 1}',
                                        style: TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600,
                                          color: (isCurrent || answered)
                                              ? AppColors.white
                                              : AppColors.textSecondary,
                                        ),
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                    // Bottom navigation
                    Container(
                      padding: const EdgeInsets.all(16),
                      color: AppColors.white,
                      child: SafeArea(
                        top: false,
                        child: Row(
                          children: [
                            if (_currentIndex > 0)
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: _prevQuestion,
                                  icon: const Icon(Icons.chevron_left,
                                      size: 18),
                                  label: const Text('Prev'),
                                ),
                              ),
                            if (_currentIndex > 0)
                              const SizedBox(width: 12),
                            Expanded(
                              flex: 2,
                              child: _currentIndex < _questions.length - 1
                                  ? ElevatedButton.icon(
                                      onPressed: _nextQuestion,
                                      icon: const Icon(Icons.chevron_right,
                                          size: 18),
                                      label: const Text('Next'),
                                    )
                                  : ElevatedButton.icon(
                                      onPressed:
                                          _isSubmitting ? null : _submitExam,
                                      icon: _isSubmitting
                                          ? const SizedBox(
                                              width: 16,
                                              height: 16,
                                              child:
                                                  CircularProgressIndicator(
                                                strokeWidth: 2,
                                                color: Colors.white,
                                              ),
                                            )
                                          : const Icon(
                                              Icons.check_circle_outline,
                                              size: 18),
                                      label: const Text('Submit'),
                                      style: ElevatedButton.styleFrom(
                                        backgroundColor: AppColors.success,
                                      ),
                                    ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
    );
  }
}
