import 'dart:async';

import 'package:material_ui/material_ui.dart';

import 'core/models.dart';
import 'core/validation.dart';
import 'data/database.dart';
import 'services/auth.dart';
import 'services/auth_api.dart';
import 'services/catalog_sync.dart';
import 'services/notifications.dart';

class AppController extends ChangeNotifier {
  AppController({
    required this.db,
    required this.auth,
    required this.notifications,
    CatalogSyncService? catalogSync,
  }) : catalogSync = catalogSync ?? CatalogSyncService();

  final AppDatabase db;
  final AuthService auth;
  final NotificationService notifications;
  final CatalogSyncService catalogSync;

  bool bootstrapped = false;
  String? bootError;
  UserAccount? account;
  int profileVersion = 0;
  StoredSession? _session;

  Future<void> bootstrap() async {
    try {
      await notifications.init();
    } catch (_) {
      // Notifikasi gagal disiapkan tidak boleh menghalangi akun.
    }
    try {
      final stored = await auth.currentSession();
      if (stored != null) {
        _session = stored;
        account = UserAccount(
          id: stored.localUserId,
          name: stored.name,
          email: stored.email,
          serverUserId: stored.serverUserId,
        );
      }
    } catch (_) {
      bootError = 'Sesi lokal belum bisa dimuat. Coba buka lagi, ya.';
    }
    bootstrapped = true;
    notifyListeners();
    if (_session != null) {
      unawaited(_refreshSessionAndCatalog());
    } else {
      unawaited(catalogSync.sync(db));
    }
  }

  void _setSession(StoredSession session) {
    _session = session;
    account = UserAccount(
      id: session.localUserId,
      name: session.name,
      email: session.email,
      serverUserId: session.serverUserId,
    );
  }

  Future<void> _refreshSessionAndCatalog() async {
    final stored = _session;
    if (stored == null) return;
    try {
      final refreshed = await auth.refresh(stored);
      if (refreshed == null) {
        if (_session?.token == stored.token) {
          _session = null;
          account = null;
          profileVersion++;
          notifyListeners();
        }
        return;
      }
      if (refreshed.name != stored.name ||
          refreshed.email != stored.email ||
          refreshed.localUserId != stored.localUserId) {
        _setSession(refreshed);
        notifyListeners();
      }
    } catch (_) {
      // Gagal jaringan/server: tetap pakai sesi cache.
    }
    await catalogSync.sync(db);
  }

  Future<String?> register({
    required String name,
    required String email,
    required String password,
  }) async {
    final nameError = validateDisplayName(name);
    if (nameError != null) return nameError;
    final emailError = validateEmail(email);
    if (emailError != null) return emailError;
    final passwordError = validatePassword(password);
    if (passwordError != null) return passwordError;

    try {
      final stored = await auth.register(name: name, email: email, password: password);
      _setSession(stored);
      profileVersion++;
      try {
        await syncReminders();
      } catch (_) {
        // Penjadwalan notifikasi boleh dicoba lagi nanti.
      }
      unawaited(catalogSync.sync(db));
      notifyListeners();
      return null;
    } on AuthApiException catch (error) {
      return error.message;
    } catch (_) {
      return 'Akun belum bisa dibuat. Coba lagi, ya.';
    }
  }

  Future<String?> login({required String email, required String password}) async {
    final emailError = validateEmail(email);
    if (emailError != null) return emailError;
    if (password.isEmpty) return 'Kata sandi wajib diisi.';

    try {
      final stored = await auth.login(email: email, password: password);
      _setSession(stored);
      profileVersion++;
      try {
        await syncReminders();
      } catch (_) {
        // Login tetap berhasil walau penjadwalan notifikasi gagal.
      }
      unawaited(catalogSync.sync(db));
      notifyListeners();
      return null;
    } on AuthApiException catch (error) {
      return error.message;
    } catch (_) {
      return 'Belum bisa masuk. Coba lagi, ya.';
    }
  }

  Future<void> logout() async {
    final current = _session;
    _session = null;
    account = null;
    if (current != null) await auth.logout(current);
    try {
      await notifications.cancelAll();
    } catch (_) {
      // Abaikan kegagalan plugin notifikasi saat keluar.
    }
    notifyListeners();
  }

  Future<String?> deleteAccount(String password) async {
    final current = _session;
    if (current == null) return 'Sesi tidak ditemukan. Masuk lagi, ya.';
    if (password.isEmpty) return 'Kata sandi wajib diisi.';
    try {
      await auth.deleteAccount(current, password);
    } on AuthApiException catch (error) {
      return error.message;
    } catch (_) {
      return 'Akun belum bisa dihapus. Coba lagi, ya.';
    }
    _session = null;
    account = null;
    profileVersion++;
    try {
      await notifications.cancelAll();
    } catch (_) {
      // Data lokal sudah terhapus; notifikasi yatim akan dibersihkan saat install ulang.
    }
    notifyListeners();
    return null;
  }

  void completeOnboarding() {
    profileVersion++;
    notifyListeners();
  }

  /// Dipanggil setelah data pengguna berubah agar layar memuat ulang.
  void notifyDataChanged() => notifyListeners();

  Future<void> syncReminders() async {
    final current = account;
    if (current == null) return;
    final reminders = await db.getReminders(current.id);
    final custom = await db.getCustomReminders(current.id);
    await notifications.syncReminders(reminders, custom);
  }

  Future<bool> _requestPermissionIfNeeded(bool needed) async {
    if (!needed) return true;
    try {
      return await notifications.requestPermission();
    } catch (_) {
      return true;
    }
  }

  Future<void> _resyncNotifications() async {
    try {
      await syncReminders();
    } catch (_) {
      // Jadwal sudah tersimpan di database; coba lagi saat aplikasi dibuka.
    }
  }

  Future<bool> saveReminders(List<ReminderSetting> settings) async {
    final current = account;
    if (current == null) return true;
    await db.saveReminders(current.id, settings);
    final custom = await db.getCustomReminders(current.id);
    final granted = await _requestPermissionIfNeeded(
      settings.any((setting) => setting.enabled) || custom.any((reminder) => reminder.enabled),
    );
    await _resyncNotifications();
    return granted;
  }

  Future<bool> addCustomReminder({required String label, required String time}) async {
    final current = account;
    if (current == null) return true;
    await db.addCustomReminder(userId: current.id, label: label, time: time);
    final granted = await _requestPermissionIfNeeded(true);
    await _resyncNotifications();
    return granted;
  }

  Future<bool> updateCustomReminder({
    required int id,
    String? label,
    String? time,
    bool? enabled,
  }) async {
    final current = account;
    if (current == null) return true;
    final updated = await db.updateCustomReminder(
      userId: current.id,
      id: id,
      label: label,
      time: time,
      enabled: enabled,
    );
    if (updated == null) return true;
    final granted = await _requestPermissionIfNeeded(updated.enabled);
    await _resyncNotifications();
    return granted;
  }

  Future<void> deleteCustomReminder(int id) async {
    final current = account;
    if (current == null) return;
    await db.deleteCustomReminder(current.id, id);
    await _resyncNotifications();
  }
}
