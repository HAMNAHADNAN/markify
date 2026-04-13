import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import '../../models/models.dart';
import '../../services/api_service.dart';
import '../../services/auth_provider.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';
import '../student/course_exams_screen.dart';
import '../student/quiz_screen.dart';
import '../student/student_exams_screen.dart';

class StudentDashboard extends StatefulWidget {
  const StudentDashboard({super.key});

  @override
  State<StudentDashboard> createState() => _StudentDashboardState();
}

class _StudentDashboardState extends State<StudentDashboard> {
  StudentStats? _stats;
  List<Course> _courses = [];
  List<Exam> _liveExams = [];
  List<Exam> _scheduledExams = [];
  List<AppNotification> _notifications = [];
  bool _isLoading = true;

  String _displayFirstName(String? rawName) {
    final normalized = (rawName ?? 'Student')
        .replaceAllMapped(
          RegExp(r'(?<=[a-z])([A-Z])'),
          (match) => ' ${match.group(1)}',
        )
        .trim();
    if (normalized.isEmpty) return 'Student';
    final first = normalized.split(RegExp(r'\s+')).first;
    return first[0].toUpperCase() + first.substring(1);
  }

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _isLoading = true);
    final results = await Future.wait([
      ApiService.getStudentStats(),
      ApiService.getCourses(),
      ApiService.getStudentExams(),
      ApiService.getNotifications(),
    ]);
    final exams = results[2] as List<Exam>;
    final notifications = results[3] as List<AppNotification>;
    setState(() {
      _stats = results[0] as StudentStats?;
      _courses = results[1] as List<Course>;
      _liveExams = exams
          .where((exam) => exam.status == 'active' && !exam.submitted)
          .toList();
      _scheduledExams = exams
          .where((exam) => exam.status == 'scheduled' && !exam.submitted)
          .toList();
      _notifications = notifications.take(10).toList();
      _isLoading = false;
    });
  }

  Future<void> _showNotifications() async {
    final notifications = await ApiService.getNotifications();
    if (!mounted) return;

    setState(() => _notifications = notifications);

    await showModalBottomSheet(
      context: context,
      backgroundColor: AppColors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      isScrollControlled: true,
      builder: (context) => SafeArea(
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.of(context).size.height * 0.72,
          ),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
            child: ListView(
              shrinkWrap: true,
              children: [
                const Text(
                  'Notifications',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 16),
                if (_notifications.isEmpty)
                  const NotificationTile(
                    icon: Icons.notifications_none_outlined,
                    title: 'No notifications yet',
                    subtitle: 'Exam updates and result alerts will appear here.',
                  ),
                ..._notifications.take(5).map(
                      (notification) => NotificationTile(
                        icon: notification.type == 'result.available'
                            ? Icons.bar_chart_outlined
                            : notification.type == 'exam.started'
                                ? Icons.notifications_active_outlined
                            : Icons.campaign_outlined,
                        title: notification.title,
                        subtitle: notification.message,
                      ),
                    ),
              ],
            ),
          ),
        ),
      ),
    );

    await ApiService.markNotificationsRead();
    if (mounted) {
      final refreshed = await ApiService.getNotifications();
      if (mounted) {
        setState(() => _notifications = refreshed);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    return Scaffold(
      backgroundColor: AppColors.background,
      body: RefreshIndicator(
        onRefresh: _load,
        color: AppColors.primary,
        child: CustomScrollView(
          slivers: [
            SliverAppBar(
              expandedHeight: 120,
              floating: true,
              pinned: false,
              backgroundColor: AppColors.white,
              elevation: 0,
              flexibleSpace: FlexibleSpaceBar(
                background: Container(
                  color: AppColors.white,
                  padding: const EdgeInsets.fromLTRB(24, 60, 24, 0),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              'Hello, ${_displayFirstName(user?.fullName)}!',
                              style: const TextStyle(
                                fontSize: 22,
                                fontWeight: FontWeight.w700,
                                color: AppColors.textPrimary,
                              ),
                            ),
                            const Text(
                              'Ready for today\'s assessments?',
                              style: TextStyle(
                                  fontSize: 13, color: AppColors.textSecondary),
                            ),
                          ],
                        ),
                      ),
                      // Notification bell
                      InkWell(
                        onTap: _showNotifications,
                        borderRadius: BorderRadius.circular(12),
                        child: Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: AppColors.chipBg,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(Icons.notifications_outlined,
                              color: AppColors.primary, size: 22),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),

            SliverPadding(
              padding: const EdgeInsets.all(20),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  // Stats Grid
                  if (_isLoading)
                    GridView.count(
                      crossAxisCount: 3,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      crossAxisSpacing: 10,
                      childAspectRatio: 0.64,
                      children: List.generate(
                          3,
                          (_) => const ShimmerBox(
                              width: double.infinity, height: 100,
                              radius: 16)),
                    )
                  else
                    GridView.count(
                      crossAxisCount: 3,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      crossAxisSpacing: 10,
                      childAspectRatio: 0.64,
                      children: [
                        StatCard(
                          label: 'Available',
                          value: '${_stats?.availableExams ?? 0}',
                          icon: Icons.quiz_outlined,
                        ).animate().fadeIn(delay: 100.ms).scale(begin: const Offset(0.9, 0.9)),
                        StatCard(
                          label: 'Completed',
                          value: '${_stats?.completedExams ?? 0}',
                          icon: Icons.check_circle_outline,
                          iconBg: AppColors.success.withValues(alpha: 0.1),
                          iconColor: AppColors.success,
                        ).animate().fadeIn(delay: 200.ms).scale(begin: const Offset(0.9, 0.9)),
                        StatCard(
                          label: 'Avg Score',
                          value: '${(_stats?.avgScore ?? 0).toStringAsFixed(0)}%',
                          icon: Icons.bar_chart_rounded,
                          iconBg: AppColors.warning.withValues(alpha: 0.1),
                          iconColor: AppColors.warning,
                        ).animate().fadeIn(delay: 300.ms).scale(begin: const Offset(0.9, 0.9)),
                      ],
                    ),

                  const SizedBox(height: 24),

                  const SectionHeader(
                    title: 'Live Exams',
                  ).animate(delay: 360.ms).fadeIn(),

                  GestureDetector(
                    onTap: () => Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => const StudentExamsScreen(),
                      ),
                    ),
                    child: const Padding(
                      padding: EdgeInsets.only(top: 8),
                      child: Align(
                        alignment: Alignment.centerRight,
                        child: Text(
                          'See all',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: AppColors.primary,
                          ),
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 12),

                  if (_isLoading)
                    ...List.generate(
                      2,
                      (i) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: ShimmerBox(
                            width: double.infinity, height: 72, radius: 14),
                      ),
                    )
                  else if (_liveExams.isEmpty)
                    const EmptyState(
                      icon: Icons.play_circle_outline,
                      title: 'No live exams right now',
                      subtitle: 'Scheduled exams will appear here once they start.',
                    )
                  else
                    ...List.generate(
                      _liveExams.length > 3 ? 3 : _liveExams.length,
                      (i) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: ExamTile(
                          title: _liveExams[i].title,
                          examType: _liveExams[i].examType,
                          courseName: _liveExams[i].courseName,
                          totalQuestions: _liveExams[i].totalQuestions,
                          status: _liveExams[i].status,
                          submitted: _liveExams[i].submitted,
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => QuizScreen(exam: _liveExams[i]),
                            ),
                          ).then((_) => _load()),
                        ).animate(delay: Duration(milliseconds: 360 + i * 70))
                            .fadeIn()
                            .slideX(begin: 0.05),
                      ),
                    ),

                  const SizedBox(height: 24),

                  const SectionHeader(
                    title: 'Upcoming Exams',
                  ).animate(delay: 390.ms).fadeIn(),

                  const SizedBox(height: 12),

                  if (_isLoading)
                    ...List.generate(
                      2,
                      (i) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: ShimmerBox(
                            width: double.infinity, height: 72, radius: 14),
                      ),
                    )
                  else if (_scheduledExams.isEmpty)
                    const EmptyState(
                      icon: Icons.schedule_outlined,
                      title: 'No upcoming exams',
                      subtitle: 'Scheduled exams will appear here before they start.',
                    )
                  else
                    ...List.generate(
                      _scheduledExams.length > 3 ? 3 : _scheduledExams.length,
                      (i) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: ExamTile(
                          title: _scheduledExams[i].title,
                          examType: _scheduledExams[i].examType,
                          courseName: _scheduledExams[i].courseName,
                          totalQuestions: _scheduledExams[i].totalQuestions,
                          status: _scheduledExams[i].status,
                          submitted: _scheduledExams[i].submitted,
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => const StudentExamsScreen(),
                            ),
                          ),
                        ).animate(delay: Duration(milliseconds: 390 + i * 70))
                            .fadeIn()
                            .slideX(begin: 0.05),
                      ),
                    ),

                  const SizedBox(height: 24),

                  const SectionHeader(
                    title: 'My Courses',
                  ).animate(delay: 400.ms).fadeIn(),

                  const SizedBox(height: 12),

                  if (_isLoading)
                    ...List.generate(
                      3,
                      (i) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: ShimmerBox(
                            width: double.infinity, height: 72, radius: 14),
                      ),
                    )
                  else if (_courses.isEmpty)
                    const EmptyState(
                      icon: Icons.book_outlined,
                      title: 'No courses yet',
                      subtitle: 'Your enrolled courses will appear here',
                    )
                  else
                    ...List.generate(
                      _courses.length,
                      (i) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: CourseCard(
                          name: _courses[i].name,
                          code: _courses[i].code,
                          examCount: _courses[i].examCount,
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) =>
                                  CourseExamsScreen(course: _courses[i]),
                            ),
                          ),
                        ).animate(delay: Duration(milliseconds: 400 + i * 80))
                            .fadeIn()
                            .slideX(begin: 0.05),
                      ),
                    ),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }
}


