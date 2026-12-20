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
