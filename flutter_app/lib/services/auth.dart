import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../core/models.dart';
import '../core/validation.dart';
import '../data/database.dart';

const int kPasswordIterations = 100000;
const String _sessionKey = 'seimbangku_session_user';

abstract class SessionStore {
  Future<int?> readUserId();
  Future<void> writeUserId(int userId);
  Future<void> clear();
}

class SecureSessionStore implements SessionStore {
  const SecureSessionStore([this._storage = const FlutterSecureStorage()]);

  final FlutterSecureStorage _storage;

  @override
  Future<int?> readUserId() async {
    final raw = await _storage.read(key: _sessionKey);
    return raw == null ? null : int.tryParse(raw);
  }

  @override
  Future<void> writeUserId(int userId) => _storage.write(key: _sessionKey, value: userId.toString());

  @override
  Future<void> clear() => _storage.delete(key: _sessionKey);
}

String generateSalt() {
  final random = Random.secure();
  final bytes = List<int>.generate(16, (_) => random.nextInt(256));
  return base64Encode(bytes);
}

/// PBKDF2-HMAC-SHA256, satu blok (32 byte) sudah cukup untuk hash kata sandi.
String hashPassword(String password, String saltBase64, int iterations) {
  final hmac = Hmac(sha256, utf8.encode(password));
  final salt = base64Decode(saltBase64);
  var block = hmac.convert([...salt, 0, 0, 0, 1]).bytes;
  final result = Uint8List.fromList(block);
  for (var i = 1; i < iterations; i++) {
    block = hmac.convert(block).bytes;
    for (var j = 0; j < result.length; j++) {
      result[j] ^= block[j];
    }
  }
  return base64Encode(result);
}

bool constantTimeEquals(String a, String b) {
  final left = utf8.encode(a);
  final right = utf8.encode(b);
  var diff = left.length ^ right.length;
  final length = min(left.length, right.length);
  for (var i = 0; i < length; i++) {
    diff |= left[i] ^ right[i];
  }
  return diff == 0;
}

bool verifyPassword({
  required String password,
  required String expectedHash,
  required String saltBase64,
  required int iterations,
}) {
  final actual = hashPassword(password, saltBase64, iterations);
  return constantTimeEquals(actual, expectedHash);
}

class AuthService {
  AuthService(this.db, this.session);

  final AppDatabase db;
  final SessionStore session;

  Future<bool> hasAccount() async => (await db.getFirstAccount()) != null;

  Future<UserAccount?> currentAccount() async {
    final userId = await session.readUserId();
    if (userId == null) return null;
    final account = await db.getAccountById(userId);
    if (account == null) await session.clear();
    return account;
  }

  Future<UserAccount> register(String name, String password) async {
    final nameError = validateDisplayName(name);
    if (nameError != null) throw ArgumentError(nameError);
    final passwordError = validatePassword(password);
    if (passwordError != null) throw ArgumentError(passwordError);
    if (await hasAccount()) throw StateError('Akun lokal sudah ada di perangkat ini');

    final salt = generateSalt();
    final account = await db.insertAccount(
      name: name.trim(),
      passwordHash: hashPassword(password, salt, kPasswordIterations),
      salt: salt,
      iterations: kPasswordIterations,
    );
    await session.writeUserId(account.id);
    return account;
  }

  Future<UserAccount?> login(String password) async {
    final account = await db.getFirstAccount();
    if (account == null) return null;
    final secret = await db.getAccountSecret(account.id);
    if (secret == null) return null;

    final ok = verifyPassword(
      password: password,
      expectedHash: secret['password_hash'] as String,
      saltBase64: secret['salt'] as String,
      iterations: secret['password_iterations'] as int,
    );
    if (!ok) {
      // Perlambat percobaan berulang pada perangkat yang sama.
      await Future<void>.delayed(const Duration(milliseconds: 350));
      return null;
    }
    await session.writeUserId(account.id);
    return account;
  }

  Future<void> logout() => session.clear();

  Future<void> deleteAccount(UserAccount account) async {
    await db.deleteAccount(account.id);
    await session.clear();
  }
}
