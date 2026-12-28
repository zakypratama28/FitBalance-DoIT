import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:seimbangku/controller.dart';
import 'package:seimbangku/core/models.dart';
import 'package:seimbangku/data/database.dart';
import 'package:seimbangku/services/auth.dart';
import 'package:seimbangku/services/auth_api.dart';
import 'package:seimbangku/services/catalog_sync.dart';
import 'package:seimbangku/services/notifications.dart';
import 'package:seimbangku/theme.dart';
import 'package:seimbangku/ui/login_screen.dart';
import 'package:seimbangku/ui/onboarding_screen.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

class _MemorySession implements SessionStore {
  StoredSession? value;

  @override
  Future<StoredSession?> read() async => value;

  @override
  Future<void> write(StoredSession session) async => value = session;

  @override
  Future<void> clear() async => value = null;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    sqfliteFfiInit();
  });

  Finder findWidgetWithText(String label) => find.widgetWithText(FilledButton, label);

  Future<void> tapButton(WidgetTester tester, String label) async {
    final finder = findWidgetWithText(label);
    await tester.ensureVisible(finder);
    await tester.pumpAndSettle();
    await tester.tap(finder);
    await tester.pumpAndSettle();
  }

  Future<AppController> makeController({
    Future<http.Response> Function(http.Request request)? authHandler,
  }) async {
    final db = await AppDatabase.open(path: inMemoryDatabasePath, factory: databaseFactoryFfiNoIsolate);
    final client = MockClient(authHandler ?? (_) async => http.Response('{}', 500));
    return AppController(
      db: db,
      auth: AuthService(
        db: db,
        api: AuthApi(baseUrl: 'https://api.test', client: client),
        session: _MemorySession(),
      ),
      notifications: NotificationService(),
      catalogSync: CatalogSyncService(baseUrl: 'https://api.test', client: client),
    );
  }

  testWidgets('akun server: validasi daftar lalu berhasil dibuat lewat API', (tester) async {
    final controller = await makeController(authHandler: (request) async {
      if (request.url.path == '/api/auth/sign-up/email') {
        return http.Response(
          jsonEncode({
            'user': {'id': 'srv-1', 'name': 'Sari', 'email': 'sari@example.com'},
          }),
          200,
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'set-auth-token': 'token-abc',
          },
        );
      }
      return http.Response('{}', 404);
    });
    addTearDown(controller.db.close);

    await tester.pumpWidget(
      MaterialApp(theme: buildAppTheme(Brightness.light), home: LoginScreen(controller: controller)),
    );
    await tester.pumpAndSettle();

    expect(find.text('Masuk atau daftar'), findsOneWidget);
    await tester.tap(find.text('Daftar'));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField).at(0), 'Sari');
    await tester.enterText(find.byType(TextField).at(1), 'bukan-email');
    await tester.enterText(find.byType(TextField).at(2), 'rahasia123');
    await tester.enterText(find.byType(TextField).at(3), 'rahasia124');
    await tapButton(tester, 'Buat akun');
    expect(find.text('Format email belum valid'), findsOneWidget);
    expect(controller.account, isNull);

    await tester.enterText(find.byType(TextField).at(1), 'sari@example.com');
    await tapButton(tester, 'Buat akun');
    expect(find.text('Ulangi kata sandi belum sama.'), findsOneWidget);
    expect(controller.account, isNull);

    await tester.enterText(find.byType(TextField).at(3), 'rahasia123');
    await tapButton(tester, 'Buat akun');

    expect(controller.account?.name, 'Sari');
    expect(controller.account?.email, 'sari@example.com');
    expect((await controller.db.getAccountById(controller.account!.id))?.serverUserId, 'srv-1');
  });

  testWidgets('onboarding: pemeriksaan awal dan persetujuan wajib', (tester) async {
    final controller = await makeController();
    addTearDown(controller.db.close);
    controller.account = const UserAccount(id: 1, name: 'Sari', email: 'sari@example.com', serverUserId: 'srv-1');

    await tester.pumpWidget(
      MaterialApp(theme: buildAppTheme(Brightness.light), home: OnboardingScreen(controller: controller)),
    );
    await tester.pumpAndSettle();

    expect(find.text('Apa tujuanmu sekarang?'), findsOneWidget);
    await tapButton(tester, 'Lanjut');

    expect(find.text('Cek aman dulu, ya'), findsOneWidget);
    expect(find.textContaining('Mode uji'), findsNothing);
    expect(find.textContaining('Pertanyaan uji'), findsNothing);
    expect(find.textContaining('Pola makan saya terasa sangat sulit dikendalikan'), findsOneWidget);

    await tapButton(tester, 'Lanjut');
    expect(find.text('Centang persetujuan dulu supaya kami boleh memproses datamu.'), findsOneWidget);
    expect(find.text('Kenalan dulu, yuk'), findsNothing);

    final consent = find.textContaining('Saya setuju data kesehatan');
    await tester.ensureVisible(consent);
    await tester.pumpAndSettle();
    await tester.tap(consent);
    await tester.pumpAndSettle();
    await tapButton(tester, 'Lanjut');
    expect(find.text('Kenalan dulu, yuk'), findsOneWidget);
  });
}
