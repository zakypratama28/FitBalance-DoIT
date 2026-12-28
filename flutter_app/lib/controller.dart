import 'package:material_ui/material_ui.dart';

import 'core/models.dart';
import 'data/database.dart';
import 'services/auth.dart';
import 'services/notifications.dart';

class AppController extends ChangeNotifier {
  AppController({required this.db, required this.auth, required this.notifications});

  final AppDatabase db;
  final AuthService auth;
  final NotificationService notifications;

  bool bootstrapped = false;
  String? bootError;
  UserAccount? account;
  int profileVersion = 0;

  Future<void> bootstrap() async {
    try {
      await notifications.init();
    } catch (_) {
      // Notifikasi gagal disiapkan tidak boleh menghalangi akun lokal.
    }
    try {
      account = await auth.currentAccount();
      if (account != null) {
        try {
          await syncReminders();
        } catch (_) {
          // Jadwal bisa disinkronkan ulang saat pengguna membuka Pengingat.
        }
      }
    } catch (_) {
      bootError = 'Akun lokal belum bisa dimuat. Coba buka lagi, ya.';
    }
    bootstrapped = true;
    notifyListeners();
  }

  Future<String?> register(String name, String password) async {
    try {
      account = await auth.register(name, password);
      profileVersion++;
      notifyListeners();
      return null;
    } on ArgumentError catch (error) {
      final message = error.message;
      return message is String ? message : 'Data belum valid.';
    } on StateError catch (error) {
      return error.message;
    } catch (_) {
      return 'Akun belum bisa dibuat. Coba lagi, ya.';
    }
  }

  Future<String?> login(String password) async {
    try {
      final result = await auth.login(password);
      if (result == null) return 'Kata sandi belum cocok.';
      account = result;
      profileVersion++;
      try {
        await syncReminders();
      } catch (_) {
        // Login tetap berhasil walau penjadwalan notifikasi gagal.
      }
      notifyListeners();
      return null;
    } catch (_) {
      return 'Belum bisa masuk. Coba lagi, ya.';
    }
  }

  Future<void> logout() async {
    await auth.logout();
    account = null;
    notifyListeners();
  }

  Future<void> deleteAccount() async {
    final current = account;
    if (current == null) return;
    try {
      await notifications.cancelAll();
    } catch (_) {
      // Penghapusan akun tetap harus jalan meski plugin notifikasi bermasalah.
    }
    await auth.deleteAccount(current);
    account = null;
    profileVersion++;
    notifyListeners();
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
    await notifications.syncReminders(reminders);
  }

  Future<bool> saveReminders(List<ReminderSetting> settings) async {
    final current = account;
    if (current == null) return true;
    await db.saveReminders(current.id, settings);
    var granted = true;
    if (settings.any((setting) => setting.enabled)) {
      try {
        granted = await notifications.requestPermission();
      } catch (_) {
        granted = true;
      }
    }
    try {
      await notifications.syncReminders(settings);
    } catch (_) {
      // Jadwal sudah tersimpan di database; coba lagi saat aplikasi dibuka.
    }
    return granted;
  }
}
