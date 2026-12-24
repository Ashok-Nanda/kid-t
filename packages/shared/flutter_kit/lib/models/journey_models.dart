enum LocationFreshness {
  live,
  stale,
  offline,
  unavailable;

  static LocationFreshness fromApi(String? raw) {
    switch (raw?.toUpperCase()) {
      case 'LIVE':
        return LocationFreshness.live;
      case 'STALE':
        return LocationFreshness.stale;
      case 'OFFLINE':
        return LocationFreshness.offline;
      default:
        return LocationFreshness.unavailable;
    }
  }
}

class AuthSession {
  const AuthSession({
    required this.accessToken,
    required this.refreshToken,
    required this.userId,
    required this.organizationId,
    required this.role,
    required this.displayName,
  });

  final String accessToken;
  final String refreshToken;
  final String userId;
  final String organizationId;
  final String role;
  final String displayName;

  factory AuthSession.fromJson(Map<String, dynamic> json) {
    final user = (json['user'] as Map<String, dynamic>?) ?? const {};
    return AuthSession(
      accessToken: json['accessToken'] as String? ?? '',
      refreshToken: json['refreshToken'] as String? ?? '',
      userId: user['id'] as String? ?? '',
      organizationId: user['organizationId'] as String? ?? '',
      role: user['role'] as String? ?? '',
      displayName: user['displayName'] as String? ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
        'accessToken': accessToken,
        'refreshToken': refreshToken,
        'user': {
          'id': userId,
          'organizationId': organizationId,
          'role': role,
          'displayName': displayName,
        },
      };
}

class ChildSummary {
  const ChildSummary({
    required this.id,
    required this.displayCode,
    required this.fullName,
    this.gradeOrGroup,
    required this.relationship,
  });

  final String id;
  final String displayCode;
  final String fullName;
  final String? gradeOrGroup;
  final String relationship;

  factory ChildSummary.fromJson(Map<String, dynamic> json) {
    return ChildSummary(
      id: json['id'] as String,
      displayCode: json['displayCode'] as String,
      fullName: json['fullName'] as String,
      gradeOrGroup: json['gradeOrGroup'] as String?,
      relationship: json['relationship'] as String? ?? 'Guardian',
    );
  }
}

class LocationPoint {
  const LocationPoint({
    required this.latitude,
    required this.longitude,
    this.accuracyMeters,
    required this.recordedAt,
  });

  final double latitude;
  final double longitude;
  final double? accuracyMeters;
  final DateTime recordedAt;

  factory LocationPoint.fromJson(Map<String, dynamic> json) {
    return LocationPoint(
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      accuracyMeters: (json['accuracyMeters'] as num?)?.toDouble(),
      recordedAt: DateTime.parse(json['recordedAt'] as String),
    );
  }
}

class PickupDropMilestone {
  const PickupDropMilestone({
    required this.id,
    required this.eventType,
    required this.recordedAt,
    this.stopId,
  });

  final String id;
  final String eventType;
  final DateTime recordedAt;
  final String? stopId;

  factory PickupDropMilestone.fromJson(Map<String, dynamic> json) {
    return PickupDropMilestone(
      id: json['id'] as String,
      eventType: json['eventType'] as String,
      recordedAt: DateTime.parse(json['recordedAt'] as String),
      stopId: json['stopId'] as String?,
    );
  }
}

class JourneySummary {
  const JourneySummary({
    required this.id,
    required this.status,
    required this.routeCode,
    required this.routeName,
    required this.vehicleRegistration,
    required this.serviceDate,
    this.passengerCount = 0,
  });

  final String id;
  final String status;
  final String routeCode;
  final String routeName;
  final String vehicleRegistration;
  final DateTime serviceDate;
  final int passengerCount;
}

class ParentActiveJourneyView {
  const ParentActiveJourneyView({
    this.journey,
    this.location,
    required this.freshness,
    required this.milestones,
  });

  final JourneySummary? journey;
  final LocationPoint? location;
  final LocationFreshness freshness;
  final List<PickupDropMilestone> milestones;

  factory ParentActiveJourneyView.fromJson(Map<String, dynamic> json) {
    final j = json['journey'] as Map<String, dynamic>?;
    final loc = json['location'] as Map<String, dynamic>?;
    final milestonesRaw = (json['milestones'] as List<dynamic>?) ?? const [];

    return ParentActiveJourneyView(
      journey: j == null
          ? null
          : JourneySummary(
              id: j['id'] as String,
              status: j['status'] as String,
              routeCode: (j['route'] as Map<String, dynamic>)['code'] as String,
              routeName: (j['route'] as Map<String, dynamic>)['name'] as String,
              vehicleRegistration: j['vehicleRegistration'] as String? ?? '',
              serviceDate: DateTime.parse(j['serviceDate'] as String),
            ),
      location: loc == null ? null : LocationPoint.fromJson(loc),
      freshness: LocationFreshness.fromApi(json['freshness'] as String?),
      milestones: milestonesRaw
          .map((e) => PickupDropMilestone.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class NotificationItem {
  const NotificationItem({
    required this.id,
    required this.eventType,
    required this.title,
    required this.body,
    required this.createdAt,
  });

  final String id;
  final String eventType;
  final String title;
  final String body;
  final DateTime createdAt;

  factory NotificationItem.fromJson(Map<String, dynamic> json) {
    return NotificationItem(
      id: json['id'] as String,
      eventType: json['eventType'] as String,
      title: json['title'] as String,
      body: json['body'] as String,
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }
}

class DirectRideView {
  const DirectRideView({
    required this.id,
    required this.childDisplayCode,
    required this.pickupAddress,
    required this.dropoffAddress,
    required this.status,
    this.driverName,
    this.autoRegistration,
    this.pickupVerificationCode,
    this.handoverVerificationCode,
    this.location,
    this.freshness = LocationFreshness.unavailable,
  });

  final String id;
  final String childDisplayCode;
  final String pickupAddress;
  final String dropoffAddress;
  final String status;
  final String? driverName;
  final String? autoRegistration;
  final String? pickupVerificationCode;
  final String? handoverVerificationCode;
  final LocationPoint? location;
  final LocationFreshness freshness;

  factory DirectRideView.fromJson(Map<String, dynamic> json) {
    final loc = json['location'] as Map<String, dynamic>?;
    return DirectRideView(
      id: json['id'] as String,
      childDisplayCode: json['childDisplayCode'] as String? ?? '',
      pickupAddress: json['pickupAddress'] as String? ?? '',
      dropoffAddress: json['dropoffAddress'] as String? ?? '',
      status: json['status'] as String? ?? 'REQUESTED',
      driverName: json['driverName'] as String?,
      autoRegistration: json['autoRegistration'] as String?,
      pickupVerificationCode: json['pickupVerificationCode'] as String?,
      handoverVerificationCode: json['handoverVerificationCode'] as String?,
      location: loc == null ? null : LocationPoint.fromJson(loc),
      freshness: LocationFreshness.fromApi(json['freshness'] as String?),
    );
  }
}

class DriverPassengerSummary {
  const DriverPassengerSummary({
    required this.childId,
    required this.displayCode,
    this.gradeOrGroup,
  });

  final String childId;
  final String displayCode;
  final String? gradeOrGroup;
}

class DriverAssignedJourney {
  const DriverAssignedJourney({
    required this.summary,
    required this.passengers,
  });

  final JourneySummary summary;
  final List<DriverPassengerSummary> passengers;

  factory DriverAssignedJourney.fromJson(Map<String, dynamic> json) {
    final route = json['route'] as Map<String, dynamic>;
    final vehicle = json['vehicle'] as Map<String, dynamic>;
    final passengersRaw = (json['passengers'] as List<dynamic>?) ?? const [];
    final passengers = passengersRaw.map((p) {
      final map = p as Map<String, dynamic>;
      final child = map['child'] as Map<String, dynamic>;
      return DriverPassengerSummary(
        childId: map['childId'] as String,
        displayCode: child['displayCode'] as String,
        gradeOrGroup: child['gradeOrGroup'] as String?,
      );
    }).toList();

    return DriverAssignedJourney(
      summary: JourneySummary(
        id: json['id'] as String,
        status: json['status'] as String,
        routeCode: route['code'] as String,
        routeName: route['name'] as String,
        vehicleRegistration: vehicle['registrationNumber'] as String,
        serviceDate: DateTime.parse(json['serviceDate'] as String),
        passengerCount: passengers.length,
      ),
      passengers: passengers,
    );
  }
}
