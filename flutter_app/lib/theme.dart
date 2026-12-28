import 'package:material_ui/material_ui.dart';

class AppColors {
  const AppColors({
    required this.background,
    required this.card,
    required this.primary,
    required this.onPrimary,
    required this.hero,
    required this.heroMuted,
    required this.heroTrack,
    required this.accent,
    required this.onAccent,
    required this.foreground,
    required this.mutedForeground,
    required this.muted,
    required this.border,
    required this.warning,
    required this.warningSoft,
  });

  final Color background;
  final Color card;
  final Color primary;
  final Color onPrimary;
  final Color hero;
  final Color heroMuted;
  final Color heroTrack;
  final Color accent;
  final Color onAccent;
  final Color foreground;
  final Color mutedForeground;
  final Color muted;
  final Color border;
  final Color warning;
  final Color warningSoft;

  static const light = AppColors(
    background: Color(0xFFF3F6EE),
    card: Color(0xFFFFFFFF),
    primary: Color(0xFF12372A),
    onPrimary: Color(0xFFFFFFFF),
    hero: Color(0xFF12372A),
    heroMuted: Color(0xFFB8CFC2),
    heroTrack: Color(0xFF1F4D3C),
    accent: Color(0xFFCDF463),
    onAccent: Color(0xFF10241B),
    foreground: Color(0xFF10241B),
    mutedForeground: Color(0xFF4D5F55),
    muted: Color(0xFFE3EADB),
    border: Color(0xFFD5DECB),
    warning: Color(0xFFE8833D),
    warningSoft: Color(0xFFFFE7D3),
  );

  static const dark = AppColors(
    background: Color(0xFF0C1813),
    card: Color(0xFF142620),
    primary: Color(0xFFCDF463),
    onPrimary: Color(0xFF10241B),
    hero: Color(0xFF163127),
    heroMuted: Color(0xFFB8CFC2),
    heroTrack: Color(0xFF0F2A20),
    accent: Color(0xFFCDF463),
    onAccent: Color(0xFF10241B),
    foreground: Color(0xFFEAF3E4),
    mutedForeground: Color(0xFF9DB5A8),
    muted: Color(0xFF25493A),
    border: Color(0xFF25493A),
    warning: Color(0xFFE8833D),
    // Belum dirancang di DESIGN.md; dipilih agar teks terang tetap terbaca.
    warningSoft: Color(0xFF3A2A1C),
  );
}

extension AppTokens on BuildContext {
  AppColors get colors => Theme.of(this).brightness == Brightness.dark ? AppColors.dark : AppColors.light;
  TextTheme get texts => Theme.of(this).textTheme;
}

const _font = 'PlusJakartaSans';

ThemeData buildAppTheme(Brightness brightness) {
  final c = brightness == Brightness.dark ? AppColors.dark : AppColors.light;
  final scheme = ColorScheme.fromSeed(seedColor: c.primary, brightness: brightness).copyWith(
    primary: c.primary,
    onPrimary: c.onPrimary,
    secondary: c.accent,
    onSecondary: c.onAccent,
    surface: c.card,
    onSurface: c.foreground,
    onSurfaceVariant: c.mutedForeground,
    outline: c.border,
    outlineVariant: c.border,
  );

  final baseText = TextTheme(
    displayLarge: const TextStyle(fontSize: 54, fontWeight: FontWeight.w800, height: 1, letterSpacing: -1.5),
    headlineMedium: const TextStyle(fontSize: 30, fontWeight: FontWeight.w800, height: 1.15, letterSpacing: -0.5),
    headlineSmall: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, height: 1.2),
    titleLarge: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, height: 1.25),
    titleMedium: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, height: 1.3),
    titleSmall: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, height: 1.3),
    bodyLarge: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, height: 1.45),
    bodyMedium: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500, height: 1.45),
    bodySmall: const TextStyle(fontSize: 12, fontWeight: FontWeight.w500, height: 1.45),
    labelLarge: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
    labelMedium: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
    labelSmall: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
  ).apply(bodyColor: c.foreground, displayColor: c.foreground, fontFamily: _font);

  final inputBorder = OutlineInputBorder(
    borderRadius: BorderRadius.circular(16),
    borderSide: BorderSide(color: c.border, width: 2),
  );

  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: scheme,
    scaffoldBackgroundColor: c.background,
    fontFamily: _font,
    textTheme: baseText,
    dividerColor: c.border,
    splashFactory: InkRipple.splashFactory,
    appBarTheme: AppBarTheme(
      backgroundColor: c.background,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      foregroundColor: c.foreground,
      titleTextStyle: baseText.titleLarge,
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: c.primary,
        foregroundColor: c.onPrimary,
        disabledBackgroundColor: c.muted,
        disabledForegroundColor: c.mutedForeground,
        minimumSize: const Size.fromHeight(56),
        padding: const EdgeInsets.symmetric(horizontal: 20),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        textStyle: const TextStyle(fontFamily: _font, fontSize: 15, fontWeight: FontWeight.w800),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: c.foreground,
        backgroundColor: c.card,
        side: BorderSide(color: c.border, width: 2),
        minimumSize: const Size.fromHeight(52),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        textStyle: const TextStyle(fontFamily: _font, fontSize: 14, fontWeight: FontWeight.w700),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: c.foreground,
        minimumSize: const Size(48, 44),
        textStyle: const TextStyle(fontFamily: _font, fontSize: 14, fontWeight: FontWeight.w700),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: c.card,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      hintStyle: TextStyle(color: c.mutedForeground, fontWeight: FontWeight.w500),
      labelStyle: TextStyle(color: c.mutedForeground, fontWeight: FontWeight.w700),
      floatingLabelStyle: TextStyle(color: c.foreground, fontWeight: FontWeight.w700),
      errorStyle: TextStyle(color: c.foreground, fontWeight: FontWeight.w600),
      enabledBorder: inputBorder,
      border: inputBorder,
      focusedBorder: inputBorder.copyWith(borderSide: BorderSide(color: c.primary, width: 2)),
      errorBorder: inputBorder.copyWith(borderSide: BorderSide(color: c.warning, width: 2)),
      focusedErrorBorder: inputBorder.copyWith(borderSide: BorderSide(color: c.warning, width: 2)),
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: c.foreground,
      contentTextStyle: TextStyle(color: c.background, fontFamily: _font, fontWeight: FontWeight.w600),
      behavior: SnackBarBehavior.floating,
    ),
    datePickerTheme: DatePickerThemeData(
      backgroundColor: c.card,
      headerBackgroundColor: c.hero,
      headerForegroundColor: Colors.white,
    ),
  );
}
