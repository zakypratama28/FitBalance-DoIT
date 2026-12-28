import 'package:material_ui/material_ui.dart';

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
  bool _customBusy = false;
  bool _saved = false;
  bool _permissionDenied = false;
  String? _error;
  List<ReminderSetting> _reminders = const [];
  List<CustomReminder> _customReminders = const [];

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
      final reminders = await scope.controller.db.getReminders(scope.userId);
      final custom = await scope.controller.db.getCustomReminders(scope.userId);
      if (!mounted) return;
      setState(() {
        _reminders = reminders;
        _customReminders = custom;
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

  Future<void> _refreshCustom() async {
    final scope = AppScope.of(context);
    final custom = await scope.controller.db.getCustomReminders(scope.userId);
    if (!mounted) return;
    setState(() => _customReminders = custom);
  }

  Future<void> _openCustomDialog({CustomReminder? existing}) async {
    if (_customBusy) return;
    final draft = await showDialog<_CustomReminderDraft>(
      context: context,
      builder: (_) => _CustomReminderDialog(existing: existing),
    );
    if (draft == null || !mounted) return;

    setState(() {
      _customBusy = true;
      _error = null;
      _permissionDenied = false;
    });
    final scope = AppScope.of(context);
    try {
      var granted = true;
      if (draft.delete && existing != null) {
        await scope.controller.deleteCustomReminder(existing.id);
      } else if (existing == null) {
        granted = await scope.controller.addCustomReminder(label: draft.label, time: draft.time);
      } else {
        granted = await scope.controller.updateCustomReminder(
          id: existing.id,
          label: draft.label,
          time: draft.time,
        );
      }
      if (!mounted) return;
      await _refreshCustom();
      if (!mounted) return;
      setState(() {
        _customBusy = false;
        _permissionDenied = !granted;
      });
      showAppSnack(context, draft.delete ? 'Pengingat dihapus.' : 'Pengingat disimpan.');
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _customBusy = false;
        _error = 'Pengingat belum bisa disimpan. Coba lagi.';
      });
    }
  }

  Future<void> _toggleCustom(CustomReminder reminder, bool enabled) async {
    if (_customBusy) return;
    setState(() {
      _customBusy = true;
      _error = null;
      _permissionDenied = false;
    });
    final scope = AppScope.of(context);
    try {
      final granted = await scope.controller.updateCustomReminder(id: reminder.id, enabled: enabled);
      if (!mounted) return;
      await _refreshCustom();
      if (!mounted) return;
      setState(() {
        _customBusy = false;
        _permissionDenied = !granted;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _customBusy = false;
        _error = 'Pengingat belum bisa diubah. Coba lagi.';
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
                        'Atur jam pengingat sesuai rutinitasmu. Semua pengingat mati sampai kamu aktifkan.',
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
                      const SizedBox(height: 22),
                      Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Pengingat pribadi', style: texts.titleSmall?.copyWith(fontWeight: FontWeight.w800)),
                                const SizedBox(height: 2),
                                Text(
                                  'Nama hanya terlihat di aplikasi. Notifikasi memakai judul netral.',
                                  style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          OutlinedButton.icon(
                            onPressed: _customBusy ? null : () => _openCustomDialog(),
                            icon: const Icon(Icons.add_rounded, size: 18),
                            label: const Text('Tambah'),
                            style: OutlinedButton.styleFrom(
                              minimumSize: const Size(44, 44),
                              padding: const EdgeInsets.symmetric(horizontal: 12),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      AppCard(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        child: _customReminders.isEmpty
                            ? Padding(
                                padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 4),
                                child: Text(
                                  'Belum ada pengingat pribadi. Tambahkan pengingat seperti minum air atau istirahat sejenak.',
                                  style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
                                ),
                              )
                            : Column(
                                children: [
                                  for (var i = 0; i < _customReminders.length; i++)
                                    _CustomReminderRow(
                                      reminder: _customReminders[i],
                                      divider: i < _customReminders.length - 1,
                                      busy: _customBusy,
                                      onEdit: () => _openCustomDialog(existing: _customReminders[i]),
                                      onToggle: (value) => _toggleCustom(_customReminders[i], value),
                                    ),
                                ],
                              ),
                      ),
                      const SizedBox(height: 14),
                      const SafetyNotice(
                        tone: 'info',
                        child:
                            'Pengingat tetap jalan walau tanpa internet, dan pesannya netral supaya privasimu aman. Biar makin tepat waktu di HP Samsung, atur baterai SeimbangKu ke "Tanpa batas".',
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

class _CustomReminderRow extends StatelessWidget {
  const _CustomReminderRow({
    required this.reminder,
    required this.divider,
    required this.busy,
    required this.onEdit,
    required this.onToggle,
  });

  final CustomReminder reminder;
  final bool divider;
  final bool busy;
  final VoidCallback onEdit;
  final ValueChanged<bool> onToggle;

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
            child: InkWell(
              onTap: busy ? null : onEdit,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(reminder.label, style: texts.titleSmall?.copyWith(fontSize: 14)),
                    const SizedBox(height: 2),
                    Text('Setiap hari · ${reminder.time}',
                        style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                  ],
                ),
              ),
            ),
          ),
          IconButton(
            onPressed: busy ? null : onEdit,
            tooltip: 'Ubah ${reminder.label}',
            icon: Icon(Icons.edit_rounded, size: 20, color: colors.mutedForeground),
          ),
          Semantics(
            label: 'Aktifkan ${reminder.label}',
            child: Switch(value: reminder.enabled, onChanged: busy ? null : onToggle),
          ),
        ],
      ),
    );
  }
}

class _CustomReminderDraft {
  const _CustomReminderDraft({required this.label, required this.time, this.delete = false});

  final String label;
  final String time;
  final bool delete;
}

class _CustomReminderDialog extends StatefulWidget {
  const _CustomReminderDialog({this.existing});

  final CustomReminder? existing;

  @override
  State<_CustomReminderDialog> createState() => _CustomReminderDialogState();
}

class _CustomReminderDialogState extends State<_CustomReminderDialog> {
  late final TextEditingController _labelController;
  late String _time;
  String? _error;

  @override
  void initState() {
    super.initState();
    _labelController = TextEditingController(text: widget.existing?.label ?? '');
    _time = widget.existing?.time ?? '09:00';
  }

  @override
  void dispose() {
    _labelController.dispose();
    super.dispose();
  }

  Future<void> _pickTime() async {
    final parts = _time.split(':');
    final picked = await showTimePicker(
      context: context,
      initialTime: TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1])),
      helpText: 'Jam pengingat',
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(alwaysUse24HourFormat: true),
        child: child!,
      ),
    );
    if (picked == null || !mounted) return;
    setState(() {
      _time = '${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}';
    });
  }

  void _submit() {
    final error = validateReminderLabel(_labelController.text);
    if (error != null) {
      setState(() => _error = error);
      return;
    }
    Navigator.of(context).pop(
      _CustomReminderDraft(label: _labelController.text.trim(), time: _time),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    final editing = widget.existing != null;

    return AlertDialog(
      backgroundColor: colors.card,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      title: Text(editing ? 'Ubah pengingat' : 'Tambah pengingat', style: texts.titleLarge?.copyWith(fontSize: 19)),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          FieldLabel(
            label: 'Nama pengingat',
            child: TextField(
              controller: _labelController,
              autofocus: true,
              maxLength: 40,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(hintText: 'Contoh: Minum air', counterText: ''),
              onSubmitted: (_) => _submit(),
            ),
          ),
          const SizedBox(height: 12),
          Text('Jam', style: texts.bodySmall?.copyWith(fontWeight: FontWeight.w700, color: colors.mutedForeground)),
          const SizedBox(height: 6),
          OutlinedButton.icon(
            onPressed: _pickTime,
            icon: const Icon(Icons.schedule_rounded, size: 20),
            label: Text(_time),
          ),
          const SizedBox(height: 8),
          Text(
            'Notifikasi akan memakai judul netral. Nama ini hanya terlihat di aplikasi.',
            style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
          ),
          if (_error != null) ...[
            const SizedBox(height: 10),
            ErrorBox(message: _error!),
          ],
        ],
      ),
      actions: [
        if (editing)
          TextButton(
            onPressed: () => Navigator.of(context).pop(
              _CustomReminderDraft(label: '', time: _time, delete: true),
            ),
            child: const Text('Hapus'),
          ),
        TextButton(onPressed: () => Navigator.of(context).pop(), child: const Text('Batal')),
        TextButton(onPressed: _submit, child: const Text('Simpan')),
      ],
    );
  }
}
