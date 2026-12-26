import 'dart:async';
import 'dart:js_interop';
import 'dart:js_interop_unsafe';

import 'current_location_service.dart';

@JS('globalThis')
external JSObject get _globalThis;

/// Uses the browser Geolocation API (`navigator.geolocation.getCurrentPosition`)
/// without requiring additional web plugins.
Future<ParentGeoPoint?> fetchPlatformCurrentLocation() async {
  try {
    final navigator = _globalThis['navigator'];
    if (navigator == null || navigator.isUndefinedOrNull) return null;
    final geo = (navigator as JSObject)['geolocation'];
    if (geo == null || geo.isUndefinedOrNull) return null;

    final completer = Completer<ParentGeoPoint?>();
    final onSuccess = ((JSObject pos) {
      if (completer.isCompleted) return;
      try {
        final coords = pos['coords'] as JSObject?;
        final lat = (coords?['latitude'] as JSNumber?)?.toDartDouble;
        final lng = (coords?['longitude'] as JSNumber?)?.toDartDouble;
        if (lat != null && lng != null) {
          completer.complete(ParentGeoPoint(latitude: lat, longitude: lng));
        } else {
          completer.complete(null);
        }
      } catch (_) {
        completer.complete(null);
      }
    }).toJS;

    final onError = ((JSAny? _) {
      if (!completer.isCompleted) completer.complete(null);
    }).toJS;

    final options = JSObject()
      ..['enableHighAccuracy'] = true.toJS
      ..['timeout'] = 8000.toJS
      ..['maximumAge'] = 30000.toJS;

    (geo as JSObject).callMethodVarArgs<JSAny?>(
      'getCurrentPosition'.toJS,
      <JSAny?>[onSuccess, onError, options],
    );

    return await completer.future.timeout(
      const Duration(seconds: 9),
      onTimeout: () => null,
    );
  } catch (_) {
    return null;
  }
}
