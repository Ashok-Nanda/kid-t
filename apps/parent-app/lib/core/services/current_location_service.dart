import 'dart:math' as math;

import 'current_location_service_stub.dart'
    if (dart.library.js_interop) 'current_location_service_web.dart';

class ParentGeoPoint {
  const ParentGeoPoint({required this.latitude, required this.longitude});

  final double latitude;
  final double longitude;
}

class CurrentLocationService {
  /// Optional test hook so widget tests can supply deterministic coordinates.
  static Future<ParentGeoPoint?> Function()? testLocationProvider;

  static Future<ParentGeoPoint?> getCurrentLocation() async {
    if (testLocationProvider != null) {
      return testLocationProvider!();
    }
    return fetchPlatformCurrentLocation();
  }

  /// Great-circle Haversine distance in meters between two WGS-84 coordinates.
  static double distanceMeters(
    double lat1,
    double lng1,
    double lat2,
    double lng2,
  ) {
    const earthRadiusM = 6371000.0;
    final dLat = _toRadians(lat2 - lat1);
    final dLng = _toRadians(lng2 - lng1);
    final a = math.sin(dLat / 2) * math.sin(dLat / 2) +
        math.cos(_toRadians(lat1)) *
            math.cos(_toRadians(lat2)) *
            math.sin(dLng / 2) *
            math.sin(dLng / 2);
    final c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
    return earthRadiusM * c;
  }

  static double _toRadians(double deg) => deg * (math.pi / 180.0);

  static String formatDistance(double meters) {
    if (meters < 1000) {
      return '${meters.round()} m away';
    }
    return '${(meters / 1000).toStringAsFixed(1)} km away';
  }
}
