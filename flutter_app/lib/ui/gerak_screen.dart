import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';

class GerakScreen extends StatefulWidget {
  const GerakScreen({super.key, required this.onReload, required this.onBack});

  final VoidCallback onReload;
  final VoidCallback onBack;

  @override
  State<GerakScreen> createState() => _GerakScreenState();
}

class _GerakScreenState extends State<GerakScreen> {
  static const _durations = [15, 30, 45, 60];

  bool _started = false;
  bool _loading = true;
  String? _error;
  double _weightKg = 60;
  String _today = '';
  List<Activity> _activities = const [];
  List<ActivityLog> _logs = const [];
  WeeklySummary _summary = const WeeklySummary(moderateMinutes: 0, strengthDays: 0, kcal: 0);
  int _minutes = 30;
  String? _pendingCode;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _load();
  }

  Future<void> _load() async {
    final scope = AppScope.of(context);
    final db = scope.controller.db;
    final userId = scope.userId;
    try {
      final profile = await db.getProfile(userId);
      if (profile == null) {
        if (mounted) setState(() => _loading = false);
        return;
      }
      final today = todayInTimeZone(profile.timezone);
      final start = addDaysIso(today, -6);
      final activities = await db.getActivities();
      final logs = await db.getActivityLogs(userId, start, today);
      if (!mounted) return;
      setState(() {
        _weightKg = profile.weightKg;
        _today = today;
        _activities = activities;
        _logs = logs;
        _summary = summarizeWeek(logs);
        _loading = false;
        _error = null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Data gerak belum bisa dimuat. Coba lagi, ya.';
      });
    }
  }

  Future<void> _log(Activity activity) async {
    if (_pendingCode != null) return;
    setState(() {
      _pendingCode = activity.code;
      _error = null;
    });
    final scope = AppScope.of(context);
    try {
      final result = await scope.controller.db.addActivityLog(
        userId: scope.userId,
        activityCode: activity.code,
        date: _today,
        minutes: _minutes,
        weightKg: _weightKg,
      );
      if (!mounted) return;
      if (result == null) {
        setState(() {
          _pendingCode = null;
          _error = 'Aktivitas belum bisa disimpan. Coba lagi.';
        });
        return;
      }
      setState(() => _pendingCode = null);
      await _load();
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _pendingCode = null;
        _error = 'Aktivitas belum bisa disimpan. Coba lagi.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;

    if (_loading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    final progress = math.min(_summary.moderateMinutes / kModerateMinutesGoal, 1.0);
    final todayLogs = _logs.where((log) => log.date == _today).toList();

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 430),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
              children: [
                BackHeader(title: 'Gerak 7 hari terakhir', onBack: widget.onBack),
                const SizedBox(height: 16),
                HeroCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text('${_summary.moderateMinutes}',
                              style: texts.displayLarge?.copyWith(color: colors.accent, fontSize: 48)),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Padding(
                              padding: const EdgeInsets.only(bottom: 4),
                              child: Text('dari $kModerateMinutesGoal menit aktivitas sedang',
                                  style: texts.bodySmall?.copyWith(color: colors.heroMuted, fontSize: 13)),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(99),
                        child: LinearProgressIndicator(
                          value: progress,
                          minHeight: 12,
                          backgroundColor: colors.heroTrack,
                          valueColor: AlwaysStoppedAnimation<Color>(colors.accent),
                        ),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        'Latihan otot: ${_summary.strengthDays} dari $kStrengthDaysGoal hari · sekitar ${formatKcal(_summary.kcal)} kkal',
                        style: texts.bodySmall?.copyWith(color: colors.heroMuted, fontSize: 13),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(
                      child: Text('Catat $_minutes menit', style: texts.titleSmall?.copyWith(fontWeight: FontWeight.w800)),
                    ),
                    for (final value in _durations) ...[
                      const SizedBox(width: 6),
                      Semantics(
                        button: true,
                        selected: _minutes == value,
                        child: Material(
                          color: _minutes == value ? colors.primary : colors.card,
                          borderRadius: BorderRadius.circular(12),
                          child: InkWell(
                            onTap: () => setState(() => _minutes = value),
                            borderRadius: BorderRadius.circular(12),
                            child: Container(
                              constraints: const BoxConstraints(minWidth: 44, minHeight: 44),
                              alignment: Alignment.center,
                              padding: const EdgeInsets.symmetric(horizontal: 8),
                              child: Text(
                                '$value',
                                style: texts.labelSmall?.copyWith(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  color: _minutes == value ? colors.onPrimary : colors.foreground,
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 10),
                AppCard(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    children: [
                      for (var i = 0; i < _activities.length; i++)
                        _ActivityRow(
                          activity: _activities[i],
                          kcal: estimateActivityKcal(
                            met: _activities[i].met,
                            weightKg: _weightKg,
                            minutes: _minutes.toDouble(),
                          ),
                          minutes: _minutes,
                          busy: _pendingCode != null,
                          pending: _pendingCode == _activities[i].code,
                          divider: i < _activities.length - 1,
                          onLog: () => _log(_activities[i]),
                        ),
                    ],
                  ),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  ErrorBox(message: _error!),
                ],
                const SizedBox(height: 12),
                Text(
                  'Perkiraan untuk berat ${formatGrams(_weightKg)} kg, di luar energi istirahat. Kalori gerak tidak otomatis menambah jatah makan.',
                  style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
                ),
                const SizedBox(height: 14),
                AppCard(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: Text('Tercatat hari ini', style: texts.titleSmall?.copyWith(fontWeight: FontWeight.w800)),
                      ),
                      if (todayLogs.isEmpty)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 16),
                          child: Text('Belum ada gerak tercatat hari ini.',
                              style: texts.bodyMedium?.copyWith(color: colors.mutedForeground)),
                        )
                      else
                        for (final log in todayLogs)
                          Container(
                            constraints: const BoxConstraints(minHeight: 56),
                            decoration: BoxDecoration(
                              border: Border(top: BorderSide(color: colors.border)),
                            ),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Text(log.name, style: texts.bodyMedium?.copyWith(fontWeight: FontWeight.w700)),
                                      Text('${log.minutes} menit',
                                          style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                                    ],
                                  ),
                                ),
                                Text('${formatKcal(log.kcalEst)} kkal',
                                    style: texts.bodyMedium?.copyWith(fontWeight: FontWeight.w700)),
                              ],
                            ),
                          ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  'Target mingguan WHO: 150–300 menit aktivitas sedang, atau 75–150 menit berat, plus latihan otot 2 hari. Tidak perlu menebus makanan.',
                  style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _ActivityRow extends StatelessWidget {
  const _ActivityRow({
    required this.activity,
    required this.kcal,
    required this.minutes,
    required this.busy,
    required this.pending,
    required this.divider,
    required this.onLog,
  });

  final Activity activity;
  final double kcal;
  final int minutes;
  final bool busy;
  final bool pending;
  final bool divider;
  final VoidCallback onLog;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    return Container(
      constraints: const BoxConstraints(minHeight: 64),
      decoration: BoxDecoration(
        border: divider ? Border(bottom: BorderSide(color: colors.border)) : null,
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(activity.name, style: texts.bodyMedium?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 2),
                Text('Sekitar ${formatKcal(kcal)} kkal', style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
              ],
            ),
          ),
          const SizedBox(width: 10),
          Semantics(
            button: true,
            label: 'Catat ${activity.name} $minutes menit',
            child: Material(
              color: colors.muted,
              borderRadius: BorderRadius.circular(14),
              child: InkWell(
                onTap: busy ? null : onLog,
                borderRadius: BorderRadius.circular(14),
                child: Container(
                  height: 44,
                  constraints: const BoxConstraints(minWidth: 76),
                  alignment: Alignment.center,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: Text(
                    pending ? '...' : 'Catat',
                    style: texts.labelLarge?.copyWith(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: busy ? colors.mutedForeground : colors.foreground,
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
