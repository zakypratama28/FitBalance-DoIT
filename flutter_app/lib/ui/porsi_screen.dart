import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';

class PorsiScreen extends StatefulWidget {
  const PorsiScreen({super.key, required this.foodId, required this.meal, required this.date});

  final int foodId;
  final MealType meal;
  final String date;

  @override
  State<PorsiScreen> createState() => _PorsiScreenState();
}

class _PorsiScreenState extends State<PorsiScreen> {
  final _gramsController = TextEditingController(text: '100');
  Food? _food;
  double? _remaining;
  bool _loading = true;
  bool _saving = false;
  int _selected = 0;
  double _quantity = 1;
  String? _error;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_food == null && _loading) _load();
  }

  @override
  void dispose() {
    _gramsController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final scope = AppScope.of(context);
    final db = scope.controller.db;
    try {
      final food = await db.getFoodWithPortions(scope.userId, widget.foodId);
      if (food == null) {
        if (!mounted) return;
        setState(() {
          _loading = false;
          _error = 'Makanan ini tidak bisa dicatat.';
        });
        return;
      }
      final target = await db.getOrCreateDailyTarget(scope.userId, widget.date);
      final meals = await db.getDiary(scope.userId, widget.date);
      final remaining = target == null ? null : target.kcal - sumMeals(meals).kcal;
      if (!mounted) return;
      setState(() {
        _food = food;
        _remaining = remaining;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Data makanan belum bisa dimuat.';
      });
    }
  }

  double get _grams {
    final food = _food;
    if (food == null) return 0;
    if (food.portions.isNotEmpty) {
      return food.portions[_selected.clamp(0, food.portions.length - 1)].grams * _quantity;
    }
    return double.tryParse(_gramsController.text.trim().replaceAll(',', '.')) ?? 0;
  }

  Future<void> _save() async {
    final food = _food;
    if (food == null || _saving) return;
    final grams = _grams;
    if (!grams.isFinite || grams < 0.1 || grams > 5000) {
      setState(() => _error = grams > 5000 ? 'Jumlah porsi maksimal 5000 g.' : 'Jumlah porsi belum valid.');
      return;
    }

    setState(() {
      _saving = true;
      _error = null;
    });
    final scope = AppScope.of(context);
    try {
      final item = await scope.controller.db.addDiaryItem(
        userId: scope.userId,
        date: widget.date,
        mealType: widget.meal,
        foodId: food.id,
        grams: grams,
      );
      if (!mounted) return;
      if (item == null) {
        setState(() {
          _saving = false;
          _error = 'Makanan ini tidak bisa dicatat.';
        });
        return;
      }
      Navigator.of(context).pop(true);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _saving = false;
        _error = 'Belum bisa menyimpan. Coba lagi, ya.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final food = _food;

    return Scaffold(
      backgroundColor: const Color(0xFF4A5A52),
      body: SafeArea(
        top: false,
        child: Align(
          alignment: Alignment.bottomCenter,
          child: ConstrainedBox(
            constraints: BoxConstraints(
              maxWidth: 430,
              maxHeight: MediaQuery.sizeOf(context).height * 0.94,
            ),
            child: Container(
              decoration: BoxDecoration(
                color: colors.background,
                borderRadius: const BorderRadius.vertical(top: Radius.circular(32)),
              ),
              child: _loading || food == null
                  ? Center(
                      child: _error != null
                          ? Padding(
                              padding: const EdgeInsets.all(24),
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  ErrorBox(message: _error!),
                                  const SizedBox(height: 12),
                                  OutlinedButton(
                                    onPressed: () => Navigator.of(context).maybePop(),
                                    child: const Text('Kembali'),
                                  ),
                                ],
                              ),
                            )
                          : const CircularProgressIndicator(),
                    )
                  : SingleChildScrollView(
                      padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
                      child: _buildSheet(context, food),
                    ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSheet(BuildContext context, Food food) {
    final colors = context.colors;
    final texts = context.texts;
    final hasPortions = food.portions.isNotEmpty;
    final portion = hasPortions ? food.portions[_selected.clamp(0, food.portions.length - 1)] : null;
    final grams = _grams;
    final snapshot = snapshotNutrition(food, grams.isFinite && grams > 0 ? grams : 0);
    final left = _remaining == null ? null : _remaining! - snapshot.kcal;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child: Container(
            width: 44,
            height: 6,
            decoration: BoxDecoration(color: colors.border, borderRadius: BorderRadius.circular(99)),
          ),
        ),
        const SizedBox(height: 14),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(food.name, style: texts.headlineSmall?.copyWith(fontSize: 24)),
                  const SizedBox(height: 2),
                  Text(
                    portion != null
                        ? '${portion.label} sekitar ${formatGrams(portion.grams)} g'
                        : 'Atur jumlah dalam gram',
                    style: texts.bodySmall?.copyWith(color: colors.mutedForeground, fontSize: 13),
                  ),
                ],
              ),
            ),
            Semantics(
              button: true,
              label: 'Tutup',
              child: Material(
                color: colors.card,
                borderRadius: BorderRadius.circular(14),
                child: InkWell(
                  onTap: () => Navigator.of(context).maybePop(),
                  borderRadius: BorderRadius.circular(14),
                  child: SizedBox(
                    width: 44,
                    height: 44,
                    child: Icon(Icons.close_rounded, color: colors.foreground, size: 22),
                  ),
                ),
              ),
            ),
          ],
        ),
        if (food.portions.length > 1) ...[
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (var i = 0; i < food.portions.length; i++)
                Pill(
                  label: food.portions[i].label,
                  selected: _selected == i,
                  color: _selected == i ? colors.primary : colors.card,
                  textColor: _selected == i ? colors.onPrimary : colors.foreground,
                  onTap: () => setState(() {
                    _selected = i;
                    _quantity = 1;
                  }),
                ),
            ],
          ),
        ],
        const SizedBox(height: 14),
        if (portion != null)
          AppCard(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Semantics(
                  button: true,
                  label: 'Kurangi porsi',
                  child: Material(
                    color: colors.muted,
                    borderRadius: BorderRadius.circular(18),
                    child: InkWell(
                      onTap: () => setState(() => _quantity = math.max(0.5, _quantity - 0.5)),
                      borderRadius: BorderRadius.circular(18),
                      child: SizedBox(
                        width: 56,
                        height: 56,
                        child: Icon(Icons.remove_rounded, color: colors.foreground, size: 26),
                      ),
                    ),
                  ),
                ),
                Expanded(
                  child: Column(
                    children: [
                      Text(formatGrams(_quantity), style: texts.headlineMedium?.copyWith(fontSize: 40, height: 1)),
                      const SizedBox(height: 2),
                      Text(portion.label,
                          textAlign: TextAlign.center,
                          style: texts.bodySmall?.copyWith(color: colors.mutedForeground, fontSize: 13)),
                    ],
                  ),
                ),
                Semantics(
                  button: true,
                  label: 'Tambah porsi',
                  child: Material(
                    color: colors.primary,
                    borderRadius: BorderRadius.circular(18),
                    child: InkWell(
                      onTap: () => setState(() => _quantity = math.min(5, _quantity + 0.5)),
                      borderRadius: BorderRadius.circular(18),
                      child: SizedBox(
                        width: 56,
                        height: 56,
                        child: Icon(Icons.add_rounded, color: colors.onPrimary, size: 28),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          )
        else
          FieldLabel(
            label: 'Jumlah (gram)',
            child: TextField(
              controller: _gramsController,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(hintText: '100'),
            ),
          ),
        const SizedBox(height: 14),
        HeroCard(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.baseline,
                textBaseline: TextBaseline.alphabetic,
                children: [
                  Text(formatKcal(snapshot.kcal), style: texts.headlineMedium?.copyWith(fontSize: 44, color: colors.accent)),
                  const SizedBox(width: 8),
                  Text('kkal', style: texts.bodySmall?.copyWith(fontSize: 14, color: colors.heroMuted)),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  _MacroValue(value: '${formatGrams(snapshot.proteinG)} g', label: 'Protein'),
                  _MacroValue(value: '${formatGrams(snapshot.carbG)} g', label: 'Karbo'),
                  _MacroValue(value: '${formatGrams(snapshot.fatG)} g', label: 'Lemak'),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(color: colors.accent, borderRadius: BorderRadius.circular(16)),
          child: Text(
            left == null
                ? 'Angka sisa kalori sedang disembunyikan.'
                : left >= 0
                    ? 'Setelah ini masih sisa ${formatKcal(left)} kkal'
                    : 'Lewat ${formatKcal(-left)} kkal dari target, tidak apa-apa',
            style: texts.bodySmall?.copyWith(color: colors.onAccent, fontWeight: FontWeight.w700, fontSize: 13),
          ),
        ),
        const SizedBox(height: 10),
        Text(
          food.source == 'user'
              ? 'Sumber: data kamu sendiri, belum diverifikasi.'
              : 'Sumber: ${food.source} · ${food.sourceRef}',
          style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
        ),
        if (_error != null) ...[
          const SizedBox(height: 12),
          ErrorBox(message: _error!),
        ],
        const SizedBox(height: 14),
        FilledButton(
          onPressed: _saving ? null : _save,
          child: Text(_saving ? 'Menyimpan...' : 'Tambah ke ${widget.meal.label.toLowerCase()}'),
        ),
      ],
    );
  }
}

class _MacroValue extends StatelessWidget {
  const _MacroValue({required this.value, required this.label});

  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(value, style: context.texts.titleMedium?.copyWith(color: Colors.white, fontSize: 18)),
          Text(label, style: context.texts.bodySmall?.copyWith(color: colors.heroMuted)),
        ],
      ),
    );
  }
}
