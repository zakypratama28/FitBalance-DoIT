import 'package:material_ui/material_ui.dart';

import '../controller.dart';
import '../core/engine.dart';
import '../main.dart';
import '../theme.dart';
import 'common.dart';
import 'beranda_screen.dart';
import 'gerak_screen.dart';
import 'progres_screen.dart';
import 'saran_screen.dart';
import 'tambah_screen.dart';

class HomeShell extends StatefulWidget {
  const HomeShell({super.key, required this.controller});

  final AppController controller;

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _tab = 0;
  int _version = 0;

  void _reload() {
    if (mounted) setState(() => _version++);
  }

  void _goTo(int tab) => setState(() {
        _tab = tab;
        _version++;
      });

  Future<void> _openAdd() async {
    final scope = AppScope.of(context);
    final db = scope.controller.db;
    final profile = await db.getProfile(scope.userId);
    if (profile == null || !mounted) return;
    if (!(await db.hasActiveConsent(scope.userId))) {
      if (mounted) showAppSnack(context, 'Izin data kesehatan dicabut. Nyalakan lagi di Profil untuk mencatat makanan.');
      return;
    }
    if (!mounted) return;
    final meal = mealForTime(DateTime.now());
    final date = todayInTimeZone(profile.timezone);
    final added = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => TambahScreen(meal: meal, date: date)),
    );
    if (added == true && mounted) _reload();
  }

  Widget _page() {
    switch (_tab) {
      case 0:
        return BerandaScreen(key: ValueKey('beranda-$_version'), onReload: _reload, onGoToTab: _goTo);
      case 1:
        return SaranScreen(key: ValueKey('saran-$_version'), onReload: _reload, onBack: () => _goTo(0));
      case 2:
        return GerakScreen(key: ValueKey('gerak-$_version'), onReload: _reload, onBack: () => _goTo(0));
      default:
        return ProgresScreen(key: ValueKey('progres-$_version'), onReload: _reload, onBack: () => _goTo(0));
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final dark = Theme.of(context).brightness == Brightness.dark;

    Widget navItem(int tab, IconData icon, String label) {
      final active = _tab == tab;
      final color = active ? colors.foreground : colors.mutedForeground;
      return Expanded(
        child: Semantics(
          button: true,
          selected: active,
          label: label,
          child: InkWell(
            onTap: () => _goTo(tab),
            borderRadius: BorderRadius.circular(14),
            child: SizedBox(
              height: 56,
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(icon, color: color, size: 22),
                  const SizedBox(height: 3),
                  Text(label, style: context.texts.labelSmall?.copyWith(color: color)),
                ],
              ),
            ),
          ),
        ),
      );
    }

    return Scaffold(
      body: _page(),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: colors.card,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
        ),
        child: SafeArea(
          top: false,
          child: Center(
            heightFactor: 1,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 430),
              child: SizedBox(
                height: 76,
                child: Row(
                  children: [
                    const SizedBox(width: 6),
                    navItem(0, Icons.home_rounded, 'Beranda'),
                    navItem(1, Icons.soup_kitchen_rounded, 'Saran'),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: Semantics(
                        button: true,
                        label: 'Catat makanan',
                        child: Material(
                          color: colors.primary,
                          borderRadius: BorderRadius.circular(20),
                          child: InkWell(
                            onTap: _openAdd,
                            borderRadius: BorderRadius.circular(20),
                            child: SizedBox(
                              width: 58,
                              height: 58,
                              child: Icon(
                                Icons.add_rounded,
                                size: 30,
                                color: dark ? colors.onPrimary : colors.accent,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    navItem(2, Icons.directions_walk_rounded, 'Gerak'),
                    navItem(3, Icons.trending_up_rounded, 'Progres'),
                    const SizedBox(width: 6),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
