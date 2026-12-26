import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import 'attention_sound_service.dart';

/// Delivers real OS-level mobile push notifications on Android (via NotificationManager
/// MethodChannel) along with attention sound/vibration and an optional test hook.
class MobilePushNotificationService {
  static const MethodChannel _channel = MethodChannel('com.kidt/notifications');

  /// Optional test hook invoked whenever a push notification is dispatched.
  static Future<void> Function(int id, String title, String body)?
      testNotifyHook;

  static Future<void> requestPermission() async {
    if (kIsWeb || defaultTargetPlatform != TargetPlatform.android) return;
    unawaited(
      _channel.invokeMethod<void>('requestPermission').catchError((_) {}),
    );
  }

  static Future<void> showPushNotification({
    required int id,
    required String title,
    required String body,
    bool playAttentionSound = true,
  }) async {
    if (playAttentionSound) {
      await AttentionSoundService.playAttentionAlert();
    }
    if (testNotifyHook != null) {
      await testNotifyHook!(id, title, body);
      return;
    }
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      unawaited(
        _channel.invokeMethod<void>('showNotification', {
          'id': id,
          'title': title,
          'body': body,
        }).catchError((_) {}),
      );
    }
  }
}
