import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../models/models.dart';
import '../../services/api_service.dart';
import '../../services/auth_provider.dart';
import '../../theme/app_theme.dart';
import '../../widgets/common_widgets.dart';

class CreateExamScreen extends StatefulWidget {
  final Exam? initialExam;

  const CreateExamScreen({super.key, this.initialExam});

  bool get isEditing => initialExam != null;

  @override
  State<CreateExamScreen> createState() => _CreateExamScreenState();
}

class _CreateExamScreenState extends State<CreateExamScreen> {
  final _formKey = GlobalKey<FormState>();
  final _titleCtrl = TextEditingController();
  final _descriptionCtrl = TextEditingController();
  final _courseCtrl = TextEditingController();
  final _durationCtrl = TextEditingController(text: '60');
  AcademicOptions? _academicOptions;
  String? _selectedUniversity;
  String? _selectedDepartment;
  final Set<String> _years = {};
  final Set<String> _sections = {};
  DateTime? _scheduledFor;
  DateTime? _deadline;
  bool _isLoading = false;

  final List<_QuestionDraft> _questions = [];

  static const _yearOptions = ['First', 'Second', 'Third', 'Final'];
  static const _sectionOptions = ['A', 'B'];

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthProvider>().user;
    final exam = widget.initialExam;

    _titleCtrl.text = exam?.title ?? '';
    _descriptionCtrl.text = exam?.description ?? '';
    _courseCtrl.text = exam?.course ?? '';
    _selectedUniversity = exam?.university ?? user?.university;
    _selectedDepartment = exam?.department ?? user?.department;
    _durationCtrl.text = '${exam?.duration ?? 60}';
    _scheduledFor = exam?.scheduledFor;
    _deadline = exam?.deadline;
    _loadAcademicOptions();

    _years
      ..clear()
      ..addAll(exam?.targetYears.isNotEmpty == true
          ? exam!.targetYears
          : [if (user?.year != null) user!.year! else 'First']);

    _sections
      ..clear()
      ..addAll(exam?.targetSections.isNotEmpty == true
          ? exam!.targetSections
          : [if (user?.section != null) user!.section! else 'A']);

    if (exam != null && exam.questions.isNotEmpty) {
      _questions.addAll(exam.questions.map(_QuestionDraft.fromQuestion));
    } else {
      _questions.add(_QuestionDraft());
    }
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _descriptionCtrl.dispose();
    _courseCtrl.dispose();
    _durationCtrl.dispose();
    for (final question in _questions) {
      question.dispose();
    }
    super.dispose();
  }

  Future<void> _loadAcademicOptions() async {
    final options = await ApiService.getAcademicOptions();
    if (!mounted) return;
    setState(() {
      _academicOptions = options;
    });
  }

  void _addQuestion() {
    setState(() => _questions.add(_QuestionDraft()));
  }

  void _removeQuestion(int index) {
    if (_questions.length == 1) return;
    setState(() {
      _questions.removeAt(index).dispose();
    });
  }

  Future<void> _pickDateTime({
    required DateTime? currentValue,
    required ValueChanged<DateTime> onSelected,
  }) async {
    final now = DateTime.now();
    final date = await showDatePicker(
      context: context,
      initialDate: currentValue ?? now,
      firstDate: now,
      lastDate: DateTime(now.year + 5),
    );

    if (date == null || !mounted) return;

    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(currentValue ?? now),
    );

    if (time == null) return;

    onSelected(
      DateTime(
        date.year,
        date.month,
        date.day,
        time.hour,
        time.minute,
      ),
    );
  }

  Future<void> _pickScheduledFor() async {
    await _pickDateTime(
      currentValue: _scheduledFor,
      onSelected: (value) => setState(() => _scheduledFor = value),
    );
  }

  Future<void> _pickDeadline() async {
    await _pickDateTime(
      currentValue: _deadline,
      onSelected: (value) => setState(() => _deadline = value),
    );
  }

  void _toggleChoice(Set<String> values, String choice) {
    setState(() {
      if (values.contains(choice)) {
        if (values.length > 1) {
          values.remove(choice);
        }
      } else {
        values.add(choice);
      }
    });
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    if (_years.isEmpty || _sections.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Please select at least one year and one section.'),
          backgroundColor: AppColors.error,
        ),
      );
      return;
    }

    if (_scheduledFor != null &&
        _deadline != null &&
        !_deadline!.isAfter(_scheduledFor!)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Deadline must be after the scheduled start time.'),
          backgroundColor: AppColors.error,
        ),
      );
      return;
    }

    for (final question in _questions) {
      if (!question.isValid()) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Please complete all question fields.'),
            backgroundColor: AppColors.error,
          ),
        );
        return;
      }
    }

    final payload = {
      'title': _titleCtrl.text.trim(),
      'description': _descriptionCtrl.text.trim(),
      'university': _selectedUniversity,
      'department': _selectedDepartment,
      'targetYears': _years.toList(),
      'targetSections': _sections.toList(),
      'course': _courseCtrl.text.trim(),
      'duration': int.tryParse(_durationCtrl.text.trim()) ?? 60,
      'scheduledFor': _scheduledFor?.toIso8601String(),
      'deadline': _deadline?.toIso8601String(),
      'questions': _questions.map((question) => question.toApiPayload()).toList(),
    };

    setState(() => _isLoading = true);

    try {
      late final Exam savedExam;
      if (widget.isEditing) {
        final response = await ApiService.updateExam(widget.initialExam!.id, payload);
        savedExam = response['exam'] as Exam;
      } else {
        final response = await ApiService.createExam(payload);
        savedExam = response['exam'] as Exam;
      }

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            widget.isEditing ? 'Exam updated successfully.' : 'Exam created successfully.',
          ),
          backgroundColor: AppColors.success,
        ),
      );
      Navigator.pop(context, savedExam);
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(error.toString().replaceFirst('Exception: ', '')),
          backgroundColor: AppColors.error,
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        title: Text(widget.isEditing ? 'Edit Exam' : 'Create Exam'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new, size: 18),
          onPressed: () => Navigator.pop(context),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _SectionLabel(label: 'Exam Details'),
              const SizedBox(height: 12),
              TextFormField(
                controller: _titleCtrl,
                decoration: const InputDecoration(
                  labelText: 'Exam Title',
                  prefixIcon: Icon(Icons.title_outlined, size: 20),
                ),
                validator: (value) =>
                    value == null || value.isEmpty ? 'Title is required' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _descriptionCtrl,
                maxLines: 4,
                decoration: const InputDecoration(
                  labelText: 'Description',
                  prefixIcon: Icon(Icons.description_outlined, size: 20),
                  alignLabelWithHint: true,
                ),
                validator: (value) =>
                    value == null || value.trim().isEmpty ? 'Description is required' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _courseCtrl,
                decoration: const InputDecoration(
                  labelText: 'Course',
                  prefixIcon: Icon(Icons.book_outlined, size: 20),
                ),
                validator: (value) =>
                    value == null || value.isEmpty ? 'Course is required' : null,
              ),
              const SizedBox(height: 14),
              TextFormField(
                controller: _durationCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Duration (minutes)',
                  prefixIcon: Icon(Icons.timer_outlined, size: 20),
                ),
                validator: (value) =>
                    value == null || value.isEmpty ? 'Duration is required' : null,
              ),
              const SizedBox(height: 14),
              InkWell(
                onTap: _pickScheduledFor,
                borderRadius: BorderRadius.circular(12),
                child: InputDecorator(
                  decoration: const InputDecoration(
                    labelText: 'Scheduled for / Start date',
                    prefixIcon: Icon(Icons.schedule_outlined, size: 20),
                  ),
                  child: Text(
                    _scheduledFor == null
                        ? 'Start immediately'
                        : '${_scheduledFor!.day}/${_scheduledFor!.month}/${_scheduledFor!.year} ${TimeOfDay.fromDateTime(_scheduledFor!).format(context)}',
                    style: TextStyle(
                      color: _scheduledFor == null ? AppColors.textHint : AppColors.textPrimary,
                      fontSize: 14,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              InkWell(
                onTap: _pickDeadline,
                borderRadius: BorderRadius.circular(12),
                child: InputDecorator(
                  decoration: const InputDecoration(
                    labelText: 'Deadline',
                    prefixIcon: Icon(Icons.event_outlined, size: 20),
                  ),
                  child: Text(
                    _deadline == null
                        ? 'No deadline selected'
                        : '${_deadline!.day}/${_deadline!.month}/${_deadline!.year} ${TimeOfDay.fromDateTime(_deadline!).format(context)}',
                    style: TextStyle(
                      color: _deadline == null ? AppColors.textHint : AppColors.textPrimary,
                      fontSize: 14,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 24),
              const _SectionLabel(label: 'Target Audience'),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: _selectedUniversity,
                decoration: const InputDecoration(
                  labelText: 'University',
                  prefixIcon: Icon(Icons.account_balance_outlined, size: 20),
                ),
                items: (_academicOptions?.universities ?? const <String>[])
                    .map(
                      (university) => DropdownMenuItem(
                        value: university,
                        child: Text(university),
                      ),
                    )
                    .toList(),
                onChanged: (value) => setState(() => _selectedUniversity = value),
                validator: (value) =>
                    value == null || value.isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 14),
              DropdownButtonFormField<String>(
                initialValue: _selectedDepartment,
                decoration: const InputDecoration(
                  labelText: 'Department',
                  prefixIcon: Icon(Icons.domain_outlined, size: 20),
                ),
                items: (_academicOptions?.departments ?? const <String>[])
                    .map(
                      (department) => DropdownMenuItem(
                        value: department,
                        child: Text(department),
                      ),
                    )
                    .toList(),
                onChanged: (value) => setState(() => _selectedDepartment = value),
                validator: (value) =>
                    value == null || value.isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 14),
              const Text(
                'Select years',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textSecondary,
                ),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _yearOptions
                    .map(
                      (year) => FilterChip(
                        label: Text(year),
                        selected: _years.contains(year),
                        onSelected: (_) => _toggleChoice(_years, year),
                        selectedColor: AppColors.primary.withValues(alpha: 0.12),
                        checkmarkColor: AppColors.primary,
                      ),
                    )
                    .toList(),
              ),
              const SizedBox(height: 14),
              const Text(
                'Select sections',
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: AppColors.textSecondary,
                ),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: _sectionOptions
                    .map(
                      (section) => FilterChip(
                        label: Text('Section $section'),
                        selected: _sections.contains(section),
                        onSelected: (_) => _toggleChoice(_sections, section),
                        selectedColor: AppColors.primary.withValues(alpha: 0.12),
                        checkmarkColor: AppColors.primary,
                      ),
                    )
                    .toList(),
              ),
              const SizedBox(height: 24),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const _SectionLabel(label: 'Questions'),
                  TextButton.icon(
                    onPressed: _addQuestion,
                    icon: const Icon(Icons.add, size: 18),
                    label: const Text('Add Question'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              ...List.generate(
                _questions.length,
                (index) => Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: _QuestionEditor(
                    index: index,
                    draft: _questions[index],
                    onRemove: _questions.length == 1 ? null : () => _removeQuestion(index),
                  ),
                ),
              ),
              const SizedBox(height: 20),
              PrimaryButton(
                label: widget.isEditing ? 'Save Changes' : 'Create Exam',
                onPressed: _save,
                isLoading: _isLoading,
                icon: widget.isEditing ? Icons.save_outlined : Icons.add_circle_outline,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuestionDraft {
  final textCtrl = TextEditingController();
  final optionCtrls = List.generate(4, (_) => TextEditingController());
  int correctAnswer = 0;
  int marks = 1;

  _QuestionDraft();

  _QuestionDraft.fromQuestion(Question question) {
    textCtrl.text = question.text;
    for (var i = 0; i < optionCtrls.length; i++) {
      optionCtrls[i].text = i < question.options.length ? question.options[i] : '';
    }
    correctAnswer = question.correctAnswer ?? 0;
    marks = question.marks;
  }

  bool isValid() {
    return textCtrl.text.trim().isNotEmpty &&
        optionCtrls.every((controller) => controller.text.trim().isNotEmpty);
  }

  Map<String, dynamic> toApiPayload() => {
        'text': textCtrl.text.trim(),
        'type': 'mcq',
        'options': optionCtrls.map((controller) => controller.text.trim()).toList(),
        'correctAnswer': correctAnswer,
        'marks': marks,
      };

  void dispose() {
    textCtrl.dispose();
    for (final controller in optionCtrls) {
      controller.dispose();
    }
  }
}

class _QuestionEditor extends StatefulWidget {
  final int index;
  final _QuestionDraft draft;
  final VoidCallback? onRemove;

  const _QuestionEditor({
    required this.index,
    required this.draft,
    this.onRemove,
  });

  @override
  State<_QuestionEditor> createState() => _QuestionEditorState();
}

class _QuestionEditorState extends State<_QuestionEditor> {
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: AppColors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.divider, width: 0.5),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(
                'Question ${widget.index + 1}',
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textPrimary,
                ),
              ),
              const Spacer(),
              if (widget.onRemove != null)
                IconButton(
                  onPressed: widget.onRemove,
                  icon: const Icon(Icons.delete_outline, color: AppColors.error, size: 18),
                ),
            ],
          ),
          const SizedBox(height: 8),
          TextFormField(
            controller: widget.draft.textCtrl,
            maxLines: 4,
            decoration: const InputDecoration(
              labelText: 'Question text',
              alignLabelWithHint: true,
              contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 18),
            ),
            validator: (value) => value == null || value.isEmpty ? 'Required' : null,
          ),
          const SizedBox(height: 14),
          ...List.generate(4, (optionIndex) {
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: TextFormField(
                controller: widget.draft.optionCtrls[optionIndex],
                decoration: InputDecoration(
                  labelText: 'Option ${optionIndex + 1}',
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                ),
                validator: (value) => value == null || value.isEmpty ? 'Required' : null,
              ),
            );
          }),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<int>(
                  initialValue: widget.draft.correctAnswer,
                  decoration: const InputDecoration(labelText: 'Correct option'),
                  items: const [
                    DropdownMenuItem(value: 0, child: Text('Option 1')),
                    DropdownMenuItem(value: 1, child: Text('Option 2')),
                    DropdownMenuItem(value: 2, child: Text('Option 3')),
                    DropdownMenuItem(value: 3, child: Text('Option 4')),
                  ],
                  onChanged: (value) => setState(() => widget.draft.correctAnswer = value ?? 0),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: DropdownButtonFormField<int>(
                  initialValue: widget.draft.marks,
                  decoration: const InputDecoration(labelText: 'Marks'),
                  items: const [1, 2, 5, 10]
                      .map((mark) => DropdownMenuItem(value: mark, child: Text('$mark')))
                      .toList(),
                  onChanged: (value) => setState(() => widget.draft.marks = value ?? 1),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  final String label;
  const _SectionLabel({required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 3,
          height: 16,
          decoration: BoxDecoration(
            color: AppColors.primary,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          label,
          style: const TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w700,
            color: AppColors.textPrimary,
          ),
        ),
      ],
    );
  }
}
