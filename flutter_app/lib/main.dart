import 'package:material_ui/material_ui.dart';

import 'controller.dart';
import 'data/database.dart';
import 'data/seed.dart';
import 'services/auth.dart';
import 'services/auth_api.dart';
import 'services/notifications.dart';
import 'theme.dart';
import 'ui/home_shell.dart';
import 'ui/login_screen.dart';
import 'ui/onboarding_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BootstrapApp());
}

class AppScope extends InheritedWidget {
  const AppScope({super.key, required this.controller, required this.userId, required super.child});

  final AppController controller;
  final int userId;

  static AppScope of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppScope>();
    assert(scope != null, 'AppScope tidak ditemukan');
    return scope!;
  }

  @override
  bool updateShouldNotify(AppScope oldWidget) => controller != oldWidget.controller || userId != oldWidget.userId;
}

class BootstrapApp extends StatefulWidget {
  const BootstrapApp({super.key});

  @override
  State<BootstrapApp> createState() => _BootstrapAppState();
}

class _BootstrapAppState extends State<BootstrapApp> {
  AppController? _controller;
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _boot();
  }

  Future<void> _boot() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final seed = await SeedData.load();
      final db = await AppDatabase.open(seed: seed);
      final controller = AppController(
        db: db,
        auth: AuthService(db: db, api: AuthApi(), session: const SecureSessionStore()),
        notifications: NotificationService(),
      );
      await controller.bootstrap();
      if (!mounted) return;
      setState(() {
        _controller = controller;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Aplikasi belum bisa dimuat. Tutup lalu buka lagi, ya.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    if (_loading || controller == null) {
      return MaterialApp(
        title: 'SeimbangKu',
        debugShowCheckedModeBanner: false,
        theme: buildAppTheme(Brightness.light),
        darkTheme: buildAppTheme(Brightness.dark),
        themeMode: ThemeMode.system,
        home: _CoverScreen(error: _error, onRetry: _error == null ? null : _boot),
      );
    }

    return AnimatedBuilder(
      animation: controller,
      builder: (context, _) => MaterialApp(
        // Ganti key saat sesi/akun berganti agar tumpukan Navigator ikut direset.
        key: ValueKey('${controller.account?.id ?? 'guest'}-${controller.profileVersion}'),
        title: 'SeimbangKu',
        debugShowCheckedModeBanner: false,
        theme: buildAppTheme(Brightness.light),
        darkTheme: buildAppTheme(Brightness.dark),
        themeMode: ThemeMode.system,
        locale: const Locale('id'),
        supportedLocales: const [Locale('id')],
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
        home: _homeFor(controller),
        // AppScope harus berada di atas Navigator agar layar yang di-push
        // (Tambah, Porsi, Profil, Pengingat) tetap bisa mengakses controller.
        builder: (context, child) {
          final account = controller.account;
          final content = child ?? const SizedBox.shrink();
          if (account == null) return content;
          return AppScope(controller: controller, userId: account.id, child: content);
        },
      ),
    );
  }

  Widget _homeFor(AppController controller) {
    final account = controller.account;
    if (account == null) return LoginScreen(controller: controller);
    return _AccountGate(
      key: ValueKey('${account.id}-${controller.profileVersion}'),
      controller: controller,
    );
  }
}

class _AccountGate extends StatefulWidget {
  const _AccountGate({super.key, required this.controller});

  final AppController controller;

  @override
  State<_AccountGate> createState() => _AccountGateState();
}

class _AccountGateState extends State<_AccountGate> {
  late Future<bool> _hasProfile;

  @override
  void initState() {
    super.initState();
    _hasProfile = _check();
  }

  Future<bool> _check() async {
    final account = widget.controller.account;
    if (account == null) return false;
    final profile = await widget.controller.db.getProfile(account.id);
    return profile != null;
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<bool>(
      future: _hasProfile,
      builder: (context, snapshot) {
        if (!snapshot.hasData) {
          return const Scaffold(body: Center(child: CircularProgressIndicator()));
        }
        if (!snapshot.data!) return OnboardingScreen(controller: widget.controller);
        return HomeShell(controller: widget.controller);
      },
    );
  }
}

class _CoverScreen extends StatelessWidget {
  const _CoverScreen({this.error, this.onRetry});

  final String? error;
  final VoidCallback? onRetry;

  static const _hero = Color(0xFF12372A);
  static const _heroMuted = Color(0xFFB8CFC2);
  static const _accent = Color(0xFFCDF463);
  static const _onAccent = Color(0xFF10241B);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _hero,
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(28),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 96,
                  height: 96,
                  decoration: BoxDecoration(color: _accent, borderRadius: BorderRadius.circular(30)),
                  child: const Icon(Icons.rice_bowl_rounded, color: _onAccent, size: 56),
                ),
                const SizedBox(height: 20),
                const Text(
                  'SeimbangKu',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 30,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.5,
                  ),
                ),
                const SizedBox(height: 8),
                const Text(
                  'Catat makan dan gerak, tanpa menghakimi.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: _heroMuted, fontSize: 14),
                ),
                if (error != null) ...[
                  const SizedBox(height: 24),
                  Text(error!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.white)),
                  if (onRetry != null) ...[
                    const SizedBox(height: 12),
                    FilledButton(onPressed: onRetry, child: const Text('Coba lagi')),
                  ],
                ] else ...[
                  const SizedBox(height: 28),
                  const SizedBox(
                    width: 24,
                    height: 24,
                    child: CircularProgressIndicator(color: _accent, strokeWidth: 3),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
