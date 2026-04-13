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

class TeacherDashboard extends StatefulWidget {
  const TeacherDashboard({super.key});

  @override
  State<TeacherDashboard> createState() => _TeacherDashboardState();
}

class _TeacherDashboardState extends State<TeacherDashboard> {
  List<Exam> _exams = [];
  List<AppNotification> _notifications = [];
  bool _isLoading = true;

  String _displayFirstName(String? rawName) {
    final normalized = (rawName ?? 'Teacher')
        .replaceAllMapped(
          RegExp(r'(?<=[a-z])([A-Z])'),
          (match) => ' ${match.group(1)}',
        )
        .trim();
    if (normalized.isEmpty) return 'Teacher';
    final first = normalized.split(RegExp(r'\s+')).first;
    return first[0].toUpperCase() + first.substring(1);
  }

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final user = context.read<AuthProvider>().user;
    if (user == null) return;
    setState(() => _isLoading = true);
    final results = await Future.wait([
      ApiService.getTeacherExams(),
      ApiService.getNotifications(),
    ]);
    setState(() {
      _exams = results[0] as List<Exam>;
      _notifications = (results[1] as List<AppNotification>).take(10).toList();
      _isLoading = false;
    });
  }

  Future<void> _showNotifications() async {
    final notifications = await ApiService.getNotifications();
    if (!mounted) return;
    setState(() => _notifications = notifications);

    final liveExams = _exams.where((exam) => exam.status == 'active').length;
    final scheduledExams =
        _exams.where((exam) => exam.status == 'scheduled').length;
    final totalSubmissions =
        _exams.fold<int>(0, (sum, exam) => sum + exam.submissions.length);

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
                  'Teacher Alerts',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 16),
                NotificationTile(
                  icon: Icons.play_circle_outline,
                  title: '$liveExams live exam${liveExams == 1 ? '' : 's'}',
                  subtitle: 'These exams are currently visible to students.',
                ),
                NotificationTile(
                  icon: Icons.schedule_outlined,
                  title:
                      '$scheduledExams scheduled exam${scheduledExams == 1 ? '' : 's'}',
                  subtitle:
                      'Scheduled exams become live automatically at their start time.',
                ),
                NotificationTile(
                  icon: Icons.how_to_reg_outlined,
                  title:
                      '$totalSubmissions total submission${totalSubmissions == 1 ? '' : 's'}',
                  subtitle: 'Open an exam to inspect detailed student results.',
                ),
                ..._notifications.take(4).map(
                      (notification) => NotificationTile(
                        icon: notification.type == 'result.created'
                            ? Icons.bar_chart_outlined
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
                            Text(
                              '${_exams.length} exams created',
                              style: const TextStyle(
                                  fontSize: 13, color: AppColors.textSecondary),
                            ),
                          ],
                        ),
                      ),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          InkWell(
                            onTap: _showNotifications,
                            borderRadius: BorderRadius.circular(12),
                            child: Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: AppColors.chipBg,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: const Icon(
                                Icons.notifications_outlined,
                                color: AppColors.primary,
                                size: 22,
                              ),
                            ),
                          ),
                          const SizedBox(width: 10),
                          FloatingActionButton.small(
                            onPressed: () => Navigator.push(
                              context,
                              MaterialPageRoute(
                                  builder: (_) => const CreateExamScreen()),
                            ).then((result) {
                              if (result != null) _load();
                            }),
                            backgroundColor: AppColors.primary,
                            child: const Icon(Icons.add, color: Colors.white),
                          ),
                        ],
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
                  // Summary Row
                  Row(
                    children: [
                      Expanded(
                        child: AspectRatio(
                          aspectRatio: 1.15,
                          child: StatCard(
                            label: 'Total Exams',
                            value: '${_exams.length}',
                            icon: Icons.quiz_outlined,
                          ),
                        ).animate(delay: 100.ms).fadeIn().scale(begin: const Offset(0.9, 0.9)),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: AspectRatio(
                          aspectRatio: 1.15,
                          child: StatCard(
                            label: 'Active',
                            value: '${_exams.where((e) => e.status == 'active').length}',
                            icon: Icons.play_circle_outline,
                            iconBg: AppColors.success.withOpacity(0.1),
                            iconColor: AppColors.success,
                          ),
                        ).animate(delay: 200.ms).fadeIn().scale(begin: const Offset(0.9, 0.9)),
                      ),
                    ],
                  ),

                  const SizedBox(height: 24),

                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const SectionHeader(title: 'My Exams'),
                      ElevatedButton.icon(
                        onPressed: () => Navigator.push(
                          context,
                          MaterialPageRoute(
                              builder: (_) => const CreateExamScreen()),
                        ).then((result) {
                          if (result != null) _load();
                        }),
                        icon: const Icon(Icons.add, size: 16),
                        label: const Text('New'),
                        style: ElevatedButton.styleFrom(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 14, vertical: 8),
                          textStyle: const TextStyle(fontSize: 13),
                        ),
                      ),
                    ],
                  ).animate(delay: 300.ms).fadeIn(),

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
                  else if (_exams.isEmpty)
                    const EmptyState(
                      icon: Icons.quiz_outlined,
                      title: 'No exams yet',
                      subtitle: 'Tap the + button to create your first exam',
                    )
                  else
                    ...List.generate(
                      _exams.length,
                      (i) {
                        final exam = _exams[i];
                        return ExamTile(
                          title: exam.title,
                          examType: exam.examType,
                          courseName: exam.courseName,
                          totalQuestions: exam.totalQuestions,
                          status: exam.status,
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => ExamDetailScreen(exam: exam),
                            ),
                          ).then((_) => _load()),
                        ).animate(delay: Duration(milliseconds: 300 + i * 80))
                            .fadeIn()
                            .slideX(begin: 0.05);
                      },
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


