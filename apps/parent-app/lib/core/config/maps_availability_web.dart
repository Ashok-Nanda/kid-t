import 'dart:js_interop';
import 'dart:js_interop_unsafe';

@JS('globalThis')
external JSObject get _globalThis;

/// Checks at runtime on Flutter Web whether `window.google.maps.Map` is loaded
/// and authenticated before mounting `GoogleMap`, preventing JS interop crashes
/// or broken map frames on localhost / LAN IP.
bool get isGoogleMapsWebSdkReady {
  try {
    final authFailed = _globalThis['__KID_T_MAPS_AUTH_FAILED'];
    if (authFailed != null &&
        !authFailed.isUndefinedOrNull &&
        (authFailed as JSBoolean).toDart) {
      return false;
    }
    final google = _globalThis['google'];
    if (google == null || google.isUndefinedOrNull) return false;
    final maps = (google as JSObject)['maps'];
    if (maps == null || maps.isUndefinedOrNull) return false;
    final mapCtor = (maps as JSObject)['Map'];
    return mapCtor != null && !mapCtor.isUndefinedOrNull;
  } catch (_) {
    return false;
  }
}
