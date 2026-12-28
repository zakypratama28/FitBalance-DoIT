import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:path/path.dart' as p;
import 'package:seimbangku/data/database.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() {
    sqfliteFfiInit();
  });

  test('migrasi v1 ke v2 mempertahankan akun lokal lama dan mengadopsinya saat login server', () async {
    final dir = Directory.systemTemp.createTempSync('seimbangku_migration_');
    addTearDown(() => dir.deleteSync(recursive: true));
    final path = p.join(dir.path, 'legacy.db');

    final legacy = await databaseFactoryFfiNoIsolate.openDatabase(
      path,
      options: OpenDatabaseOptions(
        version: 1,
        onCreate: (db, version) async {
          await db.execute('''
            CREATE TABLE users (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              name TEXT NOT NULL,
              password_hash TEXT NOT NULL,
              salt TEXT NOT NULL,
              password_iterations INTEGER NOT NULL,
              created_at TEXT NOT NULL
            )
          ''');
          await db.execute('''
            INSERT INTO users (name, password_hash, salt, password_iterations, created_at)
            VALUES ('Akun Lama', 'hash', 'salt', 1000, '2026-01-01T00:00:00.000Z')
          ''');
        },
      ),
    );
    await legacy.close();

    final db = await AppDatabase.open(path: path, factory: databaseFactoryFfiNoIsolate);
    addTearDown(db.close);

    final before = await db.getAccountById(1);
    expect(before?.name, 'Akun Lama');
    expect(before?.serverUserId, isNull);

    final adopted = await db.getOrCreateLocalUser(
      serverUserId: 'srv-baru',
      name: 'Nama Server',
      email: 'baru@example.com',
    );
    expect(adopted.id, 1);
    expect(adopted.name, 'Nama Server');
    expect(adopted.email, 'baru@example.com');
    expect(adopted.serverUserId, 'srv-baru');

    final other = await db.getOrCreateLocalUser(
      serverUserId: 'srv-lain',
      name: 'Akun Lain',
      email: 'lain@example.com',
    );
    expect(other.id, isNot(1));

    // Tabel pengingat pribadi ikut dibuat oleh migrasi v3.
    final custom = await db.addCustomReminder(userId: adopted.id, label: 'Minum air', time: '09:00');
    expect((await db.getCustomReminders(adopted.id)).single.label, custom.label);
  });
}
