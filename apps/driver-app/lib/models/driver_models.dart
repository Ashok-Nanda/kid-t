import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

enum DriverVerificationState {
  approved,
  pending,
  documentsRequired,
  suspended,
}

class DriverProfileInfo {
  const DriverProfileInfo({
    required this.driverId,
    required this.fullName,
    required this.phone,
    this.email = '',
    required this.verificationState,
    required this.identityVerified,
    required this.licenseNumber,
    required this.licenseVerified,
    required this.rating,
    required this.totalCompletedRides,
  });

  final String driverId;
  final String fullName;
  final String phone;
  final String email;
  final DriverVerificationState verificationState;
  final bool identityVerified;
  final String licenseNumber;
  final bool licenseVerified;
  final double rating;
  final int totalCompletedRides;
}

class AutoRickshawDetails {
  const AutoRickshawDetails({
    required this.registrationNumber,
    required this.makeModel,
    required this.fuelType,
    required this.permitValid,
    required this.insuranceValid,
    required this.fitnessValid,
  });

  final String registrationNumber;
  final String makeModel;
  final String fuelType;
  final bool permitValid;
  final bool insuranceValid;
  final bool fitnessValid;
}

class EarningsSummary {
  const EarningsSummary({
    required this.todayInr,
    required this.weekInr,
    required this.completedRidesToday,
    required this.pendingPayoutInr,
    required this.lastPayoutLabel,
  });

  final int todayInr;
  final int weekInr;
  final int completedRidesToday;
  final int pendingPayoutInr;
  final String lastPayoutLabel;
}

class DriverRideHistoryItem {
  const DriverRideHistoryItem({
    required this.id,
    required this.childDisplayCode,
    required this.pickupAddress,
    required this.dropoffAddress,
    required this.status,
    required this.fareInr,
    required this.pickupTimeLabel,
    required this.dropoffTimeLabel,
    required this.dateLabel,
  });

  final String id;
  final String childDisplayCode;
  final String pickupAddress;
  final String dropoffAddress;
  final String status;
  final int fareInr;
  final String pickupTimeLabel;
  final String dropoffTimeLabel;
  final String dateLabel;
}

class DemoRideRecord {
  const DemoRideRecord({
    required this.ride,
    required this.childName,
    required this.parentName,
    required this.travelNote,
    required this.estimatedFareInr,
    required this.scheduledTimeLabel,
    required this.expectedPickupOtp,
    required this.expectedHandoverOtp,
    this.pickupVerifiedAt,
    this.handoverVerifiedAt,
    this.lastSimulatedGpsAt,
    this.simulatedPingCount = 0,
  });

  final DirectRideView ride;
  final String childName;
  final String parentName;
  final String travelNote;
  final int estimatedFareInr;
  final String scheduledTimeLabel;
  final String expectedPickupOtp;
  final String expectedHandoverOtp;
  final DateTime? pickupVerifiedAt;
  final DateTime? handoverVerifiedAt;
  final DateTime? lastSimulatedGpsAt;
  final int simulatedPingCount;

  DemoRideRecord copyWith({
    DirectRideView? ride,
    DateTime? pickupVerifiedAt,
    DateTime? handoverVerifiedAt,
    DateTime? lastSimulatedGpsAt,
    int? simulatedPingCount,
  }) {
    return DemoRideRecord(
      ride: ride ?? this.ride,
      childName: childName,
      parentName: parentName,
      travelNote: travelNote,
      estimatedFareInr: estimatedFareInr,
      scheduledTimeLabel: scheduledTimeLabel,
      expectedPickupOtp: expectedPickupOtp,
      expectedHandoverOtp: expectedHandoverOtp,
      pickupVerifiedAt: pickupVerifiedAt ?? this.pickupVerifiedAt,
      handoverVerifiedAt: handoverVerifiedAt ?? this.handoverVerifiedAt,
      lastSimulatedGpsAt: lastSimulatedGpsAt ?? this.lastSimulatedGpsAt,
      simulatedPingCount: simulatedPingCount ?? this.simulatedPingCount,
    );
  }
}

/// Student assigned to a specific driver-defined stop along a recurring route.
class RouteStudent {
  const RouteStudent({
    required this.id,
    required this.childCode,
    required this.childName,
    required this.parentName,
    required this.stopId,
    this.pickupStopName,
    this.dropStopName,
    this.pickedUp = false,
    this.droppedOff = false,
    this.parentNotified = false,
    this.statusTimeLabel,
    this.pickupTimeLabel,
    this.dropTimeLabel,
    this.pickupRecordedLat,
    this.pickupRecordedLng,
    this.dropRecordedLat,
    this.dropRecordedLng,
    this.onboardType,
  });

  final String id;
  final String childCode;
  final String childName;
  final String parentName;
  final String stopId;
  final String? pickupStopName;
  final String? dropStopName;
  final bool pickedUp;
  final bool droppedOff;
  final bool parentNotified;
  final String? statusTimeLabel;
  final String? pickupTimeLabel;
  final String? dropTimeLabel;
  final double? pickupRecordedLat;
  final double? pickupRecordedLng;
  final double? dropRecordedLat;
  final double? dropRecordedLng;
  final String? onboardType;

  RouteStudent copyWith({
    String? pickupStopName,
    String? dropStopName,
    bool? pickedUp,
    bool? droppedOff,
    bool? parentNotified,
    String? statusTimeLabel,
    String? pickupTimeLabel,
    String? dropTimeLabel,
    double? pickupRecordedLat,
    double? pickupRecordedLng,
    double? dropRecordedLat,
    double? dropRecordedLng,
    String? onboardType,
  }) {
    return RouteStudent(
      id: id,
      childCode: childCode,
      childName: childName,
      parentName: parentName,
      stopId: stopId,
      pickupStopName: pickupStopName ?? this.pickupStopName,
      dropStopName: dropStopName ?? this.dropStopName,
      pickedUp: pickedUp ?? this.pickedUp,
      droppedOff: droppedOff ?? this.droppedOff,
      parentNotified: parentNotified ?? this.parentNotified,
      statusTimeLabel: statusTimeLabel ?? this.statusTimeLabel,
      pickupTimeLabel: pickupTimeLabel ?? this.pickupTimeLabel,
      dropTimeLabel: dropTimeLabel ?? this.dropTimeLabel,
      pickupRecordedLat: pickupRecordedLat ?? this.pickupRecordedLat,
      pickupRecordedLng: pickupRecordedLng ?? this.pickupRecordedLng,
      dropRecordedLat: dropRecordedLat ?? this.dropRecordedLat,
      dropRecordedLng: dropRecordedLng ?? this.dropRecordedLng,
      onboardType: onboardType ?? this.onboardType,
    );
  }
}

/// Direction of a recurring route ride.
enum RideDirection { pickup, drop }

/// Driver-defined recurring route stop (pickup or drop stop) with coordinates & ETA.
class DriverRouteStop {
  const DriverRouteStop({
    required this.id,
    required this.stopOrder,
    required this.name,
    required this.scheduledTime,
    required this.etaMinutes,
    required this.isDropStop,
    required this.students,
    this.latitude = 12.9716,
    this.longitude = 77.5946,
    this.geofenceReached = false,
  });

  final String id;
  final int stopOrder;
  final String name;
  final String scheduledTime;
  final int etaMinutes;
  final bool isDropStop;
  final List<RouteStudent> students;
  final double latitude;
  final double longitude;
  final bool geofenceReached;

  DriverRouteStop copyWith({
    int? stopOrder,
    int? etaMinutes,
    bool? isDropStop,
    List<RouteStudent>? students,
    double? latitude,
    double? longitude,
    bool? geofenceReached,
  }) {
    return DriverRouteStop(
      id: id,
      stopOrder: stopOrder ?? this.stopOrder,
      name: name,
      scheduledTime: scheduledTime,
      etaMinutes: etaMinutes ?? this.etaMinutes,
      isDropStop: isDropStop ?? this.isDropStop,
      students: students ?? this.students,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      geofenceReached: geofenceReached ?? this.geofenceReached,
    );
  }
}

/// Driver's recurring daily route containing driver-decided stops and students.
class DriverRoute {
  const DriverRoute({
    required this.id,
    required this.name,
    required this.timeWindow,
    required this.stops,
  });

  final String id;
  final String name;
  final String timeWindow;
  final List<DriverRouteStop> stops;

  int get totalStudents =>
      stops.fold<int>(0, (sum, stop) => sum + stop.students.length);

  int get pickedUpCount => stops.fold<int>(
        0,
        (sum, stop) =>
            sum + stop.students.where((s) => s.pickedUp || s.droppedOff).length,
      );

  DriverRoute copyWith({List<DriverRouteStop>? stops}) {
    return DriverRoute(
      id: id,
      name: name,
      timeWindow: timeWindow,
      stops: stops ?? this.stops,
    );
  }
}

List<DriverRoute> buildDefaultDriverRoutes() => const [
      DriverRoute(
        id: 'route-morning-a',
        name: 'Morning Route — Zone A',
        timeWindow: '07:35 AM – 08:10 AM',
        stops: [
          DriverRouteStop(
            id: 'stop-m1',
            stopOrder: 1,
            name: 'Maple Residency Gate',
            scheduledTime: '07:45 AM',
            etaMinutes: 2,
            isDropStop: false,
            latitude: 12.9718,
            longitude: 77.5948,
            students: [
              RouteStudent(
                id: 'st-1',
                childCode: 'KT-CH-101',
                childName: 'Aarav Sharma',
                parentName: 'Ananya Sharma',
                stopId: 'stop-m1',
              ),
              RouteStudent(
                id: 'st-2',
                childCode: 'KT-CH-104',
                childName: 'Diya Nair',
                parentName: 'Kavita Nair',
                stopId: 'stop-m1',
              ),
            ],
          ),
          DriverRouteStop(
            id: 'stop-m2',
            stopOrder: 2,
            name: 'Parkview Corner',
            scheduledTime: '07:52 AM',
            etaMinutes: 7,
            isDropStop: false,
            latitude: 12.9762,
            longitude: 77.5991,
            students: [
              RouteStudent(
                id: 'st-3',
                childCode: 'KT-CH-109',
                childName: 'Rohan Patel',
                parentName: 'Meera Patel',
                stopId: 'stop-m2',
              ),
            ],
          ),
          DriverRouteStop(
            id: 'stop-m3',
            stopOrder: 3,
            name: 'Lotus Apartments',
            scheduledTime: '07:59 AM',
            etaMinutes: 12,
            isDropStop: false,
            latitude: 12.9806,
            longitude: 77.6034,
            students: [
              RouteStudent(
                id: 'st-4',
                childCode: 'KT-CH-112',
                childName: 'Anvi Reddy',
                parentName: 'Srinivas Reddy',
                stopId: 'stop-m3',
              ),
            ],
          ),
          DriverRouteStop(
            id: 'stop-m4',
            stopOrder: 4,
            name: 'Campus Main Gate',
            scheduledTime: '08:10 AM',
            etaMinutes: 18,
            isDropStop: true,
            latitude: 12.9854,
            longitude: 77.6078,
            students: [],
          ),
        ],
      ),
      DriverRoute(
        id: 'route-return-a',
        name: 'Return Route — Zone A',
        timeWindow: '03:30 PM – 04:10 PM',
        stops: [
          DriverRouteStop(
            id: 'stop-r1',
            stopOrder: 1,
            name: 'Campus Main Gate',
            scheduledTime: '03:30 PM',
            etaMinutes: 3,
            isDropStop: false,
            latitude: 12.9854,
            longitude: 77.6078,
            students: [
              RouteStudent(
                id: 'st-r1',
                childCode: 'KT-CH-101',
                childName: 'Aarav Sharma',
                parentName: 'Ananya Sharma',
                stopId: 'stop-r1',
              ),
              RouteStudent(
                id: 'st-r2',
                childCode: 'KT-CH-109',
                childName: 'Rohan Patel',
                parentName: 'Meera Patel',
                stopId: 'stop-r1',
              ),
            ],
          ),
          DriverRouteStop(
            id: 'stop-r2',
            stopOrder: 2,
            name: 'Parkview Corner',
            scheduledTime: '03:48 PM',
            etaMinutes: 10,
            isDropStop: true,
            latitude: 12.9762,
            longitude: 77.5991,
            students: [
              RouteStudent(
                id: 'st-r3',
                childCode: 'KT-CH-104',
                childName: 'Diya Nair',
                parentName: 'Kavita Nair',
                stopId: 'stop-r2',
              ),
            ],
          ),
          DriverRouteStop(
            id: 'stop-r3',
            stopOrder: 3,
            name: 'Maple Residency Gate',
            scheduledTime: '04:02 PM',
            etaMinutes: 16,
            isDropStop: true,
            latitude: 12.9718,
            longitude: 77.5948,
            students: [
              RouteStudent(
                id: 'st-r4',
                childCode: 'KT-CH-112',
                childName: 'Anvi Reddy',
                parentName: 'Srinivas Reddy',
                stopId: 'stop-r3',
              ),
            ],
          ),
        ],
      ),
    ];
