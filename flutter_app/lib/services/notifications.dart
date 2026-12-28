import 'dart:ui' show Color;

import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/data/latest.dart' as tzdata;
import 'package:timezone/timezone.dart' as tz;

import '../core/engine.dart';
import '../core/models.dart';

class NotificationService {
  NotificationService({FlutterLocalNotificationsPlugin? plugin})
      : _plugin = plugin ?? FlutterLocalNotificationsPlugin();

  final FlutterLocalNotificationsPlugin _plugin;
  bool _initialized = false;

  static const String channelId = 'pengingat';
  static const String channelName = 'Pengingat SeimbangKu';

  static const AndroidNotificationDetails _details = AndroidNotificationDetails(
    channelId,
    channelName,
    channelDescription: 'Pengingat makan dan timbang yang kamu aktifkan',
    importance: Importance.defaultImportance,
    priority: Priority.defaultPriority,
    icon: 'ic_stat_seimbangku',
    color: Color(0xFF12372A),
  );

  Future<void> init() async {
    if (_initialized) return;
    tzdata.initializeTimeZones();
    tz.setLocalLocation(tz.getLocation(detectTimeZoneName()));
    await _plugin.initialize(
      settings: const InitializationSettings(
        android: AndroidInitializationSettings('ic_stat_seimbangku'),
      ),
    );
    final android = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
    await android?.createNotificationChannel(
      const AndroidNotificationChannel(
        channelId,
        channelName,
        description: 'Pengingat makan dan timbang yang kamu aktifkan',
        importance: Importance.defaultImportance,
      ),
    );
    _initialized = true;
  }

  /// Panggil hanya dari aksi pengguna (mis. menekan Simpan jadwal).
  Future<bool> requestPermission() async {
    await init();
    final android = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
    final granted = await android?.requestNotificationsPermission();
    return granted ?? true;
  }

  Future<void> syncReminders(List<ReminderSetting> settings) async {
    await init();
    for (final setting in settings) {
      await _plugin.cancel(id: setting.kind.notificationId);
      if (setting.enabled) await _schedule(setting);
    }
  }

  Future<void> _schedule(ReminderSetting setting) async {
    final parts = setting.time.split(':');
    final hour = int.parse(parts[0]);
    final minute = int.parse(parts[1]);

    final now = tz.TZDateTime.now(tz.local);
    var scheduled = tz.TZDateTime(tz.local, now.year, now.month, now.day, hour, minute);

    if (setting.kind == ReminderKind.weighIn) {
      final daysUntilMonday = (DateTime.monday - now.weekday + 7) % 7;
      scheduled = scheduled.add(Duration(days: daysUntilMonday));
      if (!scheduled.isAfter(now)) scheduled = scheduled.add(const Duration(days: 7));
    } else if (!scheduled.isAfter(now)) {
      scheduled = scheduled.add(const Duration(days: 1));
    }

    await _plugin.zonedSchedule(
      id: setting.kind.notificationId,
      title: setting.kind.title,
      body: kReminderBody,
      scheduledDate: scheduled,
      notificationDetails: const NotificationDetails(android: _details),
      androidScheduleMode: AndroidScheduleMode.inexactAllowWhileIdle,
      matchDateTimeComponents: setting.kind == ReminderKind.weighIn
          ? DateTimeComponents.dayOfWeekAndTime
          : DateTimeComponents.time,
    );
  }

  Future<void> cancelAll() async {
    await init();
    await _plugin.cancelAll();
  }
}
