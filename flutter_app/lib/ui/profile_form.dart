import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../core/validation.dart';
import '../theme.dart';
import 'common.dart';

class ProfileDraft {
  const ProfileDraft({
    required this.birthDate,
    required this.sex,
    required this.heightCm,
    required this.weightKg,
    required this.activityLevel,
    required this.targetWeightKg,
  });

  final String birthDate;
  final Sex sex;
  final double heightCm;
  final double weightKg;
  final ActivityLevel activityLevel;
  final double? targetWeightKg;
}

class ProfileForm extends StatefulWidget {
  const ProfileForm({
    super.key,
    required this.goal,
    this.initial,
    required this.submitLabel,
    required this.onSubmit,
  });

  final Goal goal;
  final Profile? initial;
  final String submitLabel;
  final Future<String?> Function(ProfileDraft draft) onSubmit;

  @override
  State<ProfileForm> createState() => _ProfileFormState();
}

class _ProfileFormState extends State<ProfileForm> {
  final _heightController = TextEditingController();
  final _weightController = TextEditingController();
  final _targetWeightController = TextEditingController();
  final _birthController = TextEditingController();
  String? _birthDate;
  Sex _sex = Sex.male;
  ActivityLevel _activityLevel = ActivityLevel.light;
  bool _pending = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final initial = widget.initial;
    if (initial != null) {
      _birthDate = initial.birthDate;
      _birthController.text = _displayDate(initial.birthDate);
      _sex = initial.sex;
      _heightController.text = _trimNumber(initial.heightCm);
      _weightController.text = _trimNumber(initial.weightKg);
      _targetWeightController.text = initial.targetWeightKg == null ? '' : _trimNumber(initial.targetWeightKg!);
      _activityLevel = initial.activityLevel;
    }
  }

  @override
  void dispose() {
    _heightController.dispose();
    _weightController.dispose();
    _targetWeightController.dispose();
    _birthController.dispose();
    super.dispose();
  }

  String _trimNumber(double value) =>
      value == value.roundToDouble() ? value.toStringAsFixed(0) : value.toString();

  String _displayDate(String iso) {
    final date = parseIsoDate(iso);
    return date == null ? iso : formatDateId(date);
  }

  double? _parseNumber(String text) => double.tryParse(text.trim().replaceAll(',', '.'));

  Future<void> _pickBirthDate() async {
    final now = DateTime.now();
    final initialDate = _birthDate == null ? DateTime(now.year - 25, now.month, now.day) : parseIsoDate(_birthDate!)!;
    final picked = await showDatePicker(
      context: context,
      initialDate: initialDate,
      firstDate: DateTime(now.year - 120, now.month, now.day),
      lastDate: now,
      helpText: 'Pilih tanggal lahir',
    );
    if (picked == null || !mounted) return;
    setState(() {
      _birthDate = isoDate(picked);
      _birthController.text = formatDateId(picked);
    });
  }

  Future<void> _submit() async {
    if (_pending) return;
    setState(() {
      _error = null;
      _pending = true;
    });

    final height = _parseNumber(_heightController.text);
    final weight = _parseNumber(_weightController.text);
    final targetText = _targetWeightController.text.trim();
    final target = targetText.isEmpty ? null : _parseNumber(targetText);

    String? error;
    if (_birthDate == null) {
      error = 'Tanggal lahir wajib diisi';
    } else if (targetText.isNotEmpty && target == null) {
      error = 'Berat tujuan harus berupa angka';
    } else {
      error = validateProfileInput(
        birthDate: _birthDate!,
        heightCm: height,
        weightKg: weight,
        targetWeightKg: target,
      );
    }

    error ??= await widget.onSubmit(
      ProfileDraft(
        birthDate: _birthDate!,
        sex: _sex,
        heightCm: height!,
        weightKg: weight!,
        activityLevel: _activityLevel,
        targetWeightKg: target,
      ),
    );

    if (!mounted) return;
    setState(() {
      _pending = false;
      _error = error;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;

    Widget sexButton(Sex value) {
      final selected = _sex == value;
      return Expanded(
        child: Semantics(
          button: true,
          selected: selected,
          child: Material(
            color: selected ? colors.primary : colors.card,
            borderRadius: BorderRadius.circular(16),
            child: InkWell(
              onTap: () => setState(() => _sex = value),
              borderRadius: BorderRadius.circular(16),
              child: Container(
                height: 52,
                alignment: Alignment.center,
                child: Text(
                  value.label,
                  style: context.texts.bodyLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: selected ? colors.onPrimary : colors.foreground,
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Jenis kelamin (untuk rumus)',
            style: context.texts.bodySmall?.copyWith(fontWeight: FontWeight.w700, color: colors.mutedForeground)),
        const SizedBox(height: 6),
        Row(
          children: [
            sexButton(Sex.male),
            const SizedBox(width: 8),
            sexButton(Sex.female),
          ],
        ),
        const SizedBox(height: 14),
        FieldLabel(
          label: 'Tanggal lahir',
          child: TextField(
            controller: _birthController,
            readOnly: true,
            onTap: _pickBirthDate,
            decoration: const InputDecoration(hintText: 'Pilih tanggal lahir', suffixIcon: Icon(Icons.calendar_today_rounded, size: 20)),
          ),
        ),
        const SizedBox(height: 14),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: FieldLabel(
                label: 'Tinggi (cm)',
                child: TextField(
                  controller: _heightController,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(hintText: '170'),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: FieldLabel(
                label: 'Berat (kg)',
                child: TextField(
                  controller: _weightController,
                  keyboardType: const TextInputType.numberWithOptions(decimal: true),
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(hintText: '60'),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        FieldLabel(
          label: 'Aktivitas harian',
          child: DropdownButtonFormField<ActivityLevel>(
            initialValue: _activityLevel,
            isExpanded: true,
            decoration: const InputDecoration(),
            dropdownColor: colors.card,
            borderRadius: BorderRadius.circular(16),
            items: [
              for (final level in ActivityLevel.values)
                DropdownMenuItem(
                  value: level,
                  child: Text(level.label, style: context.texts.bodyLarge?.copyWith(fontWeight: FontWeight.w700)),
                ),
            ],
            onChanged: (value) {
              if (value != null) setState(() => _activityLevel = value);
            },
          ),
        ),
        const SizedBox(height: 14),
        FieldLabel(
          label: 'Berat tujuan (kg), boleh dikosongkan',
          child: TextField(
            controller: _targetWeightController,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            textInputAction: TextInputAction.done,
            onSubmitted: (_) => _submit(),
            decoration: const InputDecoration(hintText: 'Contoh: 60'),
          ),
        ),
        if (_error != null) ...[
          const SizedBox(height: 14),
          ErrorBox(message: _error!),
        ],
        const SizedBox(height: 20),
        FilledButton(
          onPressed: _pending ? null : _submit,
          child: Text(_pending ? 'Menghitung...' : widget.submitLabel),
        ),
      ],
    );
  }
}
