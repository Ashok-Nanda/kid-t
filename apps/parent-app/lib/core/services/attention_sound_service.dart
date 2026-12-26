import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Plays a high-attention notification alert sound + vibration on Parent devices
/// when an Auto Driver requests manual pickup/drop confirmation without an ID scan.
class AttentionSoundService {
  static const MethodChannel _channel = MethodChannel('com.kidt/attention_sound');
  static bool _hasActivePlatformAlert = false;

  /// Optional override hook for widget/unit tests.
  static Future<void> Function()? testPlayHook;

  static Future<void> playAttentionAlert() async {
    if (testPlayHook != null) {
      await testPlayHook!();
      return;
    }
    try {
      await SystemSound.play(SystemSoundType.alert);
    } catch (_) {}
    try {
      await HapticFeedback.heavyImpact();
    } catch (_) {}
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      try {
        _hasActivePlatformAlert = true;
        await _channel.invokeMethod<void>('playAttentionAlert');
      } catch (_) {
        _hasActivePlatformAlert = false;
      }
    }
  }

  static Future<void> stopAttentionAlert() async {
    if (!_hasActivePlatformAlert) return;
    _hasActivePlatformAlert = false;
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      try {
        await _channel.invokeMethod<void>('stopAttentionAlert');
      } catch (_) {}
    }
  }
}
