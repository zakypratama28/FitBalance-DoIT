import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';
import 'pengingat_screen.dart';
import 'profil_screen.dart';
import 'tambah_screen.dart';

class BerandaScreen extends StatefulWidget {
  const BerandaScreen({super.key, required this.onReload, required this.onGoToTab});

  final VoidCallback onReload;
  final void Function(int tab) onGoToTab;

  @override
  State<BerandaScreen> createState() => _BerandaScreenState();
}

class _BerandaScreenState extends State<BerandaScreen> {
  bool _started = false;
  bool _loading = true;
  String? _error;

  Profile? _profile;
  bool _consent = false;
  DailyTarget? _target;
  List<DiaryMeal> _meals = const [];
  String _date = '';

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
      final context = await db.getProfileContext(userId);
      final profile = context.profile;
      if (profile == null) {
        if (mounted) setState(() => _loading = false);
        return;
      }
      final date = todayInTimeZone(profile.timezone);
      final meals = context.consent ? await db.getDiary(userId, date) : const <DiaryMeal>[];
      DailyTarget? target;
      if (context.consent && context.plan != null) {
        target = await db.getOrCreateDailyTarget(userId, date);
      }
      if (!mounted) return;
      setState(() {
        _profile = profile;
        _consent = context.consent;
        _meals = meals;
        _target = target;
        _date = date;
        _loading = false;
        _error = null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Beranda belum bisa dimuat. Coba lagi, ya.';
      });
    }
  }

  Future<void> _openMeal(MealType meal) async {
    final added = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => TambahScreen(meal: meal, date: _date)),
    );
    if (added == true && mounted) widget.onReload();
  }

  Future<void> _openProfil() async {
    await Navigator.of(context).push<bool>(MaterialPageRoute(builder: (_) => const ProfilScreen()));
    if (mounted) widget.onReload();
  }

  Future<void> _openPengingat() async {
    await Navigator.of(context).push<void>(MaterialPageRoute(builder: (_) => const PengingatScreen()));
    if (mounted) widget.onReload();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    if (_loading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final profile = _profile;
    if (profile == null) {
      return const Scaffold(body: SizedBox.shrink());
    }

    final scope = AppScope.of(context);
    final accountName = scope.controller.account?.name ?? '';
    final firstName = accountName.trim().split(RegExp(r'\s+')).first;
    final initial = accountName.trim().isEmpty ? '?' : accountName.trim()[0].toUpperCase();
    final totals = sumMeals(_meals);
    final remaining = _target == null ? null : _target!.kcal - totals.kcal;
    final empty = _meals.every((meal) => meal.items.isEmpty);

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 430),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 24, 20, 28),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            empty ? 'Hari pertamamu' : formatDateId(DateTime.now()),
                            style: texts.labelMedium?.copyWith(color: colors.mutedForeground, fontWeight: FontWeight.w500),
                          ),
                          const SizedBox(height: 2),
                          Text(empty ? 'Selamat datang, $firstName' : 'Halo, $firstName',
                              style: texts.headlineSmall?.copyWith(fontSize: 22)),
                        ],
                      ),
                    ),
                    Semantics(
                      button: true,
                      label: 'Buka profil',
                      child: Material(
                        color: colors.accent,
                        borderRadius: BorderRadius.circular(16),
                        child: InkWell(
                          onTap: _openProfil,
                          borderRadius: BorderRadius.circular(16),
                          child: SizedBox(
                            width: 46,
                            height: 46,
                            child: Center(
                              child: Text(initial,
                                  style: texts.titleMedium?.copyWith(
                                    color: colors.onAccent,
                                    fontWeight: FontWeight.w800,
                                    fontSize: 17,
                                  )),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                if (_target != null && remaining != null)
                  CalorieBowlCard(
                    targetKcal: _target!.kcal,
                    consumedKcal: totals.kcal,
                    remainingKcal: remaining,
                    empty: empty,
                  )
                else
                  SafetyNotice(
                    child: _consent
                        ? 'Angka target sedang disembunyikan. Fokus ke pola makan dulu, ya.'
                        : 'Izin data kesehatan dicabut. Nyalakan lagi di Profil untuk mencatat makanan dan melihat angka.',
                  ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  ErrorBox(message: _error!),
                ],
                if (_target != null) ...[
                  const SizedBox(height: 14),
                  Row(
                    children: [
                      Expanded(
                        child: MacroTile(
                          label: 'Protein',
                          usedG: totals.proteinG,
                          targetG: _target!.proteinG,
                          color: colors.primary,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: MacroTile(
                          label: 'Karbo',
                          usedG: totals.carbG,
                          targetG: _target!.carbG,
                          color: const Color(0xFF6E9F2B),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: MacroTile(
                          label: 'Lemak',
                          usedG: totals.fatG,
                          targetG: _target!.fatG,
                          color: colors.warning,
                        ),
                      ),
                    ],
                  ),
                ],
                if (_target != null && remaining != null && remaining >= 100) ...[
                  const SizedBox(height: 14),
                  Material(
                    color: colors.accent,
                    borderRadius: BorderRadius.circular(18),
                    child: InkWell(
                      onTap: () => widget.onGoToTab(1),
                      borderRadius: BorderRadius.circular(18),
                      child: Container(
                        constraints: const BoxConstraints(minHeight: 52),
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                'Sisa ${formatKcal(remaining)} kkal, mau makan apa?',
                                style: texts.bodyMedium?.copyWith(color: colors.onAccent, fontWeight: FontWeight.w700),
                              ),
                            ),
                            Icon(Icons.arrow_forward_rounded, color: colors.onAccent, size: 20),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 14),
                AppCard(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    children: [
                      for (var i = 0; i < _meals.length; i++)
                        _MealRow(
                          meal: _meals[i],
                          showNumbers: _target != null,
                          canAdd: _consent,
                          divider: i < _meals.length - 1,
                          onAdd: () => _openMeal(_meals[i].mealType),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
                Material(
                  color: colors.card,
                  borderRadius: BorderRadius.circular(18),
                  child: InkWell(
                    onTap: () => widget.onGoToTab(2),
                    borderRadius: BorderRadius.circular(18),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Mau gerak santai?', style: texts.titleSmall),
                                const SizedBox(height: 2),
                                Text('Lihat pilihan, tanpa menebus makanan.',
                                    style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                              ],
                            ),
                          ),
                          Icon(Icons.arrow_forward_rounded, color: colors.foreground, size: 20),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                AppCard(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    children: [
                      _LinkRow(label: 'Pengingat', onTap: _openPengingat, divider: true),
                      _LinkRow(label: 'Profil dan privasi', onTap: _openProfil, divider: true),
                      _LinkRow(
                        label: 'Izin data kesehatan',
                        trailing: _consent ? 'Disetujui' : 'Dicabut',
                        onTap: _openProfil,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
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
}

class _MealRow extends StatelessWidget {
  const _MealRow({
    required this.meal,
    required this.showNumbers,
    required this.canAdd,
    required this.divider,
    required this.onAdd,
  });

  final DiaryMeal meal;
  final bool showNumbers;
  final bool canAdd;
  final bool divider;
  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    final summary = meal.items.isEmpty ? 'Belum dicatat' : meal.items.map((item) => item.nameSnapshot).join(', ');

    return Container(
      constraints: const BoxConstraints(minHeight: 56),
      decoration: BoxDecoration(
        border: divider ? Border(bottom: BorderSide(color: colors.border)) : null,
      ),
      child: Row(
        children: [
          Expanded(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(meal.mealType.label, style: texts.titleSmall?.copyWith(fontSize: 14)),
                  const SizedBox(height: 2),
                  Text(summary,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                ],
              ),
            ),
          ),
          if (showNumbers) ...[
            const SizedBox(width: 8),
            Text(formatKcal(meal.totals.kcal), style: texts.bodyMedium?.copyWith(fontWeight: FontWeight.w700)),
          ],
          if (canAdd) ...[
            const SizedBox(width: 10),
            Semantics(
              button: true,
              label: 'Tambah ${meal.mealType.label}',
              child: Material(
                color: colors.muted,
                borderRadius: BorderRadius.circular(14),
                child: InkWell(
                  onTap: onAdd,
                  borderRadius: BorderRadius.circular(14),
                  child: SizedBox(
                    width: 44,
                    height: 44,
                    child: Icon(Icons.add_rounded, color: colors.foreground, size: 24),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _LinkRow extends StatelessWidget {
  const _LinkRow({required this.label, required this.onTap, this.trailing, this.divider = false});

  final String label;
  final String? trailing;
  final VoidCallback onTap;
  final bool divider;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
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
              child: Text(label, style: context.texts.bodyMedium?.copyWith(fontWeight: FontWeight.w600)),
            ),
            if (trailing != null)
              Text(trailing!, style: context.texts.bodySmall?.copyWith(color: colors.mutedForeground, fontSize: 13))
            else
              Icon(Icons.arrow_forward_ios_rounded, size: 16, color: colors.foreground),
          ],
        ),
      ),
    );
  }
}
