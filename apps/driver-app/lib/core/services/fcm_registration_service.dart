import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

/// Initializes Firebase Messaging on Android/iOS and registers the FCM device token
/// with the Kid T backend (`POST /api/v1/notifications/devices`).
/// Safely no-ops on Web and during widget tests without Firebase configuration.
class FcmRegistrationService {
  static bool _initialized = false;
  static bool _listenerAttached = false;

  static Future<void> initializeAndRegister(KidTApiClient apiClient) async {
    if (kIsWeb) return;
    if (defaultTargetPlatform != TargetPlatform.android &&
        defaultTargetPlatform != TargetPlatform.iOS) {
      return;
    }

    try {
      if (!_initialized) {
        await Firebase.initializeApp();
        _initialized = true;
      }

      final messaging = FirebaseMessaging.instance;
      await messaging.requestPermission(
        alert: true,
        badge: true,
        sound: true,
      );

      final platform =
          defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android';
      final token = await messaging.getToken();
      if (token != null && token.isNotEmpty) {
        await apiClient
            .registerDeviceToken(token: token, platform: platform)
            .catchError((_) {});
      }

      if (!_listenerAttached) {
        _listenerAttached = true;
        messaging.onTokenRefresh.listen((newToken) {
          if (newToken.isNotEmpty) {
            apiClient
                .registerDeviceToken(token: newToken, platform: platform)
                .catchError((_) {});
          }
        });
      }
    } catch (e) {
      debugPrint('FCM initialization skipped: $e');
    }
  }
}
