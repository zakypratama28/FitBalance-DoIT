import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';
import 'pengingat_screen.dart';
import 'profile_form.dart';

class ProfilScreen extends StatefulWidget {
  const ProfilScreen({super.key});

  @override
  State<ProfilScreen> createState() => _ProfilScreenState();
}

class _ProfilScreenState extends State<ProfilScreen> {
  bool _started = false;
  bool _loading = true;
  String? _error;
  Profile? _profile;
  bool _consent = false;
  bool _busy = false;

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
      final ctx = await scope.controller.db.getProfileContext(scope.userId);
      if (!mounted) return;
      setState(() {
        _profile = ctx.profile;
        _consent = ctx.consent;
        _loading = false;
        _error = null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Profil belum bisa dimuat. Coba lagi, ya.';
      });
    }
  }

  Future<bool> _confirm(String title, String message, String confirmLabel) async {
    final colors = context.colors;
    final texts = context.texts;
    final result = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        backgroundColor: colors.card,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        title: Text(title, style: texts.titleLarge?.copyWith(fontSize: 19)),
        content: Text(message, style: texts.bodyMedium),
        actions: [
          TextButton(onPressed: () => Navigator.of(dialogContext).pop(false), child: const Text('Batal')),
          TextButton(onPressed: () => Navigator.of(dialogContext).pop(true), child: Text(confirmLabel)),
        ],
      ),
    );
    return result ?? false;
  }

  Future<void> _toggleConsent() async {
    if (_busy) return;
    final scope = AppScope.of(context);
    if (_consent) {
      final ok = await _confirm(
        'Cabut izin data kesehatan?',
        'Angka target, saran, dan pencatatan makanan akan disembunyikan sampai kamu menyetujui lagi.',
        'Cabut',
      );
      if (!ok || !mounted) return;
      setState(() => _busy = true);
      await scope.controller.db.revokeConsent(scope.userId);
    } else {
      setState(() => _busy = true);
      await scope.controller.db.grantConsent(scope.userId);
    }
    if (!mounted) return;
    setState(() => _busy = false);
    await _load();
  }

  Future<void> _editProfile() async {
    final profile = _profile;
    if (profile == null) return;
    final changed = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => _EditProfileScreen(initial: profile)),
    );
    if (changed == true && mounted) await _load();
  }

  Future<void> _openPengingat() async {
    await Navigator.of(context).push<void>(MaterialPageRoute(builder: (_) => const PengingatScreen()));
  }

  Future<void> _logout() async {
    if (_busy) return;
    final ok = await _confirm('Keluar dari akun?', 'Catatanmu tetap tersimpan di HP ini dan bisa dibuka lagi dengan kata sandimu.', 'Keluar');
    if (!ok || !mounted) return;
    setState(() => _busy = true);
    await AppScope.of(context).controller.logout();
  }

  Future<void> _deleteAccount() async {
    if (_busy) return;
    final colors = context.colors;
    final texts = context.texts;
    final passwordController = TextEditingController();
    final password = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        backgroundColor: colors.card,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        title: Text('Hapus akun dan semua data?', style: texts.titleLarge?.copyWith(fontSize: 19)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Akun di server dan semua catatan di HP ini akan dihapus dan tidak bisa dikembalikan. Tidak ada cadangan atau ekspor. Masukkan kata sandimu untuk melanjutkan.',
              style: texts.bodyMedium,
            ),
            const SizedBox(height: 14),
            TextField(
              controller: passwordController,
              obscureText: true,
              autofocus: true,
              decoration: const InputDecoration(hintText: 'Kata sandi'),
              onSubmitted: (value) => Navigator.of(dialogContext).pop(value),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(dialogContext).pop(), child: const Text('Batal')),
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(passwordController.text),
            child: const Text('Hapus'),
          ),
        ],
      ),
    );
    passwordController.dispose();
    if (password == null || !mounted) return;

    setState(() => _busy = true);
    final error = await AppScope.of(context).controller.deleteAccount(password);
    if (!mounted) return;
    setState(() => _busy = false);
    if (error != null) showAppSnack(context, error);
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
                      const BackHeader(title: 'Profil'),
                      const SizedBox(height: 16),
                      if (_error != null) ErrorBox(message: _error!),
                      if (_profile != null) ...[
                        HeroCard(
                          padding: const EdgeInsets.all(18),
                          child: Row(
                            children: [
                              Container(
                                width: 60,
                                height: 60,
                                decoration: BoxDecoration(color: colors.accent, borderRadius: BorderRadius.circular(20)),
                                alignment: Alignment.center,
                                child: Text(
                                  _initial(context),
                                  style: texts.headlineSmall?.copyWith(color: colors.onAccent, fontSize: 24),
                                ),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(AppScope.of(context).controller.account?.name ?? '',
                                        style: texts.titleMedium?.copyWith(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800)),
                                    const SizedBox(height: 4),
                                    Text(_summaryLine(), style: texts.bodySmall?.copyWith(color: colors.heroMuted, fontSize: 13)),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 14),
                        AppCard(
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                          child: Column(
                            children: [
                              _MenuRow(label: 'Ubah data tubuh', onTap: _editProfile, divider: true),
                              _MenuRow(label: 'Pengingat', onTap: _openPengingat, divider: true),
                              _MenuRow(
                                label: 'Izin data kesehatan',
                                subtitle: _consent ? 'Ketuk untuk mencabut' : 'Ketuk untuk menyetujui',
                                trailing: _busy ? '...' : (_consent ? 'Disetujui' : 'Dicabut'),
                                onTap: _toggleConsent,
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                        AppCard(
                          padding: const EdgeInsets.symmetric(horizontal: 16),
                          child: _MenuRow(label: 'Keluar', onTap: _logout),
                        ),
                        const SizedBox(height: 12),
                        AppCard(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          child: TextButton(
                            onPressed: _busy ? null : _deleteAccount,
                            child: Text('Hapus akun dan semua data',
                                style: texts.labelLarge?.copyWith(color: colors.foreground, fontWeight: FontWeight.w800)),
                          ),
                        ),
                        const SizedBox(height: 12),
                        OutlinedButton(
                          onPressed: () => Navigator.of(context).maybePop(true),
                          child: const Text('Kembali ke beranda'),
                        ),
                      ],
                      const SizedBox(height: 16),
                      Text(
                        'Aplikasi ini alat bantu edukasi, bukan pengganti dokter atau ahli gizi.',
                        style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
                      ),
                    ],
                  ),
          ),
        ),
      ),
    );
  }

  String _initial(BuildContext context) {
    final name = AppScope.of(context).controller.account?.name.trim() ?? '';
    return name.isEmpty ? '?' : name[0].toUpperCase();
  }

  String _summaryLine() {
    final profile = _profile!;
    final age = calculateAge(profile.birthDate);
    return '$age th · ${profile.heightCm.round()} cm · ${formatGrams(profile.weightKg)} kg';
  }
}

class _MenuRow extends StatelessWidget {
  const _MenuRow({required this.label, required this.onTap, this.subtitle, this.trailing, this.divider = false});

  final String label;
  final String? subtitle;
  final String? trailing;
  final VoidCallback onTap;
  final bool divider;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    return InkWell(
      onTap: onTap,
      child: Container(
        constraints: const BoxConstraints(minHeight: 58),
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
                  Text(label, style: texts.bodyMedium?.copyWith(fontWeight: FontWeight.w600)),
                  if (subtitle != null)
                    Text(subtitle!, style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                ],
              ),
            ),
            if (trailing != null)
              Text(trailing!, style: texts.bodySmall?.copyWith(color: colors.mutedForeground, fontSize: 13))
            else
              Icon(Icons.arrow_forward_ios_rounded, size: 16, color: colors.foreground),
          ],
        ),
      ),
    );
  }
}

class _EditProfileScreen extends StatefulWidget {
  const _EditProfileScreen({required this.initial});

  final Profile initial;

  @override
  State<_EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<_EditProfileScreen> {
  Future<String?> _save(ProfileDraft draft) async {
    if (calculateAge(draft.birthDate) < 18) {
      return 'SeimbangKu untuk usia 18 tahun ke atas.';
    }
    final scope = AppScope.of(context);
    final initial = widget.initial;
    try {
      await scope.controller.db.saveProfile(
        Profile(
          userId: initial.userId,
          birthDate: draft.birthDate,
          timezone: initial.timezone,
          sex: draft.sex,
          heightCm: draft.heightCm,
          weightKg: draft.weightKg,
          activityLevel: draft.activityLevel,
          goal: initial.goal,
          targetWeightKg: draft.targetWeightKg,
          updatedAt: DateTime.now().toUtc().toIso8601String(),
        ),
      );
    } catch (_) {
      return 'Perubahan belum bisa disimpan. Coba lagi, ya.';
    }
    if (mounted) Navigator.of(context).pop(true);
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 430),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
              children: [
                const BackHeader(title: 'Ubah data tubuh'),
                const SizedBox(height: 16),
                ProfileForm(
                  goal: widget.initial.goal,
                  initial: widget.initial,
                  submitLabel: 'Simpan perubahan',
                  onSubmit: _save,
                ),
                const SizedBox(height: 6),
                TextButton(onPressed: () => Navigator.of(context).maybePop(), child: const Text('Kembali')),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
