import 'dart:math' as math;
import '../models/driver_models.dart';

/// Standard 50-meter geofence radius around every driver-pinned stop.
const double kStopGeofenceRadiusMeters = 50.0;

/// Default city average speed for auto-rickshaw ETA estimation.
const double kDefaultAutoSpeedKmh = 24.0;

/// Simple geographic coordinate holder.
class GeoPoint {
  const GeoPoint({required this.latitude, required this.longitude});

  final double latitude;
  final double longitude;
}

/// Separate location & geofence helper functions for clean, testable route flow.
class RouteLocationService {
  const RouteLocationService._();

  /// Calculates great-circle distance in meters using the Haversine formula.
  static double calculateDistanceMeters({
    required double lat1,
    required double lng1,
    required double lat2,
    required double lng2,
  }) {
    const earthRadiusMeters = 6371000.0;
    final dLat = _degToRad(lat2 - lat1);
    final dLng = _degToRad(lng2 - lng1);
    final a = math.sin(dLat / 2) * math.sin(dLat / 2) +
        math.cos(_degToRad(lat1)) *
            math.cos(_degToRad(lat2)) *
            math.sin(dLng / 2) *
            math.sin(dLng / 2);
    final c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a));
    return earthRadiusMeters * c;
  }

  /// Estimates travel time in minutes from distance in meters.
  static int estimateEtaMinutes({
    required double distanceMeters,
    double averageSpeedKmh = kDefaultAutoSpeedKmh,
  }) {
    if (distanceMeters <= kStopGeofenceRadiusMeters) return 0;
    final metersPerMinute = (averageSpeedKmh * 1000.0) / 60.0;
    return math.max(1, (distanceMeters / metersPerMinute).ceil());
  }

  /// Checks whether the driver's current coordinates are within [radiusMeters] (default 50m) of [stop].
  static bool isWithinStopGeofence({
    required double driverLat,
    required double driverLng,
    required DriverRouteStop stop,
    double radiusMeters = kStopGeofenceRadiusMeters,
  }) {
    final distance = calculateDistanceMeters(
      lat1: driverLat,
      lng1: driverLng,
      lat2: stop.latitude,
      lng2: stop.longitude,
    );
    return distance <= radiusMeters;
  }

  /// Returns the first stop currently within the 50m geofence, or null if none.
  static DriverRouteStop? findStopWithinGeofence({
    required List<DriverRouteStop> stops,
    required double driverLat,
    required double driverLng,
    double radiusMeters = kStopGeofenceRadiusMeters,
  }) {
    for (final stop in stops) {
      if (isWithinStopGeofence(
        driverLat: driverLat,
        driverLng: driverLng,
        stop: stop,
        radiusMeters: radiusMeters,
      )) {
        return stop;
      }
    }
    return null;
  }

  /// Orders stops forward for [RideDirection.pickup] or reverses & renumbers them for [RideDirection.drop].
  static List<DriverRouteStop> orderStopsForDirection({
    required List<DriverRouteStop> stops,
    required RideDirection direction,
  }) {
    final ordered =
        direction == RideDirection.drop ? stops.reversed.toList() : [...stops];
    return ordered
        .asMap()
        .entries
        .map(
          (entry) => entry.value.copyWith(
            stopOrder: entry.key + 1,
            isDropStop: direction == RideDirection.drop,
            geofenceReached: false,
            students: entry.value.students
                .map(
                  (s) => s.copyWith(
                    pickedUp: false,
                    droppedOff: false,
                    parentNotified: false,
                  ),
                )
                .toList(),
          ),
        )
        .toList();
  }

  /// Recalculates cumulative ETA (in minutes) from the driver's live location
  /// to the first stop, then sequentially along every remaining stop.
  static List<DriverRouteStop> recalculateStopsEtaFromDriver({
    required List<DriverRouteStop> stops,
    required double driverLat,
    required double driverLng,
    double averageSpeedKmh = kDefaultAutoSpeedKmh,
  }) {
    if (stops.isEmpty) return const [];

    final updated = <DriverRouteStop>[];
    var prevLat = driverLat;
    var prevLng = driverLng;
    var cumulativeMinutes = 0;

    for (final stop in stops) {
      final segmentMeters = calculateDistanceMeters(
        lat1: prevLat,
        lng1: prevLng,
        lat2: stop.latitude,
        lng2: stop.longitude,
      );
      final segmentEta = estimateEtaMinutes(
        distanceMeters: segmentMeters,
        averageSpeedKmh: averageSpeedKmh,
      );
      cumulativeMinutes += segmentEta;
      final insideGeofence = calculateDistanceMeters(
            lat1: driverLat,
            lng1: driverLng,
            lat2: stop.latitude,
            lng2: stop.longitude,
          ) <=
          kStopGeofenceRadiusMeters;

      updated.add(
        stop.copyWith(
          etaMinutes: insideGeofence ? 0 : cumulativeMinutes,
          geofenceReached: stop.geofenceReached || insideGeofence,
        ),
      );

      prevLat = stop.latitude;
      prevLng = stop.longitude;
    }

    return updated;
  }

  /// Returns the next stop after [currentStopId], or null if it is the final stop.
  static DriverRouteStop? findNextStop({
    required List<DriverRouteStop> stops,
    required String currentStopId,
  }) {
    final idx = stops.indexWhere((s) => s.id == currentStopId);
    if (idx < 0 || idx + 1 >= stops.length) return null;
    return stops[idx + 1];
  }

  static double _degToRad(double degrees) => degrees * (math.pi / 180.0);
}
