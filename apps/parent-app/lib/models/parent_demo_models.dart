/// 10-stage ride progression from docs/product/parent-and-driver-screen-flows.md Section 10.
enum RideStage {
  requestCreated(1, 'Recurring Route Active', 'Daily morning & return route active'),
  waitingForDriver(2, 'Driver Linked', 'Verified auto driver linked to stop'),
  driverAssigned(3, 'Driver Assigned', 'Linked auto driver starting daily route'),
  driverEnRoute(4, 'Driver En Route', 'Auto is heading to pickup stop'),
  arrivedAtPickup(5, 'Arrived at Pickup', 'Auto has reached pickup stop'),
  childPickupConfirmed(6, 'Pickup Confirmed', 'Child verified via Student ID Card Scan'),
  inTransit(7, 'In Transit', 'Child is safely on the way'),
  arrivedAtDropoff(8, 'Arrived at Drop-off', 'Auto reached drop-off stop'),
  childHandoverConfirmed(9, 'Handover Confirmed', 'Drop-off verified via Student ID Card Scan'),
  rideCompleted(10, 'Ride Completed', 'Journey completed safely');

  const RideStage(this.stepNumber, this.label, this.description);

  final int stepNumber;
  final String label;
  final String description;

  static RideStage fromApiStatus(String raw) {
    switch (raw.toUpperCase()) {
      case 'REQUEST_CREATED':
      case 'REQUESTED':
        return RideStage.requestCreated;
      case 'MATCHING':
      case 'WAITING_FOR_DRIVER':
        return RideStage.waitingForDriver;
      case 'DRIVER_ASSIGNED':
      case 'ASSIGNED':
      case 'ACCEPTED':
        return RideStage.driverAssigned;
      case 'DRIVER_EN_ROUTE':
      case 'EN_ROUTE_TO_PICKUP':
        return RideStage.driverEnRoute;
      case 'ARRIVED_AT_PICKUP':
        return RideStage.arrivedAtPickup;
      case 'CHILD_PICKUP_CONFIRMED':
      case 'PICKED_UP':
        return RideStage.childPickupConfirmed;
      case 'IN_TRANSIT':
      case 'IN_PROGRESS':
        return RideStage.inTransit;
      case 'ARRIVED_AT_DROPOFF':
        return RideStage.arrivedAtDropoff;
      case 'CHILD_HANDOVER_CONFIRMED':
      case 'HANDED_OVER':
        return RideStage.childHandoverConfirmed;
      case 'COMPLETED':
      case 'RIDE_COMPLETED':
        return RideStage.rideCompleted;
      default:
        return RideStage.driverAssigned;
    }
  }

  RideStage? get next {
    final idx = RideStage.values.indexOf(this);
    if (idx < 0 || idx + 1 >= RideStage.values.length) return null;
    return RideStage.values[idx + 1];
  }
}

class ParentChildProfile {
  const ParentChildProfile({
    required this.id,
    required this.displayCode,
    required this.fullName,
    required this.ageYears,
    required this.careNotes,
    this.relationship = 'Parent',
    this.preferredPickupLabel = 'Home',
  });

  final String id;
  final String displayCode;
  final String fullName;
  final int ageYears;
  final String careNotes;
  final String relationship;
  final String preferredPickupLabel;

  String get initials {
    final parts = fullName.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty || parts.first.isEmpty) return 'C';
    if (parts.length == 1) return parts.first[0].toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }
}

class SavedAddress {
  const SavedAddress({
    required this.id,
    required this.label,
    required this.addressLine,
    required this.landmark,
    required this.category,
  });

  final String id;
  final String label;
  final String addressLine;
  final String landmark;
  final String category; // Home, Activity, Family, Other
}

class VerifiedAutoDriver {
  const VerifiedAutoDriver({
    required this.id,
    required this.name,
    required this.autoRegistration,
    required this.vehicleModel,
    required this.rating,
    required this.completedRides,
    required this.etaMinutes,
    required this.estimatedFareInr,
    this.mobileNumber = '9849012345',
    this.verifiedLabel = 'ID & Auto Verified',
  });

  final String id;
  final String name;
  final String autoRegistration;
  final String vehicleModel;
  final double rating;
  final int completedRides;
  final int etaMinutes;
  final int estimatedFareInr;
  final String mobileNumber;
  final String verifiedLabel;
}

class ParentRideRecord {
  const ParentRideRecord({
    required this.id,
    required this.childId,
    required this.childName,
    required this.pickupLabel,
    required this.pickupAddress,
    required this.dropoffLabel,
    required this.dropoffAddress,
    required this.stage,
    required this.driver,
    required this.pickupOtp,
    required this.handoverOtp,
    required this.scheduledTimeLabel,
    required this.fareInr,
    required this.updatedAt,
    this.pickupTimestamp,
    this.dropoffTimestamp,
    this.instructions,
    this.ratingGiven,
    this.speedKmh = 32,
    this.isSimulated = true,
  });

  final String id;
  final String childId;
  final String childName;
  final String pickupLabel;
  final String pickupAddress;
  final String dropoffLabel;
  final String dropoffAddress;
  final RideStage stage;
  final VerifiedAutoDriver driver;
  final String pickupOtp;
  final String handoverOtp;
  final String scheduledTimeLabel;
  final int fareInr;
  final DateTime updatedAt;
  final DateTime? pickupTimestamp;
  final DateTime? dropoffTimestamp;
  final String? instructions;
  final int? ratingGiven;
  final int speedKmh;
  final bool isSimulated;

  ParentRideRecord copyWith({
    RideStage? stage,
    DateTime? updatedAt,
    DateTime? pickupTimestamp,
    DateTime? dropoffTimestamp,
    int? ratingGiven,
    int? speedKmh,
  }) {
    return ParentRideRecord(
      id: id,
      childId: childId,
      childName: childName,
      pickupLabel: pickupLabel,
      pickupAddress: pickupAddress,
      dropoffLabel: dropoffLabel,
      dropoffAddress: dropoffAddress,
      stage: stage ?? this.stage,
      driver: driver,
      pickupOtp: pickupOtp,
      handoverOtp: handoverOtp,
      scheduledTimeLabel: scheduledTimeLabel,
      fareInr: fareInr,
      updatedAt: updatedAt ?? this.updatedAt,
      pickupTimestamp: pickupTimestamp ?? this.pickupTimestamp,
      dropoffTimestamp: dropoffTimestamp ?? this.dropoffTimestamp,
      instructions: instructions,
      ratingGiven: ratingGiven ?? this.ratingGiven,
      speedKmh: speedKmh ?? this.speedKmh,
      isSimulated: isSimulated,
    );
  }
}

class ParentNotificationRecord {
  const ParentNotificationRecord({
    required this.id,
    required this.category, // 'Alerts' or 'Updates'
    required this.title,
    required this.body,
    required this.createdAt,
    this.isRead = false,
  });

  final String id;
  final String category;
  final String title;
  final String body;
  final DateTime createdAt;
  final bool isRead;

  ParentNotificationRecord copyWith({bool? isRead}) {
    return ParentNotificationRecord(
      id: id,
      category: category,
      title: title,
      body: body,
      createdAt: createdAt,
      isRead: isRead ?? this.isRead,
    );
  }
}

enum ReferralStatus {
  waitingForSubscription,
  subscribed;

  static ReferralStatus fromApi(String raw) {
    return raw.toUpperCase() == 'SUBSCRIBED'
        ? ReferralStatus.subscribed
        : ReferralStatus.waitingForSubscription;
  }

  String get displayLabel => this == ReferralStatus.subscribed
      ? 'Subscribed (+500 pts)'
      : 'Waiting for Subscription (0 pts)';
}

class ParentReferralRecord {
  const ParentReferralRecord({
    required this.id,
    required this.referredName,
    required this.referredContactMasked,
    required this.status,
    required this.pointsAwarded,
    required this.createdAt,
    this.subscribedAt,
  });

  final String id;
  final String referredName;
  final String referredContactMasked;
  final ReferralStatus status;
  final int pointsAwarded;
  final DateTime createdAt;
  final DateTime? subscribedAt;

  factory ParentReferralRecord.fromJson(Map<String, dynamic> json) {
    return ParentReferralRecord(
      id: json['id']?.toString() ?? '',
      referredName: json['referredName']?.toString() ?? 'Parent',
      referredContactMasked:
          json['referredContactMasked']?.toString() ?? '****',
      status: ReferralStatus.fromApi(json['status']?.toString() ?? ''),
      pointsAwarded: (json['pointsAwarded'] as num?)?.toInt() ?? 0,
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? '') ??
          DateTime.now(),
      subscribedAt: json['subscribedAt'] != null
          ? DateTime.tryParse(json['subscribedAt'].toString())
          : null,
    );
  }

  ParentReferralRecord copyWith({
    ReferralStatus? status,
    int? pointsAwarded,
    DateTime? subscribedAt,
  }) {
    return ParentReferralRecord(
      id: id,
      referredName: referredName,
      referredContactMasked: referredContactMasked,
      status: status ?? this.status,
      pointsAwarded: pointsAwarded ?? this.pointsAwarded,
      createdAt: createdAt,
      subscribedAt: subscribedAt ?? this.subscribedAt,
    );
  }
}

class ParentReferralSummary {
  const ParentReferralSummary({
    required this.referralCode,
    required this.pointsBalance,
    required this.pointsPerSubscription,
    required this.referrals,
  });

  final String referralCode;
  final int pointsBalance;
  final int pointsPerSubscription;
  final List<ParentReferralRecord> referrals;

  int get pendingCount => referrals
      .where((r) => r.status == ReferralStatus.waitingForSubscription)
      .length;

  int get subscribedCount =>
      referrals.where((r) => r.status == ReferralStatus.subscribed).length;

  factory ParentReferralSummary.fromJson(Map<String, dynamic> json) {
    final rawList = (json['referrals'] as List<dynamic>? ?? const []);
    return ParentReferralSummary(
      referralCode: json['referralCode']?.toString() ?? 'KIDT-PARENT',
      pointsBalance: (json['pointsBalance'] as num?)?.toInt() ?? 0,
      pointsPerSubscription:
          (json['pointsPerSubscription'] as num?)?.toInt() ?? 500,
      referrals: rawList
          .map((e) => ParentReferralRecord.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}
