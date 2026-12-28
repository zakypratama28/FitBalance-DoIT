import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seimbangku/main.dart' as app;

const _password = 'rahasia123';
const _name = 'Sari';
final _email = 'uji-device-${DateTime.now().millisecondsSinceEpoch}@example.com';

Future<void> pumpUntil(
  WidgetTester tester,
  Finder finder, {
  Duration timeout = const Duration(seconds: 30),
  String? reason,
}) async {
  final end = DateTime.now().add(timeout);
  while (DateTime.now().isBefore(end)) {
    await tester.pump(const Duration(milliseconds: 200));
    if (finder.evaluate().isNotEmpty) return;
  }
  fail('Tidak menemukan ${reason ?? finder} dalam $timeout');
}

Future<void> hideKeyboard(WidgetTester tester) async {
  FocusManager.instance.primaryFocus?.unfocus();
  await tester.pumpAndSettle();
}

Future<void> tapVisible(WidgetTester tester, Finder finder) async {
  await hideKeyboard(tester);
  await tester.ensureVisible(finder);
  await tester.pumpAndSettle();
  await tester.tap(finder);
  await tester.pump(const Duration(milliseconds: 300));
}

Future<void> tapText(WidgetTester tester, String text, {bool last = false}) async {
  final finder = find.text(text);
  await tapVisible(tester, last ? finder.last : finder.first);
}

Future<void> scrollTo(WidgetTester tester, Finder finder) async {
  await tester.scrollUntilVisible(
    finder,
    250,
    scrollable: find.byType(Scrollable).first,
  );
  await tester.pumpAndSettle();
}

Future<void> tapSemantics(WidgetTester tester, String label) async {
  final finder = find.bySemanticsLabel(label);
  await tester.tap(finder.first);
  await tester.pump(const Duration(milliseconds: 400));
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets('alur lengkap: daftar, onboarding, catat makan, gerak, progres, pengingat, keluar, masuk', (tester) async {
    final semantics = tester.ensureSemantics();
    app.main();
    await pumpUntil(tester, find.text('Masuk atau daftar'));
    await tester.pumpAndSettle();

    // Daftar akun server.
    await tapText(tester, 'Daftar');
    await tester.pumpAndSettle();
    final signUpFields = find.byType(TextField);
    await tester.enterText(signUpFields.at(0), _name);
    await tester.enterText(signUpFields.at(1), _email);
    await tester.enterText(signUpFields.at(2), _password);
    await tester.enterText(signUpFields.at(3), _password);
    await hideKeyboard(tester);
    await tapVisible(tester, find.widgetWithText(FilledButton, 'Buat akun'));
    await pumpUntil(tester, find.text('Apa tujuanmu sekarang?'), reason: 'layar tujuan');

    // Onboarding: tujuan -> skrining -> data -> target.
    await tapVisible(tester, find.widgetWithText(FilledButton, 'Lanjut'));
    await pumpUntil(tester, find.text('Cek aman dulu, ya'));
    await scrollTo(tester, find.textContaining('Saya setuju data kesehatan'));
    await tester.tap(find.textContaining('Saya setuju data kesehatan'));
    await tester.pump(const Duration(milliseconds: 300));
    await scrollTo(tester, find.widgetWithText(FilledButton, 'Lanjut'));
    await tester.tap(find.widgetWithText(FilledButton, 'Lanjut'));
    await pumpUntil(tester, find.text('Kenalan dulu, yuk'));

    await tester.tap(find.byWidgetPredicate((widget) => widget is TextField && widget.readOnly));
    await tester.pumpAndSettle();
    await tester.tap(find.text('OKE'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byWidgetPredicate((widget) => widget is TextField && widget.decoration?.hintText == '170'),
      '170',
    );
    await tester.enterText(
      find.byWidgetPredicate((widget) => widget is TextField && widget.decoration?.hintText == '60'),
      '70',
    );
    await hideKeyboard(tester);
    await tapVisible(tester, find.widgetWithText(FilledButton, 'Hitung targetku'));
    await pumpUntil(tester, find.text('Ini perkiraan targetmu'));
    await tapVisible(tester, find.widgetWithText(FilledButton, 'Lanjut'));
    await pumpUntil(tester, find.textContaining('Selamat datang, $_name'), reason: 'beranda kosong');
    expect(find.text('Jatah hari ini'), findsOneWidget);

    // Catat makan siang: nasi putih 1 centong.
    await tapSemantics(tester, 'Tambah Makan siang');
    await pumpUntil(tester, find.text('Catat makan siang'));
    await tester.enterText(find.byType(TextField).first, 'nasi');
    await hideKeyboard(tester);
    await pumpUntil(tester, find.text('Nasi putih'));
    await tester.pump(const Duration(milliseconds: 400));
    await tapSemantics(tester, 'Tambah Nasi putih');
    await pumpUntil(tester, find.text('Tambah ke makan siang'));
    await hideKeyboard(tester);
    await tapVisible(tester, find.widgetWithText(FilledButton, 'Tambah ke makan siang'));
    await pumpUntil(tester, find.textContaining('Halo, $_name'), reason: 'beranda berisi');
    await tester.pumpAndSettle();
    expect(find.text('Nasi putih'), findsOneWidget);

    // Saran makan.
    await tapText(tester, 'Saran');
    await pumpUntil(tester, find.textContaining('Untuk '), reason: 'layar saran');
    expect(find.text('Semua'), findsOneWidget);

    // Gerak: catat aktivitas pertama.
    await tapText(tester, 'Gerak');
    await pumpUntil(tester, find.text('Gerak 7 hari terakhir'));
    await tester.tap(find.text('Catat').first);
    await tester.pump(const Duration(seconds: 2));
    await scrollTo(tester, find.text('Tercatat hari ini'));
    expect(find.textContaining('30 menit'), findsWidgets);

    // Progres: catat berat.
    await tapText(tester, 'Progres');
    await pumpUntil(tester, find.text('Progresmu'));
    await hideKeyboard(tester);
    await tapVisible(tester, find.widgetWithText(FilledButton, 'Catat berat hari ini'));
    await pumpUntil(tester, find.text('Tersimpan.'));

    // Profil: pengingat + keluar.
    await tapText(tester, 'Beranda');
    await pumpUntil(tester, find.textContaining('Halo, $_name'));
    await tapVisible(tester, find.text('S'));
    await pumpUntil(tester, find.text('Profil'));
    expect(find.text('Dashboard admin'), findsNothing);

    await tapText(tester, 'Pengingat');
    await pumpUntil(tester, find.text('Simpan jadwal'));
    await tapText(tester, 'Tambah');
    await pumpUntil(tester, find.text('Tambah pengingat'));
    await tester.enterText(find.byType(TextField).last, 'Minum air');
    await tester.tap(find.widgetWithText(TextButton, 'Simpan'));
    await pumpUntil(tester, find.text('Minum air'));
    await tester.tap(find.byType(Switch).first);
    await tester.pump(const Duration(milliseconds: 300));
    await tapVisible(tester, find.widgetWithText(FilledButton, 'Simpan jadwal'));
    await pumpUntil(tester, find.text('Tersimpan.'));
    await tapVisible(tester, find.byIcon(Icons.arrow_back_rounded).first);
    await pumpUntil(tester, find.text('Profil'));
    await tester.pumpAndSettle();

    await scrollTo(tester, find.text('Keluar'));
    await tapText(tester, 'Keluar');
    await tester.pumpAndSettle();
    await tester.tap(find.widgetWithText(TextButton, 'Keluar'));
    await pumpUntil(tester, find.text('Masuk atau daftar'), reason: 'kembali ke login setelah keluar');
    await tester.pumpAndSettle();

    // Masuk lagi dengan akun yang sama -> langsung ke beranda.
    final signInFields = find.byType(TextField);
    await tester.enterText(signInFields.at(0), _email);
    await tester.enterText(signInFields.at(1), _password);
    await hideKeyboard(tester);
    await tapVisible(tester, find.widgetWithText(FilledButton, 'Masuk'));
    await pumpUntil(tester, find.textContaining('Halo, $_name'), timeout: const Duration(seconds: 40));
    expect(find.text('Nasi putih'), findsOneWidget);

    semantics.dispose();
  });
}
