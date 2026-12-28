import 'package:material_ui/material_ui.dart';

import '../core/models.dart';
import '../core/validation.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';
import 'porsi_screen.dart';

class CustomFoodScreen extends StatefulWidget {
  const CustomFoodScreen({super.key, required this.meal, required this.date});

  final MealType meal;
  final String date;

  @override
  State<CustomFoodScreen> createState() => _CustomFoodScreenState();
}

class _CustomFoodScreenState extends State<CustomFoodScreen> {
  final _name = TextEditingController();
  final _kcal = TextEditingController();
  final _protein = TextEditingController();
  final _fat = TextEditingController();
  final _carb = TextEditingController();
  final _fiber = TextEditingController();
  final _sugar = TextEditingController();
  final _sodium = TextEditingController();
  final _portionLabel = TextEditingController();
  final _portionGrams = TextEditingController();
  bool _pending = false;
  String? _error;

  @override
  void dispose() {
    for (final controller in [_name, _kcal, _protein, _fat, _carb, _fiber, _sugar, _sodium, _portionLabel, _portionGrams]) {
      controller.dispose();
    }
    super.dispose();
  }

  double? _number(String text) => double.tryParse(text.trim().replaceAll(',', '.'));

  Future<void> _submit() async {
    if (_pending) return;
    setState(() {
      _pending = true;
      _error = null;
    });

    final optionalTexts = [_fiber.text, _sugar.text, _sodium.text];
    final optionalInvalid = optionalTexts.any((text) => text.trim().isNotEmpty && _number(text) == null);
    String? error;
    if (optionalInvalid) error = 'Angka gizi harus berupa angka.';

    final portionLabel = _portionLabel.text.trim();
    final portionGramsText = _portionGrams.text.trim();
    final portionGrams = portionGramsText.isEmpty ? null : _number(portionGramsText);

    error ??= validateCustomFood(
      name: _name.text,
      kcal100g: _number(_kcal.text),
      protein100g: _number(_protein.text),
      fat100g: _number(_fat.text),
      carb100g: _number(_carb.text),
      fiber100g: _fiber.text.trim().isEmpty ? null : _number(_fiber.text),
      sugar100g: _sugar.text.trim().isEmpty ? null : _number(_sugar.text),
      sodiumMg100g: _sodium.text.trim().isEmpty ? null : _number(_sodium.text),
      portionLabel: portionLabel.isEmpty ? null : portionLabel,
      portionGrams: portionGramsText.isEmpty ? null : portionGrams,
    );

    if (error != null) {
      if (!mounted) return;
      setState(() {
        _pending = false;
        _error = error;
      });
      return;
    }

    final scope = AppScope.of(context);
    try {
      final food = await scope.controller.db.createCustomFood(
        scope.userId,
        CustomFoodInput(
          name: _name.text.trim(),
          kcal100g: _number(_kcal.text)!,
          protein100g: _number(_protein.text)!,
          fat100g: _number(_fat.text)!,
          carb100g: _number(_carb.text)!,
          fiber100g: _fiber.text.trim().isEmpty ? null : _number(_fiber.text),
          sugar100g: _sugar.text.trim().isEmpty ? null : _number(_sugar.text),
          sodiumMg100g: _sodium.text.trim().isEmpty ? null : _number(_sodium.text),
          portions: portionLabel.isNotEmpty && portionGrams != null
              ? [FoodPortion(label: portionLabel, grams: portionGrams)]
              : const [],
        ),
      );
      if (!mounted) return;
      setState(() => _pending = false);
      final added = await Navigator.of(context).push<bool>(
        MaterialPageRoute(builder: (_) => PorsiScreen(foodId: food.id, meal: widget.meal, date: widget.date)),
      );
      if (added == true && mounted) Navigator.of(context).pop(true);
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _pending = false;
        _error = 'Data makanan belum bisa disimpan. Cek lagi, ya.';
      });
    }
  }

  Widget _numberField(TextEditingController controller, String hint, {bool decimal = true}) {
    return TextField(
      controller: controller,
      keyboardType: TextInputType.numberWithOptions(decimal: decimal),
      decoration: InputDecoration(hintText: hint),
    );
  }

  @override
  Widget build(BuildContext context) {
    final texts = context.texts;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 430),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
              children: [
                const BackHeader(title: 'Buat makanan sendiri'),
                const SizedBox(height: 16),
                const SafetyNotice(
                  child:
                      'Angka ini kamu isi sendiri dan belum diverifikasi. Pakai label kemasan atau sumber yang jelas.',
                ),
                const SizedBox(height: 16),
                FieldLabel(
                  label: 'Nama makanan',
                  child: TextField(controller: _name, maxLength: 120, decoration: const InputDecoration(counterText: '')),
                ),
                const SizedBox(height: 12),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: FieldLabel(label: 'Kalori / 100 g', child: _numberField(_kcal, '0'))),
                    const SizedBox(width: 10),
                    Expanded(child: FieldLabel(label: 'Protein (g)', child: _numberField(_protein, '0'))),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: FieldLabel(label: 'Lemak (g)', child: _numberField(_fat, '0'))),
                    const SizedBox(width: 10),
                    Expanded(child: FieldLabel(label: 'Karbo (g)', child: _numberField(_carb, '0'))),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: FieldLabel(label: 'Serat (g)', child: _numberField(_fiber, 'Opsional'))),
                    const SizedBox(width: 8),
                    Expanded(child: FieldLabel(label: 'Gula (g)', child: _numberField(_sugar, 'Opsional'))),
                    const SizedBox(width: 8),
                    Expanded(child: FieldLabel(label: 'Natrium (mg)', child: _numberField(_sodium, 'Opsional'))),
                  ],
                ),
                const SizedBox(height: 14),
                AppCard(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text('Porsi rumah tangga (opsional)', style: texts.bodySmall?.copyWith(fontWeight: FontWeight.w700, fontSize: 13)),
                      const SizedBox(height: 10),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: FieldLabel(
                              label: 'Nama porsi',
                              child: TextField(controller: _portionLabel, maxLength: 40, decoration: const InputDecoration(hintText: '1 centong', counterText: '')),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(child: FieldLabel(label: 'Gram', child: _numberField(_portionGrams, '100'))),
                        ],
                      ),
                    ],
                  ),
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  ErrorBox(message: _error!),
                ],
                const SizedBox(height: 18),
                FilledButton(
                  onPressed: _pending ? null : _submit,
                  child: Text(_pending ? 'Menyimpan...' : 'Simpan dan atur porsi'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
