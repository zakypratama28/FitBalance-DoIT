import 'package:flutter_test/flutter_test.dart';
import 'package:seimbangku/data/database.dart';
import 'package:seimbangku/services/auth.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

class MemorySessionStore implements SessionStore {
  int? userId;
  int writes = 0;
  int clears = 0;

  @override
  Future<int?> readUserId() async => userId;

  @override
  Future<void> writeUserId(int userId) async {
    this.userId = userId;
    writes++;
  }

  @override
  Future<void> clear() async {
    userId = null;
    clears++;
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    sqfliteFfiInit();
  });

  group('hash kata sandi', () {
    test('PBKDF2 deterministik dan beda salt beda hasil', () {
      final salt1 = generateSalt();
      final salt2 = generateSalt();
      expect(salt1, isNot(salt2));
      final hashA = hashPassword('rahasia123', salt1, 1000);
      final hashB = hashPassword('rahasia123', salt2, 1000);
      expect(hashA, isNot(hashB));
      expect(hashA, isNot(contains('rahasia123')));
      expect(hashPassword('rahasia123', salt1, 1000), hashA);
      expect(
        verifyPassword(password: 'rahasia123', expectedHash: hashA, saltBase64: salt1, iterations: 1000),
        isTrue,
      );
      expect(
        verifyPassword(password: 'salah12345', expectedHash: hashA, saltBase64: salt1, iterations: 1000),
        isFalse,
      );
    });

    test('perbandingan konstan-waktu', () {
      expect(constantTimeEquals('abc', 'abc'), isTrue);
      expect(constantTimeEquals('abc', 'abd'), isFalse);
      expect(constantTimeEquals('abc', 'ab'), isFalse);
    });
  });

  group('AuthService', () {
    late AppDatabase db;
    late MemorySessionStore session;
    late AuthService auth;

    setUp(() async {
      db = await AppDatabase.open(path: inMemoryDatabasePath, factory: databaseFactoryFfiNoIsolate);
      session = MemorySessionStore();
      auth = AuthService(db, session);
    });

    tearDown(() async {
      await db.close();
    });

    test('daftar, masuk, keluar, dan hapus akun lokal', () async {
      expect(await auth.hasAccount(), isFalse);
      await expectLater(auth.register('', 'rahasia123'), throwsArgumentError);
      await expectLater(auth.register('Sari', 'pendek'), throwsArgumentError);

      final account = await auth.register('Sari', 'rahasia123');
      expect(account.name, 'Sari');
      expect(session.userId, account.id);
      expect(await auth.hasAccount(), isTrue);

      final secret = await db.getAccountSecret(account.id);
      expect(secret!['password_hash'], isNot('rahasia123'));
      expect((secret['password_hash'] as String).length, greaterThan(20));
      expect(secret['password_iterations'], kPasswordIterations);

      expect(await auth.currentAccount(), isNotNull);
      expect(await auth.currentAccount(), isNotNull);
      expect((await auth.currentAccount())!.name, 'Sari');

      await expectLater(auth.register('Budi', 'rahasia456'), throwsStateError);

      await auth.logout();
      expect(session.userId, isNull);
      expect(await auth.currentAccount(), isNull);

      expect(await auth.login('salah12345'), isNull);
      expect(session.userId, isNull);

      final loggedIn = await auth.login('rahasia123');
      expect(loggedIn?.id, account.id);
      expect(session.userId, account.id);

      await auth.deleteAccount(account);
      expect(session.userId, isNull);
      expect(await db.getFirstAccount(), isNull);
      expect(await auth.hasAccount(), isFalse);
    });

    test('akun dihapus saat sesi menyimpan id yang sudah tidak ada', () async {
      final account = await auth.register('Sari', 'rahasia123');
      await db.deleteAccount(account.id);
      expect(await auth.currentAccount(), isNull);
      expect(session.userId, isNull);
    });
  });
}
