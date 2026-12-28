import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:seimbangku/controller.dart';
import 'package:seimbangku/core/models.dart';
import 'package:seimbangku/data/database.dart';
import 'package:seimbangku/services/auth.dart';
import 'package:seimbangku/services/auth_api.dart';
import 'package:seimbangku/services/catalog_sync.dart';
import 'package:seimbangku/services/notifications.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

class _MemorySession implements SessionStore {
  StoredSession? value;
  int clears = 0;

  @override
  Future<StoredSession?> read() async => value;

  @override
  Future<void> write(StoredSession session) async => value = session;

  @override
  Future<void> clear() async {
    value = null;
    clears++;
  }
}

class _NoopNotifications extends NotificationService {
  int canceled = 0;

  @override
  Future<void> init() async {}

  @override
  Future<void> syncReminders(List<ReminderSetting> settings, List<CustomReminder> customReminders) async {}

  @override
  Future<void> cancelAll() async {
    canceled++;
  }

  @override
  Future<bool> requestPermission() async => true;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    sqfliteFfiInit();
  });

  late AppDatabase db;
  late _MemorySession store;
  late _NoopNotifications notifications;

  setUp(() async {
    db = await AppDatabase.open(path: inMemoryDatabasePath, factory: databaseFactoryFfiNoIsolate);
    store = _MemorySession();
    notifications = _NoopNotifications();
  });

  tearDown(() async {
    await db.close();
  });

  AppController makeController(Future<http.Response> Function(http.Request) handler, {CatalogSyncService? catalog}) {
    final client = MockClient(handler);
    return AppController(
      db: db,
      auth: AuthService(db: db, api: AuthApi(baseUrl: 'https://api.test', client: client), session: store),
      notifications: notifications,
      catalogSync: catalog ?? CatalogSyncService(baseUrl: 'https://api.test', client: client),
    );
  }

  test('bootstrap offline memakai sesi cache tanpa logout', () async {
    final user = await db.getOrCreateLocalUser(serverUserId: 'srv-1', name: 'Sari', email: 'sari@example.com');
    store.value = StoredSession(
      token: 'token-1',
      serverUserId: 'srv-1',
      name: 'Sari',
      email: 'sari@example.com',
      localUserId: user.id,
    );
    final controller = makeController((_) async => throw http.ClientException('offline'));
    await controller.bootstrap();
    await Future<void>.delayed(Duration.zero);

    expect(controller.bootstrapped, isTrue);
    expect(controller.account?.name, 'Sari');
    expect(controller.account?.id, user.id);
    expect(store.value, isNotNull);
    expect(store.clears, 0);
  });

  test('bootstrap online dengan sesi kedaluwarsa (401) mengeluarkan pengguna', () async {
    final user = await db.getOrCreateLocalUser(serverUserId: 'srv-1', name: 'Sari', email: 'sari@example.com');
    store.value = StoredSession(
      token: 'token-1',
      serverUserId: 'srv-1',
      name: 'Sari',
      email: 'sari@example.com',
      localUserId: user.id,
    );
    final controller = makeController((_) async => http.Response('{}', 401));
    await controller.bootstrap();
    await Future<void>.delayed(const Duration(milliseconds: 20));

    expect(controller.account, isNull);
    expect(store.value, isNull);
  });

  test('login sukses mengisi akun, gagal mengembalikan pesan', () async {
    var allow = false;
    final controller = makeController((request) async {
      if (!allow) return http.Response('{"message":"Invalid"}', 401);
      return http.Response(
        jsonEncode({
          'user': {'id': 'srv-1', 'name': 'Sari', 'email': 'sari@example.com'},
        }),
        200,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'set-auth-token': 'token-1',
        },
      );
    });

    expect(await controller.login(email: 'sari@example.com', password: 'salah12345'), 'Email atau kata sandi belum cocok.');
    expect(controller.account, isNull);

    expect(await controller.login(email: 'bukan-email', password: 'rahasia123'), 'Format email belum valid');
    expect(await controller.login(email: 'sari@example.com', password: ''), 'Kata sandi wajib diisi.');

    allow = true;
    expect(await controller.login(email: 'sari@example.com', password: 'rahasia123'), isNull);
    expect(controller.account?.name, 'Sari');
    expect(store.value?.token, 'token-1');
    expect(controller.profileVersion, 1);
  });

  test('pengingat pribadi lewat controller: tambah, ubah, hapus', () async {
    final controller = makeController((request) async {
      return http.Response(
        jsonEncode({
          'user': {'id': 'srv-1', 'name': 'Sari', 'email': 'sari@example.com'},
        }),
        200,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'set-auth-token': 'token-1',
        },
      );
    });
    await controller.login(email: 'sari@example.com', password: 'rahasia123');
    final userId = controller.account!.id;

    expect(await controller.addCustomReminder(label: 'Minum air', time: '09:00'), isTrue);
    var list = await db.getCustomReminders(userId);
    expect(list.single.label, 'Minum air');
    expect(list.single.enabled, isTrue);

    expect(
      await controller.updateCustomReminder(id: list.single.id, label: 'Minum air putih', enabled: false),
      isTrue,
    );
    list = await db.getCustomReminders(userId);
    expect(list.single.label, 'Minum air putih');
    expect(list.single.enabled, isFalse);

    await controller.deleteCustomReminder(list.single.id);
    expect(await db.getCustomReminders(userId), isEmpty);
  });

  test('logout menghapus sesi dan membatalkan notifikasi', () async {
    var allow = true;
    final controller = makeController((request) async {
      if (!allow) throw http.ClientException('offline');
      return http.Response(
        jsonEncode({
          'user': {'id': 'srv-1', 'name': 'Sari', 'email': 'sari@example.com'},
        }),
        200,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'set-auth-token': 'token-1',
        },
      );
    });
    await controller.login(email: 'sari@example.com', password: 'rahasia123');
    expect(controller.account, isNotNull);

    allow = false;
    await controller.logout();
    expect(controller.account, isNull);
    expect(store.value, isNull);
    expect(notifications.canceled, 1);
  });
}
