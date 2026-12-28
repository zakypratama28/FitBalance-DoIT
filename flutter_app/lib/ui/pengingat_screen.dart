import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../core/validation.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';

class PengingatScreen extends StatefulWidget {
  const PengingatScreen({super.key});

  @override
  State<PengingatScreen> createState() => _PengingatScreenState();
}

class _PengingatScreenState extends State<PengingatScreen> {
  bool _started = false;
  bool _loading = true;
  bool _pending = false;
  bool _saved = false;
  bool _permissionDenied = false;
  String? _error;
  String _timezone = 'Asia/Jakarta';
  List<ReminderSetting> _reminders = const [];

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    _load();
  }

  Future<void> _load() async {
    final scope = AppScope.of(context);
    try {
      final profile = await scope.controller.db.getProfile(scope.userId);
      final reminders = await scope.controller.db.getReminders(scope.userId);
      if (!mounted) return;
      setState(() {
        _timezone = profile?.timezone ?? 'Asia/Jakarta';
        _reminders = reminders;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Jadwal pengingat belum bisa dimuat.';
      });
    }
  }

  void _patch(ReminderKind kind, {String? time, bool? enabled}) {
    setState(() {
      _saved = false;
      _reminders = _reminders
          .map((reminder) => reminder.kind == kind
              ? reminder.copyWith(time: time, enabled: enabled)
              : reminder)
          .toList();
    });
  }

  Future<void> _pickTime(ReminderSetting reminder) async {
    final parts = reminder.time.split(':');
    final picked = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1])),
      helpText: 'Jam ${reminder.kind.label.toLowerCase()}',
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(alwaysUse24HourFormat: true),
        child: child!,
      ),
    );
    if (picked == null || !mounted) return;
    final time = '${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}';
    _patch(reminder.kind, time: time);
  }

  Future<void> _save() async {
    if (_pending) return;
    String? invalid;
    for (final reminder in _reminders) {
      invalid = validateReminderTime(reminder.time);
      if (invalid != null) break;
    }
    if (invalid != null) {
      setState(() => _error = invalid);
      return;
    }
    setState(() {
      _pending = true;
      _error = null;
      _saved = false;
      _permissionDenied = false;
    });
    final scope = AppScope.of(context);
    try {
      final granted = await scope.controller.saveReminders(_reminders);
      if (!mounted) return;
      setState(() {
        _pending = false;
        _saved = true;
        _permissionDenied = !granted;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _pending = false;
        _error = 'Jadwal belum bisa disimpan. Coba lagi.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 430),
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : ListView(
                    padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
                    children: [
                      const BackHeader(title: 'Pengingat'),
                      const SizedBox(height: 14),
                      Text(
                        'Pilih jamnya. Waktu mengikuti ${timeZoneLabel(_timezone)} ($_timezone). Semua pengingat mati sampai kamu aktifkan.',
                        style: texts.bodySmall?.copyWith(color: colors.mutedForeground, fontSize: 13, height: 1.5),
                      ),
                      const SizedBox(height: 14),
                      AppCard(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        child: Column(
                          children: [
                            for (var i = 0; i < _reminders.length; i++)
                              _ReminderRow(
                                reminder: _reminders[i],
                                divider: i < _reminders.length - 1,
                                onTime: () => _pickTime(_reminders[i]),
                                onToggle: (value) => _patch(_reminders[i].kind, enabled: value),
                              ),
                          ],
                        ),
                      ),
                      if (_error != null) ...[
                        const SizedBox(height: 12),
                        ErrorBox(message: _error!),
                      ],
                      if (_permissionDenied) ...[
                        const SizedBox(height: 12),
                        const SafetyNotice(
                          child:
                              'Izin notifikasi belum diberikan. Aktifkan notifikasi SeimbangKu di pengaturan HP agar pengingat muncul.',
                        ),
                      ],
                      if (_saved) ...[
                        const SizedBox(height: 10),
                        Text('Tersimpan.', style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                      ],
                      const SizedBox(height: 12),
                      FilledButton(
                        onPressed: _pending ? null : _save,
                        child: Text(_pending ? 'Menyimpan...' : 'Simpan jadwal'),
                      ),
                      const SizedBox(height: 14),
                      Text(
                        'Pengingat berjalan lokal di HP ini tanpa internet. Judulnya sengaja netral. Di HP Samsung, atur baterai SeimbangKu ke "Tanpa batas" agar pengingat tidak tertunda.',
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

class _ReminderRow extends StatelessWidget {
  const _ReminderRow({
    required this.reminder,
    required this.divider,
    required this.onTime,
    required this.onToggle,
  });

  final ReminderSetting reminder;
  final bool divider;
  final VoidCallback onTime;
  final ValueChanged<bool> onToggle;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    return Container(
      constraints: const BoxConstraints(minHeight: 72),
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
                Text(reminder.kind.label, style: texts.titleSmall?.copyWith(fontSize: 14)),
                const SizedBox(height: 2),
                Text(reminder.kind.repeat, style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
              ],
            ),
          ),
          Semantics(
            button: true,
            label: 'Jam ${reminder.kind.label}',
            child: Material(
              color: colors.card,
              borderRadius: BorderRadius.circular(14),
              child: InkWell(
                onTap: onTime,
                borderRadius: BorderRadius.circular(14),
                child: Container(
                  width: 78,
                  height: 44,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    border: Border.all(color: colors.border, width: 2),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Text(reminder.time, style: texts.bodyMedium?.copyWith(fontWeight: FontWeight.w700)),
                ),
              ),
            ),
          ),
          const SizedBox(width: 6),
          Semantics(
            label: 'Aktifkan ${reminder.kind.label}',
            child: Switch(value: reminder.enabled, onChanged: onToggle),
          ),
        ],
      ),
    );
  }
}
