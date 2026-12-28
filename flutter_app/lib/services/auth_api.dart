import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;

import '../config.dart';

class ServerUser {
  const ServerUser({required this.id, required this.name, required this.email});

  final String id;
  final String name;
  final String email;
}

class ServerAuthResult {
  const ServerAuthResult({required this.token, required this.user});

  final String token;
  final ServerUser user;
}

class AuthApiException implements Exception {
  const AuthApiException(this.message, {this.statusCode, this.isNetwork = false});

  final String message;
  final int? statusCode;
  final bool isNetwork;

  @override
  String toString() => message;
}

class AuthApi {
  AuthApi({String baseUrl = kApiBaseUrl, http.Client? client})
      : _baseUrl = baseUrl.replaceAll(RegExp(r'/+$'), ''),
        _client = client ?? http.Client();

  final String _baseUrl;
  final http.Client _client;
  static const _timeout = Duration(seconds: 15);

  Future<ServerAuthResult> signUp({
    required String name,
    required String email,
    required String password,
  }) async {
    final response = await _request(() => _client.post(
          Uri.parse('$_baseUrl/api/auth/sign-up/email'),
          headers: _jsonHeaders,
          body: jsonEncode({'name': name.trim(), 'email': email.trim(), 'password': password}),
        ));
    if (response.statusCode == 200 || response.statusCode == 201) {
      return _parseAuth(response, fallback: 'Pendaftaran belum berhasil. Cek datamu atau pakai email lain.');
    }
    if (response.statusCode == 429) {
      throw const AuthApiException('Terlalu banyak percobaan. Tunggu sebentar, ya.', statusCode: 429);
    }
    if (response.statusCode == 422 || response.statusCode == 400) {
      final text = response.body.toLowerCase();
      if (text.contains('exist')) {
        throw AuthApiException('Email sudah terdaftar. Coba masuk.', statusCode: response.statusCode);
      }
      throw AuthApiException('Pendaftaran belum berhasil. Cek datamu atau pakai email lain.', statusCode: response.statusCode);
    }
    throw AuthApiException('Pendaftaran belum berhasil. Coba lagi, ya.', statusCode: response.statusCode);
  }

  Future<ServerAuthResult> signIn({required String email, required String password}) async {
    final response = await _request(() => _client.post(
          Uri.parse('$_baseUrl/api/auth/sign-in/email'),
          headers: _jsonHeaders,
          body: jsonEncode({'email': email.trim(), 'password': password}),
        ));
    if (response.statusCode == 200) {
      return _parseAuth(response, fallback: 'Email atau kata sandi belum cocok.');
    }
    if (response.statusCode == 429) {
      throw const AuthApiException('Terlalu banyak percobaan. Tunggu sebentar, ya.', statusCode: 429);
    }
    if (response.statusCode == 400 || response.statusCode == 401 || response.statusCode == 403) {
      throw AuthApiException('Email atau kata sandi belum cocok.', statusCode: response.statusCode);
    }
    throw AuthApiException('Belum bisa masuk. Coba lagi, ya.', statusCode: response.statusCode);
  }

  /// Mengembalikan null jika sesi sudah tidak berlaku (401 / body kosong).
  Future<ServerUser?> getSession(String token) async {
    final response = await _request(() => _client.get(
          Uri.parse('$_baseUrl/api/auth/get-session'),
          headers: {'authorization': 'Bearer $token'},
        ));
    if (response.statusCode == 401) return null;
    if (response.statusCode != 200) {
      throw AuthApiException('Server belum bisa dihubungi.', statusCode: response.statusCode);
    }
    final data = _decodeJson(response.body);
    if (data == null) return null;
    final user = data['user'];
    if (user is! Map) return null;
    return _parseUser(user);
  }

  Future<void> signOut(String token) async {
    await _request(() => _client.post(
          Uri.parse('$_baseUrl/api/auth/sign-out'),
          headers: {
            'authorization': 'Bearer $token',
            'content-type': 'application/json',
          },
          body: '{}',
        ));
  }

  Future<void> deleteAccount(String token, String password) async {
    final response = await _request(() => _client.delete(
          Uri.parse('$_baseUrl/api/account'),
          headers: {
            'authorization': 'Bearer $token',
            'content-type': 'application/json',
          },
          body: jsonEncode({'password': password}),
        ));
    if (response.statusCode == 200) return;
    if (response.statusCode == 400) {
      throw AuthApiException('Kata sandi belum cocok.', statusCode: 400);
    }
    if (response.statusCode == 401) {
      throw const AuthApiException('Sesi sudah berakhir. Masuk lagi, ya.', statusCode: 401);
    }
    if (response.statusCode == 429) {
      throw const AuthApiException('Terlalu banyak percobaan. Tunggu sebentar, ya.', statusCode: 429);
    }
    throw AuthApiException('Akun belum bisa dihapus. Coba lagi, ya.', statusCode: response.statusCode);
  }

  static const _jsonHeaders = {'content-type': 'application/json'};

  Future<http.Response> _request(Future<http.Response> Function() send) async {
    try {
      return await send().timeout(_timeout);
    } on TimeoutException {
      throw const AuthApiException('Server terlalu lama merespons. Coba lagi, ya.', isNetwork: true);
    } on SocketException {
      throw const AuthApiException('Tidak bisa terhubung ke server. Periksa internetmu, ya.', isNetwork: true);
    } on http.ClientException {
      throw const AuthApiException('Tidak bisa terhubung ke server. Periksa internetmu, ya.', isNetwork: true);
    } on HandshakeException {
      throw const AuthApiException('Sambungan ke server tidak aman. Coba lagi, ya.', isNetwork: true);
    }
  }

  ServerAuthResult _parseAuth(http.Response response, {required String fallback}) {
    final data = _decodeJson(response.body);
    final user = data?['user'];
    final token = response.headers['set-auth-token'] ?? data?['token'];
    if (data == null || user is! Map || token is! String || token.isEmpty) {
      throw AuthApiException(fallback, statusCode: response.statusCode);
    }
    return ServerAuthResult(token: token, user: _parseUser(user));
  }

  ServerUser _parseUser(Map<dynamic, dynamic> user) {
    final id = user['id'];
    final name = user['name'];
    final email = user['email'];
    if (id is! String || name is! String || email is! String) {
      throw const AuthApiException('Respons server tidak dikenali.');
    }
    return ServerUser(id: id, name: name, email: email);
  }

  static Map<String, dynamic>? _decodeJson(String body) {
    try {
      final decoded = jsonDecode(body);
      return decoded is Map<String, dynamic> ? decoded : null;
    } catch (_) {
      return null;
    }
  }
}
