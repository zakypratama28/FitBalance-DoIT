import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../core/validation.dart';
import '../data/database.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';

class ProgresScreen extends StatefulWidget {
  const ProgresScreen({super.key, required this.onReload, required this.onBack});

  final VoidCallback onReload;
  final VoidCallback onBack;

  @override
  State<ProgresScreen> createState() => _ProgresScreenState();
}

class _ProgresScreenState extends State<ProgresScreen> {
  final _weightController = TextEditingController();
  bool _started = false;
  bool _loading = true;
  bool _consent = true;
  bool _pending = false;
  bool _saved = false;
  String? _error;
  String? _formError;

  Profile? _profile;
  String _today = '';
  List<WeightLog> _logs = const [];
  WeeklyIntakeSummary _intake = const WeeklyIntakeSummary(daysLogged: 0, averageKcal: 0);
  double? _average;
  double? _change;
  int _weekDays = 0;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _load(updateInput: true);
  }

  @override
  void dispose() {
    _weightController.dispose();
    super.dispose();
  }

  String _trimNumber(double value) =>
      value == value.roundToDouble() ? value.toStringAsFixed(0) : formatGrams(value).replaceAll('.', '');

  Future<void> _load({bool updateInput = false}) async {
    final scope = AppScope.of(context);
    final db = scope.controller.db;
    final userId = scope.userId;
    try {
      final profile = await db.getProfile(userId);
      if (profile == null) {
        if (mounted) setState(() => _loading = false);
        return;
      }
      final consent = await db.hasActiveConsent(userId);
      if (!consent) {
        if (!mounted) return;
        setState(() {
          _profile = profile;
          _consent = false;
          _loading = false;
          _error = null;
        });
        return;
      }
      final today = todayInTimeZone(profile.timezone);
      final start = addDaysIso(today, -6);
      final logs = await db.getWeightLogs(userId);
      final intake = await db.getWeeklyIntakeSummary(userId, start, today);
      final latest = logs.isEmpty ? null : logs.last;
      final initialWeight = latest?.weightKg ?? profile.weightKg;
      if (!mounted) return;
      setState(() {
        _profile = profile;
        _consent = true;
        _today = today;
        _logs = logs;
        _intake = intake;
        _average = average7Day(logs, today);
        _change = weightChange(logs);
        _weekDays = logs.where((log) => log.date.compareTo(start) >= 0 && log.date.compareTo(today) <= 0).length;
        _loading = false;
        _error = null;
      });
      if (updateInput) _weightController.text = _trimNumber(initialWeight);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Progres belum bisa dimuat. Coba lagi, ya.';
      });
    }
  }

  Future<void> _saveWeight() async {
    if (_pending || _today.isEmpty) return;
    final weight = double.tryParse(_weightController.text.trim().replaceAll(',', '.'));
    final validation = validateWeight(weight);
    if (validation != null) {
      setState(() {
        _formError = validation;
        _saved = false;
      });
      return;
    }
    setState(() {
      _pending = true;
      _formError = null;
      _saved = false;
    });
    final scope = AppScope.of(context);
    try {
      await scope.controller.db.upsertWeight(scope.userId, _today, weight!);
      if (!mounted) return;
      setState(() {
        _pending = false;
        _saved = true;
      });
      await _load(updateInput: true);
      if (mounted) setState(() => _saved = true);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _pending = false;
        _formError = 'Berat belum bisa disimpan. Cek angkanya, ya.';
      });
    }
  }

  String _trendLabel() {
    final change = _change;
    if (change == null) return 'Catat beberapa hari untuk melihat tren';
    if (change.abs() < 0.05) return 'Stabil sejak catatan pertama';
    return '${change < 0 ? 'Turun' : 'Naik'} ${formatGrams(change.abs())} kg sejak catatan pertama';
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    if (_loading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    final profile = _profile;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 430),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
              children: [
                BackHeader(title: 'Progresmu', onBack: widget.onBack),
                const SizedBox(height: 16),
                if (_error != null) ErrorBox(message: _error!),
                if (!_consent)
                  const SafetyNotice(
                    child: 'Izin data kesehatan dicabut. Nyalakan lagi di Profil untuk mencatat berat dan melihat progres.',
                  )
                else if (profile != null) ...[
                  AppCard(
                    padding: const EdgeInsets.all(20),
                    radius: 28,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Berat, rata-rata 7 hari',
                            style: texts.bodySmall?.copyWith(fontWeight: FontWeight.w600, color: colors.mutedForeground, fontSize: 13)),
                        const SizedBox(height: 4),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.baseline,
                          textBaseline: TextBaseline.alphabetic,
                          children: [
                            Text(
                              _average == null ? '—' : formatGrams(_average!),
                              style: texts.displayLarge?.copyWith(fontSize: 46, letterSpacing: -1),
                            ),
                            const SizedBox(width: 6),
                            Text('kg', style: texts.titleMedium?.copyWith(color: colors.mutedForeground, fontWeight: FontWeight.w500)),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(color: colors.accent, borderRadius: BorderRadius.circular(10)),
                          child: Text(
                            _trendLabel(),
                            style: texts.labelSmall?.copyWith(color: colors.onAccent, fontWeight: FontWeight.w800, fontSize: 12),
                          ),
                        ),
                        WeightChart(logs: _logs),
                        if (profile.targetWeightKg != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 8),
                            child: Align(
                              alignment: Alignment.centerRight,
                              child: Text('Tujuan ${formatGrams(profile.targetWeightKg!)} kg',
                                  style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  IntrinsicHeight(
                    child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(
                        child: HeroCard(
                          padding: const EdgeInsets.all(16),
                          radius: 22,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('$_weekDays/7', style: texts.headlineMedium?.copyWith(color: colors.accent, fontSize: 30)),
                              const SizedBox(height: 4),
                              Text('hari berat tercatat, 7 hari terakhir',
                                  style: texts.bodySmall?.copyWith(color: colors.heroMuted)),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: AppCard(
                          padding: const EdgeInsets.all(16),
                          radius: 22,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                _intake.daysLogged > 0 ? formatKcal(_intake.averageKcal) : '—',
                                style: texts.headlineMedium?.copyWith(fontSize: 30),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                'kkal rata-rata harian${_intake.daysLogged > 0 ? ' dari ${_intake.daysLogged} hari' : ''}',
                                style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'Berat harian naik turun itu wajar. Yang dilihat adalah tren beberapa minggu, bukan satu angka.',
                    style: texts.bodySmall?.copyWith(color: colors.mutedForeground, fontSize: 13),
                  ),
                  const SizedBox(height: 16),
                  AppCard(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        FieldLabel(
                          label: 'Berat hari ini (kg)',
                          child: TextField(
                            controller: _weightController,
                            keyboardType: const TextInputType.numberWithOptions(decimal: true),
                            onChanged: (_) => setState(() => _saved = false),
                            onSubmitted: (_) => _saveWeight(),
                          ),
                        ),
                        if (_formError != null) ...[
                          const SizedBox(height: 10),
                          ErrorBox(message: _formError!),
                        ],
                        if (_saved) ...[
                          const SizedBox(height: 8),
                          Text('Tersimpan.', style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                        ],
                        const SizedBox(height: 12),
                        FilledButton(
                          onPressed: _pending ? null : _saveWeight,
                          child: Text(_pending ? 'Menyimpan...' : 'Catat berat hari ini'),
                        ),
                      ],
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
