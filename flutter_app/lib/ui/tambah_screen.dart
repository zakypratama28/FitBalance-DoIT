import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';
import 'custom_food_screen.dart';
import 'porsi_screen.dart';

class TambahScreen extends StatefulWidget {
  const TambahScreen({super.key, required this.meal, required this.date});

  final MealType meal;
  final String date;

  @override
  State<TambahScreen> createState() => _TambahScreenState();
}

class _TambahScreenState extends State<TambahScreen> {
  final _searchController = TextEditingController();
  Timer? _debounce;
  List<Food> _foods = const [];
  bool _loading = true;
  String? _error;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_foods.isEmpty && _loading) _search('');
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _searchController.dispose();
    super.dispose();
  }

  void _onQueryChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 200), () => _search(value));
  }

  Future<void> _search(String query) async {
    final scope = AppScope.of(context);
    try {
      final foods = await scope.controller.db.searchFoods(scope.userId, query, limit: 30);
      if (!mounted) return;
      setState(() {
        _foods = foods;
        _loading = false;
        _error = null;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Daftar makanan belum bisa dimuat.';
      });
    }
  }

  Future<void> _openPorsi(Food food) async {
    final added = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => PorsiScreen(foodId: food.id, meal: widget.meal, date: widget.date)),
    );
    if (added == true && mounted) Navigator.of(context).pop(true);
  }

  Future<void> _openCustomFood() async {
    final added = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => CustomFoodScreen(meal: widget.meal, date: widget.date)),
    );
    if (added == true && mounted) Navigator.of(context).pop(true);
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
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
              children: [
                BackHeader(title: 'Catat ${widget.meal.label.toLowerCase()}'),
                const SizedBox(height: 16),
                FieldLabel(
                  label: 'Cari makanan',
                  child: TextField(
                    controller: _searchController,
                    textInputAction: TextInputAction.search,
                    onChanged: _onQueryChanged,
                    decoration: const InputDecoration(
                      hintText: 'Contoh: tempe goreng',
                      prefixIcon: Icon(Icons.search_rounded, size: 22),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Material(
                  color: colors.accent,
                  borderRadius: BorderRadius.circular(14),
                  child: InkWell(
                    onTap: _openCustomFood,
                    borderRadius: BorderRadius.circular(14),
                    child: Container(
                      constraints: const BoxConstraints(minHeight: 48),
                      alignment: Alignment.center,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Text('Buat makanan sendiri',
                          style: texts.labelLarge?.copyWith(color: colors.onAccent, fontWeight: FontWeight.w700)),
                    ),
                  ),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  ErrorBox(message: _error!),
                ],
                const SizedBox(height: 12),
                AppCard(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: _loading
                      ? Padding(
                          padding: const EdgeInsets.symmetric(vertical: 24),
                          child: Text('Memuat makanan...',
                              textAlign: TextAlign.center,
                              style: texts.bodyMedium?.copyWith(color: colors.mutedForeground)),
                        )
                      : _foods.isEmpty
                          ? Padding(
                              padding: const EdgeInsets.symmetric(vertical: 24),
                              child: Column(
                                children: [
                                  Text('Tidak ada makanan yang cocok.',
                                      textAlign: TextAlign.center,
                                      style: texts.bodyMedium?.copyWith(color: colors.mutedForeground)),
                                  const SizedBox(height: 4),
                                  Text('Coba kata lain atau buat sendiri.',
                                      textAlign: TextAlign.center,
                                      style: texts.bodyMedium?.copyWith(color: colors.mutedForeground)),
                                ],
                              ),
                            )
                          : Column(
                              children: [
                                for (var i = 0; i < _foods.length; i++)
                                  _FoodRow(
                                    food: _foods[i],
                                    divider: i < _foods.length - 1,
                                    onAdd: () => _openPorsi(_foods[i]),
                                  ),
                              ],
                            ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _FoodRow extends StatelessWidget {
  const _FoodRow({required this.food, required this.divider, required this.onAdd});

  final Food food;
  final bool divider;
  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    final portion = food.portions.isEmpty ? null : food.portions.first;
    final grams = portion?.grams ?? 100;
    final kcal = food.kcal100g * grams / 100;
    final detail = portion != null
        ? '${portion.label} · ${formatKcal(kcal)} kkal'
        : '100 g · ${formatKcal(kcal)} kkal';

    return Container(
      constraints: const BoxConstraints(minHeight: 66),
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
                  Text(food.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: texts.titleSmall?.copyWith(fontSize: 14)),
                  const SizedBox(height: 2),
                  Text(detail, style: texts.bodySmall?.copyWith(color: colors.mutedForeground)),
                ],
              ),
            ),
          ),
          Semantics(
            button: true,
            label: 'Tambah ${food.name}',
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
      ),
    );
  }
}
