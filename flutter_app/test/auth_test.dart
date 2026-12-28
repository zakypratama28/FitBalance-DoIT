import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:seimbangku/data/database.dart';
import 'package:seimbangku/services/auth.dart';
import 'package:seimbangku/services/auth_api.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

class MemorySessionStore implements SessionStore {
  StoredSession? value;
  int writes = 0;
  int clears = 0;

  @override
  Future<StoredSession?> read() async => value;

  @override
  Future<void> write(StoredSession session) async {
    value = session;
    writes++;
  }

  @override
  Future<void> clear() async {
    value = null;
    clears++;
  }
}

http.Response jsonResponse(Object body, {int status = 200, Map<String, String> headers = const {}}) =>
    http.Response(jsonEncode(body), status, headers: {'content-type': 'application/json; charset=utf-8', ...headers});

AuthApi apiWith(Future<http.Response> Function(http.Request request) handler) =>
    AuthApi(baseUrl: 'https://api.test', client: MockClient(handler));

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    sqfliteFfiInit();
  });

  group('AuthApi', () {
    test('daftar: memanggil endpoint benar, membaca token dan user', () async {
      late http.Request captured;
      final api = apiWith((request) async {
        captured = request;
        return jsonResponse(
          {
            'user': {'id': 'srv-1', 'name': 'Sari', 'email': 'sari@example.com'},
          },
          headers: {'set-auth-token': 'token-abc'},
        );
      });
      final result = await api.signUp(name: 'Sari', email: 'sari@example.com', password: 'rahasia123');
      expect(result.token, 'token-abc');
      expect(result.user.id, 'srv-1');
      expect(result.user.email, 'sari@example.com');
      expect(captured.method, 'POST');
      expect(captured.url.toString(), 'https://api.test/api/auth/sign-up/email');
      expect(jsonDecode(captured.body), {
        'name': 'Sari',
        'email': 'sari@example.com',
        'password': 'rahasia123',
      });
    });

    test('daftar: email sudah terdaftar dan validasi gagal', () async {
      final exists = apiWith((_) async => http.Response('{"message":"User already exists"}', 422));
      await expectLater(
        exists.signUp(name: 'Sari', email: 'sari@example.com', password: 'rahasia123'),
        throwsA(isA<AuthApiException>().having((e) => e.message, 'message', contains('sudah terdaftar'))),
      );
      final invalid = apiWith((_) async => http.Response('{"message":"Invalid"}', 400));
      await expectLater(
        invalid.signUp(name: 'Sari', email: 'sari@example.com', password: 'rahasia123'),
        throwsA(isA<AuthApiException>()),
      );
    });

    test('masuk: sukses membaca set-auth-token, salah sandi 401, rate limit 429', () async {
      final api = apiWith((request) async => jsonResponse(
            {
              'user': {'id': 'srv-1', 'name': 'Sari', 'email': 'sari@example.com'},
            },
            headers: {'set-auth-token': 'token-login'},
          ));
      final ok = await api.signIn(email: 'sari@example.com', password: 'rahasia123');
      expect(ok.token, 'token-login');

      final wrong = apiWith((_) async => http.Response('{"message":"Invalid"}', 401));
      await expectLater(
        wrong.signIn(email: 'sari@example.com', password: 'salah12345'),
        throwsA(isA<AuthApiException>()
            .having((e) => e.message, 'message', 'Email atau kata sandi belum cocok.')
            .having((e) => e.statusCode, 'statusCode', 401)),
      );

      final limited = apiWith((_) async => http.Response('{}', 429));
      await expectLater(
        limited.signIn(email: 'sari@example.com', password: 'rahasia123'),
        throwsA(isA<AuthApiException>().having((e) => e.message, 'message', contains('Terlalu banyak'))),
      );
    });

    test('gangguan jaringan dipetakan ke pesan ramah', () async {
      final api = apiWith((_) async => throw http.ClientException('connection refused'));
      await expectLater(
        api.signIn(email: 'sari@example.com', password: 'rahasia123'),
        throwsA(isA<AuthApiException>()
            .having((e) => e.isNetwork, 'isNetwork', isTrue)
            .having((e) => e.message, 'message', contains('Tidak bisa terhubung'))),
      );
    });

    test('get-session memakai Authorization Bearer dan menangani sesi kosong', () async {
      late http.Request captured;
      final api = apiWith((request) async {
        captured = request;
        return jsonResponse({
          'user': {'id': 'srv-1', 'name': 'Sari Baru', 'email': 'sari@example.com'},
        });
      });
      final user = await api.getSession('token-abc');
      expect(user!.name, 'Sari Baru');
      expect(captured.headers['authorization'], 'Bearer token-abc');
      expect(captured.url.path, '/api/auth/get-session');

      final empty = apiWith((_) async => http.Response('null', 200));
      expect(await empty.getSession('token-abc'), isNull);
      final expired = apiWith((_) async => http.Response('{}', 401));
      expect(await expired.getSession('token-abc'), isNull);
    });

    test('sign-out dan hapus akun mengirim bearer; salah sandi 400', () async {
      late http.Request captured;
      final api = apiWith((request) async {
        captured = request;
        return jsonResponse({'success': true});
      });
      await api.signOut('token-abc');
      expect(captured.method, 'POST');
      expect(captured.url.path, '/api/auth/sign-out');
      expect(captured.headers['authorization'], 'Bearer token-abc');

      await api.deleteAccount('token-abc', 'rahasia123');
      expect(captured.method, 'DELETE');
      expect(captured.url.path, '/api/account');
      expect(captured.headers['authorization'], 'Bearer token-abc');
      expect(jsonDecode(captured.body), {'password': 'rahasia123'});

      final wrong = apiWith((_) async => http.Response('{"error":"delete_failed"}', 400));
      await expectLater(
        wrong.deleteAccount('token-abc', 'salah12345'),
        throwsA(isA<AuthApiException>().having((e) => e.message, 'message', 'Kata sandi belum cocok.')),
      );
    });
  });

  group('AuthService', () {
    late AppDatabase db;
    late MemorySessionStore sessionStore;

    setUp(() async {
      db = await AppDatabase.open(path: inMemoryDatabasePath, factory: databaseFactoryFfiNoIsolate);
      sessionStore = MemorySessionStore();
    });

    tearDown(() async {
      await db.close();
    });

    AuthService serviceWith(Future<http.Response> Function(http.Request) handler) =>
        AuthService(db: db, api: apiWith(handler), session: sessionStore);

    test('daftar membuat wadah data lokal dan menyimpan sesi', () async {
      final service = serviceWith((request) async {
        if (request.url.path == '/api/auth/sign-up/email') {
          return jsonResponse(
            {
              'user': {'id': 'srv-1', 'name': 'Sari', 'email': 'sari@example.com'},
            },
            headers: {'set-auth-token': 'token-1'},
          );
        }
        return http.Response('{}', 404);
      });
      final stored = await service.register(name: 'Sari', email: 'sari@example.com', password: 'rahasia123');
      expect(stored.token, 'token-1');
      expect(stored.localUserId, greaterThan(0));
      expect(sessionStore.value?.token, 'token-1');
      final account = await db.getAccountById(stored.localUserId);
      expect(account?.name, 'Sari');
      expect(account?.email, 'sari@example.com');
      expect(account?.serverUserId, 'srv-1');
    });

    test('login memakai ulang wadah lokal untuk akun server sama, akun lain dapat wadah baru', () async {
      final service = serviceWith((request) async {
        final email = (jsonDecode(request.body) as Map)['email'];
        if (email == 'sari@example.com') {
          return jsonResponse(
            {
              'user': {'id': 'srv-1', 'name': 'Sari', 'email': 'sari@example.com'},
            },
            headers: {'set-auth-token': 'token-sari'},
          );
        }
        return jsonResponse(
          {
            'user': {'id': 'srv-2', 'name': 'Budi', 'email': 'budi@example.com'},
          },
          headers: {'set-auth-token': 'token-budi'},
        );
      });

      final first = await service.login(email: 'sari@example.com', password: 'rahasia123');
      final again = await service.login(email: 'sari@example.com', password: 'rahasia123');
      expect(again.localUserId, first.localUserId);
      final other = await service.login(email: 'budi@example.com', password: 'rahasia123');
      expect(other.localUserId, isNot(first.localUserId));
      expect(sessionStore.value?.email, 'budi@example.com');
    });

    test('refresh: 401 menghapus sesi, offline mempertahankan sesi cache', () async {
      var mode = 'ok';
      final service = serviceWith((_) async {
        if (mode == 'ok') {
          return jsonResponse({
            'user': {'id': 'srv-1', 'name': 'Sari Diperbarui', 'email': 'sari@example.com'},
          });
        }
        if (mode == 'expired') return http.Response('{}', 401);
        throw http.ClientException('offline');
      });

      const current = StoredSession(
        token: 'token-1',
        serverUserId: 'srv-1',
        name: 'Sari',
        email: 'sari@example.com',
        localUserId: 1,
      );
      await db.getOrCreateLocalUser(serverUserId: 'srv-1', name: 'Sari', email: 'sari@example.com');
      final refreshed = await service.refresh(current);
      expect(refreshed?.name, 'Sari Diperbarui');
      expect((await db.getAccountById(refreshed!.localUserId))?.name, 'Sari Diperbarui');

      mode = 'offline';
      final cached = await service.refresh(refreshed);
      expect(cached?.token, 'token-1');

      mode = 'expired';
      await sessionStore.write(refreshed);
      final expired = await service.refresh(refreshed);
      expect(expired, isNull);
      expect(sessionStore.value, isNull);
    });

    test('logout menghapus sesi walau server tidak bisa dihubungi', () async {
      final offline = serviceWith((_) async => throw http.ClientException('offline'));
      await sessionStore.write(const StoredSession(
        token: 'token-1',
        serverUserId: 'srv-1',
        name: 'Sari',
        email: 'sari@example.com',
        localUserId: 1,
      ));
      await offline.logout(sessionStore.value!);
      expect(sessionStore.value, isNull);
    });

    test('hapus akun: gagal sandi tidak menghapus data; sukses menghapus akun lokal dan sesi', () async {
      var allow = false;
      final service = serviceWith((request) async {
        if (!allow) return http.Response('{"error":"delete_failed"}', 400);
        return jsonResponse({'success': true});
      });
      final account = await db.getOrCreateLocalUser(serverUserId: 'srv-1', name: 'Sari', email: 'sari@example.com');
      await db.saveReminders(account.id, const []);
      const current = StoredSession(
        token: 'token-1',
        serverUserId: 'srv-1',
        name: 'Sari',
        email: 'sari@example.com',
        localUserId: 1,
      );
      await sessionStore.write(current);

      await expectLater(service.deleteAccount(current, 'salah12345'), throwsA(isA<AuthApiException>()));
      expect(await db.getAccountById(account.id), isNotNull);
      expect(sessionStore.value, isNotNull);

      allow = true;
      await service.deleteAccount(current, 'rahasia123');
      expect(await db.getAccountById(account.id), isNull);
      expect(sessionStore.value, isNull);
    });
  });
}
