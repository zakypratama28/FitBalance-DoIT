import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../core/recommend.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';
import 'porsi_screen.dart';

class SaranScreen extends StatefulWidget {
  const SaranScreen({super.key, required this.onReload, required this.onBack});

  final VoidCallback onReload;
  final VoidCallback onBack;

  @override
  State<SaranScreen> createState() => _SaranScreenState();
}

class _SaranScreenState extends State<SaranScreen> {
  bool _started = false;
  bool _loading = true;
  String? _error;
  bool _hasData = false;
  bool _hasConsent = true;
  MealType _meal = MealType.lunch;
  String _date = '';
  double _remainingKcal = 0;
  RecommendationResult? _result;
  SaranFilter _filter = SaranFilter.all;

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
      final ctx = await db.getProfileContext(userId);
      final profile = ctx.profile;
      if (profile == null) {
        if (mounted) setState(() => _loading = false);
        return;
      }
      final date = todayInTimeZone(profile.timezone);
      final meal = mealForTime(DateTime.now());

      if (!ctx.consent || ctx.plan == null) {
        if (!mounted) return;
        setState(() {
          _hasConsent = ctx.consent;
          _hasData = false;
          _date = date;
          _meal = meal;
          _loading = false;
        });
        return;
      }

      final target = await db.getOrCreateDailyTarget(userId, date);
      if (target == null) {
        if (!mounted) return;
        setState(() {
          _hasData = false;
          _loading = false;
        });
        return;
      }
      final meals = await db.getDiary(userId, date);
      final foods = await db.searchFoods(userId, '', limit: 500);
      final totals = sumMeals(meals);
      final eatenToday = meals
          .expand((meal) => meal.items)
          .map((item) => item.foodId)
          .whereType<int>()
          .toSet();
      final remainingKcal = target.kcal - totals.kcal;
      final result = recommendFoods(
        foods: foods,
        filters: RecommendationFilters(meal: meal),
        remainingKcal: remainingKcal,
        remainingProteinG: target.proteinG - totals.proteinG,
        eatenToday: eatenToday,
      );

      if (!mounted) return;
      setState(() {
        _hasData = true;
        _hasConsent = true;
        _date = date;
        _meal = meal;
        _remainingKcal = remainingKcal;
        _result = result;
        _error = null;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Saran belum bisa dimuat. Coba lagi, ya.';
      });
    }
  }

  Future<void> _openPorsi(int foodId) async {
    final added = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => PorsiScreen(foodId: foodId, meal: _meal, date: _date)),
    );
    if (added == true && mounted) widget.onReload();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 430),
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : ListView(
                    padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
                    children: [
                      Row(
                        children: [
                          Semantics(
                            button: true,
                            label: 'Kembali ke beranda',
                            child: Material(
                              color: colors.card,
                              borderRadius: BorderRadius.circular(16),
                              child: InkWell(
                                onTap: widget.onBack,
                                borderRadius: BorderRadius.circular(16),
                                child: SizedBox(
                                  width: 46,
                                  height: 46,
                                  child: Icon(Icons.arrow_back_rounded, color: colors.foreground, size: 22),
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Text('Untuk ${_meal.label.toLowerCase()}',
                              style: texts.labelMedium?.copyWith(color: colors.mutedForeground, fontWeight: FontWeight.w600)),
                        ],
                      ),
                      const SizedBox(height: 14),
                      if (_error != null) ErrorBox(message: _error!),
                      if (_hasData && _result != null) ..._buildData(context),
                      if (!_hasData && _error == null) ..._buildUnavailable(context),
                    ],
                  ),
          ),
        ),
      ),
    );
  }

  List<Widget> _buildData(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    final result = _result!;
    final items = applySaranFilter(result.recommendations, _filter);
    final top = items.isEmpty ? null : items.first;
    final others = items.length > 1 ? items.sublist(1) : const <Recommendation>[];

    return [
      Text(
        _remainingKcal >= 100 ? 'Masih ${formatKcal(_remainingKcal)} kkal. Enaknya ini.' : result.message,
        style: texts.headlineMedium?.copyWith(fontSize: 28, height: 1.18),
      ),
      const SizedBox(height: 14),
      Row(
        children: [
          for (final entry in const [
            (SaranFilter.all, 'Semua'),
            (SaranFilter.protein, 'Protein'),
            (SaranFilter.light, 'Ringan'),
          ]) ...[
            Pill(
              label: entry.$2,
              selected: _filter == entry.$1,
              onTap: () => setState(() => _filter = entry.$1),
            ),
            if (entry.$1 != SaranFilter.light) const SizedBox(width: 8),
          ],
        ],
      ),
      const SizedBox(height: 14),
      if (top != null)
        HeroCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(color: colors.accent, borderRadius: BorderRadius.circular(10)),
                child: Text('Paling pas',
                    style: texts.labelSmall?.copyWith(color: colors.onAccent, fontWeight: FontWeight.w800, fontSize: 12)),
              ),
              const SizedBox(height: 10),
              Text(top.name, style: texts.headlineSmall?.copyWith(color: Colors.white, fontSize: 22)),
              const SizedBox(height: 6),
              Text(top.reason, style: texts.bodySmall?.copyWith(color: colors.heroMuted, fontSize: 13, height: 1.45)),
              const SizedBox(height: 4),
              Text(top.portionLabel, style: texts.bodySmall?.copyWith(color: colors.heroMuted)),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.baseline,
                      textBaseline: TextBaseline.alphabetic,
                      children: [
                        Text(formatKcal(top.kcal), style: texts.headlineMedium?.copyWith(color: colors.accent, fontSize: 32)),
                        const SizedBox(width: 6),
                        Text('kkal', style: texts.bodySmall?.copyWith(color: colors.heroMuted, fontSize: 13)),
                      ],
                    ),
                  ),
                  Material(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    child: InkWell(
                      onTap: () => _openPorsi(top.foodId),
                      borderRadius: BorderRadius.circular(16),
                      child: Container(
                        height: 48,
                        padding: const EdgeInsets.symmetric(horizontal: 20),
                        alignment: Alignment.center,
                        child: Text('Atur porsi',
                            style: texts.labelLarge?.copyWith(color: const Color(0xFF10241B), fontWeight: FontWeight.w800)),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        )
      else
        SafetyNotice(child: result.message),
      for (final item in others) ...[
        const SizedBox(height: 12),
        AppCard(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(item.name, style: texts.titleSmall),
                    const SizedBox(height: 2),
                    Text(item.reason, style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                    const SizedBox(height: 4),
                    Text(item.portionLabel, style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(formatKcal(item.kcal), style: texts.titleLarge?.copyWith(fontSize: 20)),
                  Text('kkal', style: texts.labelSmall?.copyWith(color: colors.mutedForeground)),
                  const SizedBox(height: 4),
                  InkWell(
                    onTap: () => _openPorsi(item.foodId),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 4),
                      child: Text('Atur',
                          style: texts.bodySmall?.copyWith(
                            fontWeight: FontWeight.w700,
                            decoration: TextDecoration.underline,
                          )),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
      const SizedBox(height: 16),
      Text(
        'Pilihan dihitung dari sisa kalori, protein, serat, dan variasi makanan. Bukan saran medis.',
        style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
      ),
    ];
  }

  List<Widget> _buildUnavailable(BuildContext context) {
    final colors = context.colors;
    return [
      Text('Saran makan', style: context.texts.headlineMedium?.copyWith(fontSize: 28)),
      const SizedBox(height: 14),
      SafetyNotice(
        child: _hasConsent
            ? 'Angka target sedang disembunyikan. Saran berbasis angka belum bisa ditampilkan.'
            : 'Izin data kesehatan dicabut. Nyalakan lagi di Profil untuk melihat saran.',
      ),
      const SizedBox(height: 12),
      Align(
        alignment: Alignment.centerLeft,
        child: TextButton(
          onPressed: widget.onBack,
          child: Text('Kembali ke beranda', style: TextStyle(color: colors.foreground, fontWeight: FontWeight.w700)),
        ),
      ),
    ];
  }
}
