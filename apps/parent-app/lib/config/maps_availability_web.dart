import 'dart:js_interop';
import 'dart:js_interop_unsafe';

@JS('globalThis')
external JSObject get _globalThis;

/// Checks at runtime on Flutter Web whether `window.google.maps` is loaded
/// before mounting `GoogleMap`, preventing JS interop crashes when no key is set.
bool get isGoogleMapsWebSdkReady {
  try {
    final google = _globalThis['google'];
    if (google == null || google.isUndefinedOrNull) return false;
    final maps = (google as JSObject)['maps'];
    return maps != null && !maps.isUndefinedOrNull;
  } catch (_) {
    return false;
  }
}
