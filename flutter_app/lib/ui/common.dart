import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../core/engine.dart';
import '../core/models.dart';
import '../theme.dart';

class AppCard extends StatelessWidget {
  const AppCard({super.key, required this.child, this.padding = const EdgeInsets.all(16), this.radius = 22});

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: padding,
      decoration: BoxDecoration(color: context.colors.card, borderRadius: BorderRadius.circular(radius)),
      child: child,
    );
  }
}

class HeroCard extends StatelessWidget {
  const HeroCard({super.key, required this.child, this.padding = const EdgeInsets.all(20), this.radius = 28});

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: padding,
      decoration: BoxDecoration(color: context.colors.hero, borderRadius: BorderRadius.circular(radius)),
      child: child,
    );
  }
}

class SafetyNotice extends StatelessWidget {
  const SafetyNotice({super.key, required this.child, this.tone = 'warning'});

  final String child;
  final String tone;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: tone == 'info' ? colors.muted : colors.warningSoft,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Text(
        child,
        style: context.texts.bodyMedium?.copyWith(
          fontSize: 13,
          height: 1.45,
          color: tone == 'info' ? colors.mutedForeground : colors.foreground,
        ),
      ),
    );
  }
}

class ErrorBox extends StatelessWidget {
  const ErrorBox({super.key, required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(color: context.colors.warningSoft, borderRadius: BorderRadius.circular(16)),
      child: Text(message, style: context.texts.bodyMedium?.copyWith(fontSize: 13)),
    );
  }
}

class StepProgress extends StatelessWidget {
  const StepProgress({super.key, required this.step, this.total = 4});

  final int step;
  final int total;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Semantics(
      label: 'Langkah $step dari $total',
      child: Row(
        children: [
          for (var i = 0; i < total; i++)
            Expanded(
              child: Container(
                height: 6,
                margin: EdgeInsets.only(right: i == total - 1 ? 0 : 6),
                decoration: BoxDecoration(
                  color: i < step ? colors.primary : colors.border,
                  borderRadius: BorderRadius.circular(99),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class ChoiceCard extends StatelessWidget {
  const ChoiceCard({
    super.key,
    required this.title,
    required this.description,
    required this.selected,
    required this.onTap,
  });

  final String title;
  final String description;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Semantics(
      button: true,
      selected: selected,
      child: Material(
        color: colors.card,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(20),
          child: Container(
            width: double.infinity,
            constraints: const BoxConstraints(minHeight: 72),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: selected ? colors.primary : Colors.transparent, width: 2),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(title, style: context.texts.titleMedium),
                const SizedBox(height: 2),
                Text(description, style: context.texts.bodySmall?.copyWith(color: colors.mutedForeground, fontSize: 13)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class FieldLabel extends StatelessWidget {
  const FieldLabel({super.key, required this.label, required this.child});

  final String label;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: context.texts.bodySmall?.copyWith(fontWeight: FontWeight.w700, color: context.colors.mutedForeground)),
        const SizedBox(height: 6),
        child,
      ],
    );
  }
}

class BackHeader extends StatelessWidget {
  const BackHeader({super.key, required this.title, this.onBack});

  final String title;
  final VoidCallback? onBack;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Row(
      children: [
        Semantics(
          button: true,
          label: 'Kembali',
          child: Material(
            color: colors.card,
            borderRadius: BorderRadius.circular(16),
            child: InkWell(
              onTap: onBack ?? () => Navigator.of(context).maybePop(),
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
        Expanded(child: Text(title, style: context.texts.titleLarge)),
      ],
    );
  }
}

class Pill extends StatelessWidget {
  const Pill({super.key, required this.label, this.selected = false, this.onTap, this.color, this.textColor});

  final String label;
  final bool selected;
  final VoidCallback? onTap;
  final Color? color;
  final Color? textColor;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final bg = color ?? (selected ? colors.accent : colors.card);
    final fg = textColor ?? (selected ? colors.onAccent : colors.foreground);
    final content = Container(
      constraints: const BoxConstraints(minHeight: 44),
      padding: const EdgeInsets.symmetric(horizontal: 16),
      alignment: Alignment.center,
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(14)),
      child: Text(label, style: context.texts.labelLarge?.copyWith(color: fg, fontSize: 13)),
    );
    if (onTap == null) return content;
    return Semantics(
      button: true,
      selected: selected,
      child: Material(
        color: Colors.transparent,
        child: InkWell(onTap: onTap, borderRadius: BorderRadius.circular(14), child: content),
      ),
    );
  }
}

class MacroTile extends StatelessWidget {
  const MacroTile({super.key, required this.label, required this.usedG, required this.targetG, required this.color});

  final String label;
  final double usedG;
  final double targetG;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final percent = targetG > 0 ? math.min(usedG / targetG, 1.0) : 0.0;
    return AppCard(
      padding: const EdgeInsets.all(12),
      radius: 18,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: context.texts.bodySmall?.copyWith(fontWeight: FontWeight.w600, color: colors.mutedForeground)),
          const SizedBox(height: 2),
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Text(usedG.round().toString(), style: context.texts.titleMedium?.copyWith(fontSize: 17)),
              Text('/${targetG.round()} g', style: context.texts.bodySmall?.copyWith(fontWeight: FontWeight.w500, color: colors.mutedForeground)),
            ],
          ),
          const SizedBox(height: 6),
          ClipRRect(
            borderRadius: BorderRadius.circular(99),
            child: LinearProgressIndicator(
              value: percent,
              minHeight: 6,
              backgroundColor: colors.muted,
              valueColor: AlwaysStoppedAnimation<Color>(color),
            ),
          ),
        ],
      ),
    );
  }
}

class CalorieBowlCard extends StatelessWidget {
  const CalorieBowlCard({
    super.key,
    required this.targetKcal,
    required this.consumedKcal,
    required this.remainingKcal,
    required this.empty,
  });

  final double targetKcal;
  final double consumedKcal;
  final double remainingKcal;
  final bool empty;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final ratio = targetKcal > 0 ? math.min(consumedKcal / targetKcal, 1.0) : 0.0;
    final over = remainingKcal < 0;
    final muted = colors.heroMuted;

    Widget equation(String label, String value, {bool accent = false}) => Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: context.texts.bodySmall?.copyWith(color: muted)),
            Text(
              value,
              style: context.texts.titleMedium?.copyWith(color: accent ? colors.accent : Colors.white),
            ),
          ],
        );

    return HeroCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(empty ? 'Jatah hari ini' : 'Sisa hari ini',
                        style: context.texts.labelMedium?.copyWith(color: muted)),
                    const SizedBox(height: 4),
                    FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Text(
                        formatKcal(empty ? targetKcal : remainingKcal),
                        style: context.texts.displayLarge?.copyWith(color: colors.accent),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      empty
                          ? 'kkal, belum ada catatan'
                          : over
                              ? 'kkal, lewat sedikit. Satu hari tidak menentukan hasil.'
                              : 'kkal, masih ada ruang',
                      style: context.texts.bodySmall?.copyWith(color: muted, fontSize: 13),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Semantics(
                label: 'Mangkuk terisi ${(ratio * 100).round()} persen dari target',
                child: SizedBox(
                  width: 138,
                  height: 92,
                  child: CustomPaint(
                    painter: _BowlPainter(
                      ratio: ratio,
                      accent: colors.accent,
                      track: colors.heroTrack,
                      steam: muted,
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(color: colors.heroTrack, borderRadius: BorderRadius.circular(16)),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                equation('Target', formatKcal(targetKcal)),
                Text('−', style: context.texts.bodySmall?.copyWith(color: muted)),
                equation('Masuk', formatKcal(consumedKcal)),
                Text('=', style: context.texts.bodySmall?.copyWith(color: muted)),
                equation('Sisa', formatKcal(remainingKcal), accent: true),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _BowlPainter extends CustomPainter {
  const _BowlPainter({required this.ratio, required this.accent, required this.track, required this.steam});

  final double ratio;
  final Color accent;
  final Color track;
  final Color steam;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 150, size.height / 100);

    final steamPaint = Paint()
      ..color = steam
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeCap = StrokeCap.round;
    for (final x in [55.0, 76.0, 97.0]) {
      final path = Path()
        ..moveTo(x, 18)
        ..cubicTo(x - 6, 12, x + 6, 9, x, 2);
      canvas.drawPath(path, steamPaint);
    }

    final bowl = Path()
      ..moveTo(8, 26)
      ..lineTo(142, 26)
      ..cubicTo(142, 66, 113, 96, 75, 96)
      ..cubicTo(37, 96, 8, 66, 8, 26)
      ..close();

    canvas.save();
    canvas.clipPath(bowl);
    canvas.drawRect(const Rect.fromLTWH(0, 26, 150, 70), Paint()..color = track);
    final fillHeight = 70 * ratio;
    final fillY = 96 - fillHeight;
    canvas.drawRect(Rect.fromLTWH(0, fillY, 150, fillHeight + 4), Paint()..color = accent);
    canvas.restore();

    canvas.drawLine(
      const Offset(4, 26),
      const Offset(146, 26),
      Paint()
        ..color = Colors.white
        ..strokeWidth = 4
        ..strokeCap = StrokeCap.round,
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_BowlPainter oldDelegate) =>
      oldDelegate.ratio != ratio || oldDelegate.accent != accent || oldDelegate.track != track || oldDelegate.steam != steam;
}

class WeightChart extends StatelessWidget {
  const WeightChart({super.key, required this.logs});

  final List<WeightLog> logs;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final points = logs.length > 30 ? logs.sublist(logs.length - 30) : logs;
    if (points.length < 2) {
      return Padding(
        padding: const EdgeInsets.only(top: 16),
        child: Text('Catat beberapa hari lagi untuk melihat tren.',
            style: context.texts.bodyMedium?.copyWith(color: colors.mutedForeground)),
      );
    }

    final weights = points.map((point) => point.weightKg);
    final minWeight = weights.reduce(math.min);
    final maxWeight = weights.reduce(math.max);
    final range = math.max(maxWeight - minWeight, 0.5);
    final first = points.first;
    final last = points.last;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(
          label:
              'Grafik berat badan dari ${formatGrams(first.weightKg)} ke ${formatGrams(last.weightKg)} kilogram',
          child: SizedBox(
            height: 150,
            child: CustomPaint(
              painter: _WeightChartPainter(
                points: points,
                minWeight: minWeight,
                range: range,
                lineColor: colors.primary,
                accentColor: colors.accent,
                gridColor: colors.border,
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('${formatShortDateId(first.date)} · ${formatGrams(first.weightKg)} kg',
                style: context.texts.bodySmall?.copyWith(color: colors.mutedForeground)),
            Text('${formatShortDateId(last.date)} · ${formatGrams(last.weightKg)} kg',
                style: context.texts.bodySmall?.copyWith(color: colors.mutedForeground)),
          ],
        ),
      ],
    );
  }
}

class _WeightChartPainter extends CustomPainter {
  const _WeightChartPainter({
    required this.points,
    required this.minWeight,
    required this.range,
    required this.lineColor,
    required this.accentColor,
    required this.gridColor,
  });

  final List<WeightLog> points;
  final double minWeight;
  final double range;
  final Color lineColor;
  final Color accentColor;
  final Color gridColor;

  @override
  void paint(Canvas canvas, Size size) {
    const padding = 14.0;
    final width = size.width;
    final height = size.height;

    final gridPaint = Paint()
      ..color = gridColor
      ..strokeWidth = 1;
    for (final ratio in [0.25, 0.5, 0.75]) {
      canvas.drawLine(Offset(0, height * ratio), Offset(width, height * ratio), gridPaint);
    }

    final coords = <Offset>[];
    for (var i = 0; i < points.length; i++) {
      final x = (i / (points.length - 1)) * (width - 2 * padding) + padding;
      final y = height - padding - ((points[i].weightKg - minWeight) / range) * (height - 2 * padding);
      coords.add(Offset(x, y));
    }

    final line = Path()..moveTo(coords.first.dx, coords.first.dy);
    for (final point in coords.skip(1)) {
      line.lineTo(point.dx, point.dy);
    }
    final area = Path.from(line)
      ..lineTo(coords.last.dx, height)
      ..lineTo(coords.first.dx, height)
      ..close();
    canvas.drawPath(area, Paint()..color = accentColor.withValues(alpha: 0.25));
    canvas.drawPath(
      line,
      Paint()
        ..color = lineColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );
    canvas.drawCircle(coords.last, 6, Paint()..color = lineColor);
  }

  @override
  bool shouldRepaint(_WeightChartPainter oldDelegate) =>
      oldDelegate.points != points ||
      oldDelegate.minWeight != minWeight ||
      oldDelegate.range != range ||
      oldDelegate.lineColor != lineColor;
}

void showAppSnack(BuildContext context, String message) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(message)));
}
