import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../data/database.dart';
import 'auth_api.dart';

class StoredSession {
  const StoredSession({
    required this.token,
    required this.serverUserId,
    required this.name,
    required this.email,
    required this.localUserId,
  });

  final String token;
  final String serverUserId;
  final String name;
  final String email;
  final int localUserId;

  StoredSession copyWith({String? name, String? email, int? localUserId}) => StoredSession(
        token: token,
        serverUserId: serverUserId,
        name: name ?? this.name,
        email: email ?? this.email,
        localUserId: localUserId ?? this.localUserId,
      );

  Map<String, Object?> toJson() => {
        'token': token,
        'serverUserId': serverUserId,
        'name': name,
        'email': email,
        'localUserId': localUserId,
      };

  static StoredSession? fromJson(String raw) {
    try {
      final data = jsonDecode(raw);
      if (data is! Map<String, dynamic>) return null;
      final token = data['token'];
      final serverUserId = data['serverUserId'];
      final name = data['name'];
      final email = data['email'];
      final localUserId = data['localUserId'];
      if (token is! String ||
          serverUserId is! String ||
          name is! String ||
          email is! String ||
          localUserId is! int) {
        return null;
      }
      return StoredSession(
        token: token,
        serverUserId: serverUserId,
        name: name,
        email: email,
        localUserId: localUserId,
      );
    } catch (_) {
      return null;
    }
  }
}

abstract class SessionStore {
  Future<StoredSession?> read();
  Future<void> write(StoredSession session);
  Future<void> clear();
}

class SecureSessionStore implements SessionStore {
  const SecureSessionStore([this._storage = const FlutterSecureStorage()]);

  static const _key = 'seimbangku_session_v2';
  final FlutterSecureStorage _storage;

  @override
  Future<StoredSession?> read() async {
    final raw = await _storage.read(key: _key);
    return raw == null ? null : StoredSession.fromJson(raw);
  }

  @override
  Future<void> write(StoredSession session) => _storage.write(key: _key, value: jsonEncode(session.toJson()));

  @override
  Future<void> clear() => _storage.delete(key: _key);
}

class AuthService {
  AuthService({required this.db, required this.api, required this.session});

  final AppDatabase db;
  final AuthApi api;
  final SessionStore session;

  Future<StoredSession?> currentSession() => session.read();

  Future<StoredSession> register({
    required String name,
    required String email,
    required String password,
  }) async {
    final result = await api.signUp(name: name, email: email, password: password);
    return _persist(result);
  }

  Future<StoredSession> login({required String email, required String password}) async {
    final result = await api.signIn(email: email, password: password);
    return _persist(result);
  }

  Future<StoredSession> _persist(ServerAuthResult result) async {
    final localUser = await db.getOrCreateLocalUser(
      serverUserId: result.user.id,
      name: result.user.name,
      email: result.user.email,
    );
    final stored = StoredSession(
      token: result.token,
      serverUserId: result.user.id,
      name: result.user.name,
      email: result.user.email,
      localUserId: localUser.id,
    );
    await session.write(stored);
    return stored;
  }

  /// Verifikasi sesi ke server. Saat offline/gagal jaringan, sesi cache dipertahankan.
  Future<StoredSession?> refresh(StoredSession current) async {
    try {
      final user = await api.getSession(current.token);
      if (user == null) {
        await session.clear();
        return null;
      }
      final localUser = await db.getOrCreateLocalUser(
        serverUserId: user.id,
        name: user.name,
        email: user.email,
      );
      final updated = current.copyWith(name: user.name, email: user.email, localUserId: localUser.id);
      await session.write(updated);
      return updated;
    } on AuthApiException catch (error) {
      if (error.statusCode == 401) {
        await session.clear();
        return null;
      }
      return current;
    } catch (_) {
      return current;
    }
  }

  Future<void> logout(StoredSession current) async {
    try {
      await api.signOut(current.token);
    } catch (_) {
      // Logout lokal tetap jalan walau server tidak bisa dihubungi.
    }
    await session.clear();
  }

  Future<void> deleteAccount(StoredSession current, String password) async {
    await api.deleteAccount(current.token, password);
    await db.deleteAccount(current.localUserId);
    await session.clear();
  }
}
