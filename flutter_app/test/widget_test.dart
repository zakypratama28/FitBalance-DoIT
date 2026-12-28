import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seimbangku/controller.dart';
import 'package:seimbangku/core/models.dart';
import 'package:seimbangku/core/safety.dart';
import 'package:seimbangku/data/database.dart';
import 'package:seimbangku/services/auth.dart';
import 'package:seimbangku/services/notifications.dart';
import 'package:seimbangku/theme.dart';
import 'package:seimbangku/ui/login_screen.dart';
import 'package:seimbangku/ui/onboarding_screen.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

class _MemorySession implements SessionStore {
  int? userId;

  @override
  Future<int?> readUserId() async => userId;

  @override
  Future<void> writeUserId(int userId) async => this.userId = userId;

  @override
  Future<void> clear() async => userId = null;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    sqfliteFfiInit();
  });

  Future<void> tapButton(WidgetTester tester, String label) async {
    final finder = find.widgetWithText(FilledButton, label);
    await tester.ensureVisible(finder);
    await tester.pumpAndSettle();
    await tester.tap(finder);
    await tester.pumpAndSettle();
  }

  Future<AppController> makeController() async {
    final db = await AppDatabase.open(path: inMemoryDatabasePath, factory: databaseFactoryFfiNoIsolate);
    return AppController(
      db: db,
      auth: AuthService(db, _MemorySession()),
      notifications: NotificationService(),
    );
  }

  testWidgets('akun lokal: validasi kata sandi lalu berhasil dibuat', (tester) async {
    final controller = await makeController();
    addTearDown(controller.db.close);

    await tester.pumpWidget(
      MaterialApp(theme: buildAppTheme(Brightness.light), home: LoginScreen(controller: controller)),
    );
    await tester.pumpAndSettle();

    expect(find.text('Buat akun lokal'), findsOneWidget);
    await tester.enterText(find.byType(TextField).at(0), 'Sari');
    await tester.enterText(find.byType(TextField).at(1), 'rahasia123');
    await tester.enterText(find.byType(TextField).at(2), 'rahasia124');
    await tapButton(tester, 'Buat akun');

    expect(find.text('Ulangi kata sandi belum sama.'), findsOneWidget);
    expect(await controller.db.getFirstAccount(), isNull);

    await tester.enterText(find.byType(TextField).at(2), 'rahasia123');
    await tapButton(tester, 'Buat akun');

    expect(controller.account?.name, 'Sari');
    expect(await controller.db.getFirstAccount(), isNotNull);
  });

  testWidgets('onboarding: fixture SCOFF berlabel dan persetujuan wajib', (tester) async {
    final controller = await makeController();
    addTearDown(controller.db.close);
    await controller.register('Sari', 'rahasia123');

    await tester.pumpWidget(
      MaterialApp(theme: buildAppTheme(Brightness.light), home: OnboardingScreen(controller: controller)),
    );
    await tester.pumpAndSettle();

    expect(find.text('Apa tujuanmu sekarang?'), findsOneWidget);
    await tapButton(tester, 'Lanjut');

    expect(find.text('Cek aman dulu, ya'), findsOneWidget);
    expect(find.textContaining('Mode uji'), findsOneWidget);
    expect(find.textContaining(kScoffDemoFixtureLabel), findsNWidgets(5));
    expect(scoffQuestionFixtures, hasLength(5));

    await tapButton(tester, 'Lanjut');
    expect(find.text('Centang persetujuan dulu supaya kami boleh memproses datamu.'), findsOneWidget);
    expect(find.text('Kenalan dulu, yuk'), findsNothing);
  });
}
