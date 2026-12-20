import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../models/driver_models.dart';

/// Deterministic simulated state for "Explore Driver Demo (Simulated)".
/// Clearly separates simulated demo data and simulated GPS pings from Live API mode.
class DriverDemoController {
  DriverDemoController() {
    reset();
  }

  static const String demoDriverName = 'Ramesh Kumar';
  static const String demoAutoRegistration = 'KA-01-AD-4821';
  static const String defaultPickupOtp = '4821';
  static const String defaultHandoverOtp = '7392';

  late DriverProfileInfo profile;
  late AutoRickshawDetails autoDetails;
  late EarningsSummary earnings;
  late List<DemoRideRecord> rides;
  late List<DriverRideHistoryItem> history;
  late List<NotificationItem> notifications;
  int _notifSeq = 100;

  void reset() {
    profile = const DriverProfileInfo(
      driverId: 'DRV-KA01-2048',
      fullName: demoDriverName,
      phone: '+91 98450 22190',
      verificationState: DriverVerificationState.approved,
      identityVerified: true,
      licenseNumber: 'KA01-20190045128',
      licenseVerified: true,
      rating: 4.9,
      totalCompletedRides: 142,
    );

    autoDetails = const AutoRickshawDetails(
      registrationNumber: demoAutoRegistration,
      makeModel: 'Bajaj RE Compact CNG',
      fuelType: 'CNG · 3-Seater Auto-Rickshaw',
      permitValid: true,
      insuranceValid: true,
      fitnessValid: true,
    );

    earnings = const EarningsSummary(
      todayInr: 460,
      weekInr: 3240,
      completedRidesToday: 2,
      pendingPayoutInr: 1280,
      lastPayoutLabel: 'Yesterday · ₹1,960 settled via UPI',
    );

    rides = [
      const DemoRideRecord(
        ride: DirectRideView(
          id: 'demo-ride-101',
          childDisplayCode: 'KID-A104',
          pickupAddress: '12th Main, Indiranagar Home Gate',
          dropoffAddress: 'Koramangala 4th Block Music Academy',
          status: 'REQUESTED',
          driverName: demoDriverName,
          autoRegistration: demoAutoRegistration,
          pickupVerificationCode: defaultPickupOtp,
          handoverVerificationCode: defaultHandoverOtp,
        ),
        childName: 'Aarav Sharma (Age 8)',
        parentName: 'Meera Sharma',
        travelNote: 'Hand over only to aunt Rekha with 4-digit Handover OTP.',
        estimatedFareInr: 185,
        scheduledTimeLabel: 'Today · 4:15 PM',
        expectedPickupOtp: defaultPickupOtp,
        expectedHandoverOtp: defaultHandoverOtp,
      ),
      const DemoRideRecord(
        ride: DirectRideView(
          id: 'demo-ride-102',
          childDisplayCode: 'KID-D209',
          pickupAddress: 'HSR Layout Sector 2, Palm Residency',
          dropoffAddress: 'Jayanagar 4th Block Chess & Activity Hub',
          status: 'REQUESTED',
          driverName: demoDriverName,
          autoRegistration: demoAutoRegistration,
          pickupVerificationCode: '6154',
          handoverVerificationCode: '9042',
        ),
        childName: 'Diya Patel (Age 9)',
        parentName: 'Rohan Patel',
        travelNote: 'Child carries a blue violin case. Wait near security gate.',
        estimatedFareInr: 210,
        scheduledTimeLabel: 'Today · 5:30 PM',
        expectedPickupOtp: '6154',
        expectedHandoverOtp: '9042',
      ),
    ];

    history = const [
      DriverRideHistoryItem(
        id: 'demo-hist-01',
        childDisplayCode: 'KID-V312',
        pickupAddress: 'Ulsoor Lakeview Apartments',
        dropoffAddress: 'Indiranagar Swim & Sports Club',
        status: 'COMPLETED',
        fareInr: 240,
        pickupTimeLabel: '08:12 AM',
        dropoffTimeLabel: '08:34 AM',
        dateLabel: 'Today',
      ),
      DriverRideHistoryItem(
        id: 'demo-hist-02',
        childDisplayCode: 'KID-M118',
        pickupAddress: 'Domlur 2nd Stage Home',
        dropoffAddress: 'Koramangala Art Studio',
        status: 'COMPLETED',
        fareInr: 220,
        pickupTimeLabel: '11:05 AM',
        dropoffTimeLabel: '11:28 AM',
        dateLabel: 'Today',
      ),
    ];

    notifications = [
      NotificationItem(
        id: 'demo-n1',
        eventType: 'RIDE_REQUEST',
        title: 'New Parent Ride Request (KID-A104)',
        body:
            'Indiranagar Home Gate → Koramangala Music Academy · Est. ₹185',
        createdAt: DateTime.now().subtract(const Duration(minutes: 2)),
      ),
      NotificationItem(
        id: 'demo-n2',
        eventType: 'VERIFICATION',
        title: 'Driver & Auto Verification Active',
        body:
            'Auto $demoAutoRegistration and driving license are verified for private child rides.',
        createdAt: DateTime.now().subtract(const Duration(hours: 2)),
      ),
    ];
  }

  AuthSession createDemoSession() {
    return const AuthSession(
      accessToken: 'demo-simulated-token',
      refreshToken: 'demo-simulated-refresh',
      userId: 'demo-driver-01',
      organizationId: 'kidt-direct-auto',
      role: 'DRIVER',
      displayName: demoDriverName,
    );
  }

  DemoRideRecord? findRide(String rideId) {
    for (final r in rides) {
      if (r.ride.id == rideId) return r;
    }
    return null;
  }

  DemoRideRecord? get activeRide {
    for (final r in rides) {
      if (r.ride.status != 'REQUESTED' &&
          r.ride.status != 'COMPLETED' &&
          r.ride.status != 'DECLINED') {
        return r;
      }
    }
    return null;
  }

  void _addNotification(String eventType, String title, String body) {
    _notifSeq += 1;
    notifications = [
      NotificationItem(
        id: 'demo-n$_notifSeq',
        eventType: eventType,
        title: title,
        body: body,
        createdAt: DateTime.now(),
      ),
      ...notifications,
    ];
  }

  void _replaceRide(String rideId, DemoRideRecord updated) {
    rides = rides.map((r) => r.ride.id == rideId ? updated : r).toList();
  }

  DemoRideRecord acceptRide(String rideId) {
    final current = _requireRide(rideId);
    final updated = current.copyWith(
      ride: _copyDirectRide(current.ride, status: 'DRIVER_ASSIGNED'),
    );
    _replaceRide(rideId, updated);
    _addNotification(
      'RIDE_ACCEPTED',
      'Ride Accepted (${current.ride.childDisplayCode})',
      'Assigned to ${current.childName}. Proceed to pickup when safely ready.',
    );
    return updated;
  }

  void declineRide(String rideId) {
    final current = _requireRide(rideId);
    rides = rides.where((r) => r.ride.id != rideId).toList();
    history = [
      DriverRideHistoryItem(
        id: current.ride.id,
        childDisplayCode: current.ride.childDisplayCode,
        pickupAddress: current.ride.pickupAddress,
        dropoffAddress: current.ride.dropoffAddress,
        status: 'DECLINED',
        fareInr: 0,
        pickupTimeLabel: '--',
        dropoffTimeLabel: '--',
        dateLabel: 'Today',
      ),
      ...history,
    ];
    _addNotification(
      'RIDE_DECLINED',
      'Ride Declined (${current.ride.childDisplayCode})',
      'Request returned to available verified auto drivers.',
    );
  }

  DemoRideRecord advanceStage(String rideId, String actionPath) {
    final current = _requireRide(rideId);
    String nextStatus;
    String title;
    String body;

    switch (actionPath) {
      case 'en-route':
        nextStatus = 'EN_ROUTE_TO_PICKUP';
        title = 'En Route to Pickup';
        body =
            'Navigating to ${current.ride.pickupAddress} (Simulated Demo).';
        break;
      case 'arrived-pickup':
        nextStatus = 'ARRIVED_AT_PICKUP';
        title = 'Arrived at Pickup';
        body =
            'Ask parent/guardian for the 4-digit Pickup OTP before boarding.';
        break;
      case 'arrived-dropoff':
        nextStatus = 'ARRIVED_AT_DROPOFF';
        title = 'Arrived at Drop-off';
        body =
            'Ask authorized recipient for the 4-digit Handover OTP to complete ride.';
        break;
      default:
        throw ArgumentError('Unsupported stage action: $actionPath');
    }

    final updated = current.copyWith(
      ride: _copyDirectRide(current.ride, status: nextStatus),
    );
    _replaceRide(rideId, updated);
    _addNotification(nextStatus, title, body);
    return updated;
  }

  DemoRideRecord verifyPickupOtp(String rideId, String enteredCode) {
    final current = _requireRide(rideId);
    if (current.ride.status != 'ARRIVED_AT_PICKUP') {
      throw const FormatException(
        'Cannot verify pickup before marking Arrived at Pickup.',
      );
    }
    if (enteredCode.trim() != current.expectedPickupOtp) {
      throw const FormatException(
        'Invalid 4-digit Pickup OTP. Pickup blocked — confirm code with parent.',
      );
    }

    final now = DateTime.now();
    final updated = current.copyWith(
      ride: _copyDirectRide(current.ride, status: 'IN_TRANSIT'),
      pickupVerifiedAt: now,
    );
    _replaceRide(rideId, updated);
    _addNotification(
      'PICKUP_VERIFIED',
      'Pickup OTP Verified (${current.ride.childDisplayCode})',
      '${current.childName} verified and boarded. Journey now in transit.',
    );
    return updated;
  }

  DemoRideRecord sendSimulatedGpsPing(String rideId) {
    final current = _requireRide(rideId);
    final now = DateTime.now();
    final pingIndex = current.simulatedPingCount + 1;
    final lat = 12.9716 + (pingIndex * 0.0012);
    final lng = 77.5946 + (pingIndex * 0.0014);

    final updated = current.copyWith(
      ride: _copyDirectRide(
        current.ride,
        location: LocationPoint(
          latitude: lat,
          longitude: lng,
          accuracyMeters: 6.5,
          recordedAt: now,
        ),
      ),
      lastSimulatedGpsAt: now,
      simulatedPingCount: pingIndex,
    );
    _replaceRide(rideId, updated);
    _addNotification(
      'SIMULATED_GPS',
      'Simulated GPS Ping #$pingIndex Logged',
      'Demo coordinates (${lat.toStringAsFixed(4)}, ${lng.toStringAsFixed(4)}) — Simulated Demo Mode only.',
    );
    return updated;
  }

  DemoRideRecord verifyHandoverOtp(String rideId, String enteredCode) {
    final current = _requireRide(rideId);
    if (current.ride.status != 'ARRIVED_AT_DROPOFF') {
      throw const FormatException(
        'Cannot verify handover before marking Arrived at Drop-off.',
      );
    }
    if (enteredCode.trim() != current.expectedHandoverOtp) {
      throw const FormatException(
        'Invalid 4-digit Handover OTP. Handover blocked — confirm code with authorized recipient.',
      );
    }

    final now = DateTime.now();
    final updated = current.copyWith(
      ride: _copyDirectRide(current.ride, status: 'COMPLETED'),
      handoverVerifiedAt: now,
    );
    _replaceRide(rideId, updated);

    history = [
      DriverRideHistoryItem(
        id: current.ride.id,
        childDisplayCode: current.ride.childDisplayCode,
        pickupAddress: current.ride.pickupAddress,
        dropoffAddress: current.ride.dropoffAddress,
        status: 'COMPLETED',
        fareInr: current.estimatedFareInr,
        pickupTimeLabel: _formatTime(current.pickupVerifiedAt ?? now),
        dropoffTimeLabel: _formatTime(now),
        dateLabel: 'Today',
      ),
      ...history,
    ];

    earnings = EarningsSummary(
      todayInr: earnings.todayInr + current.estimatedFareInr,
      weekInr: earnings.weekInr + current.estimatedFareInr,
      completedRidesToday: earnings.completedRidesToday + 1,
      pendingPayoutInr: earnings.pendingPayoutInr + current.estimatedFareInr,
      lastPayoutLabel: earnings.lastPayoutLabel,
    );

    profile = DriverProfileInfo(
      driverId: profile.driverId,
      fullName: profile.fullName,
      phone: profile.phone,
      verificationState: profile.verificationState,
      identityVerified: profile.identityVerified,
      licenseNumber: profile.licenseNumber,
      licenseVerified: profile.licenseVerified,
      rating: profile.rating,
      totalCompletedRides: profile.totalCompletedRides + 1,
    );

    _addNotification(
      'RIDE_COMPLETED',
      'Handover Verified & Ride Completed',
      '${current.childName} handed over safely. ₹${current.estimatedFareInr} added to today\'s earnings.',
    );
    return updated;
  }

  void reportDemoIncident({
    required String category,
    required String summary,
  }) {
    _addNotification(
      'INCIDENT_$category',
      'Incident Reported: $category',
      '$summary (Simulated Demo Mode — logged locally)',
    );
  }

  DemoRideRecord _requireRide(String rideId) {
    final found = findRide(rideId);
    if (found == null) {
      throw StateError('Demo ride not found: $rideId');
    }
    return found;
  }

  DirectRideView _copyDirectRide(
    DirectRideView src, {
    String? status,
    LocationPoint? location,
  }) {
    return DirectRideView(
      id: src.id,
      childDisplayCode: src.childDisplayCode,
      pickupAddress: src.pickupAddress,
      dropoffAddress: src.dropoffAddress,
      status: status ?? src.status,
      driverName: src.driverName,
      autoRegistration: src.autoRegistration,
      pickupVerificationCode: src.pickupVerificationCode,
      handoverVerificationCode: src.handoverVerificationCode,
      location: location ?? src.location,
      freshness: src.freshness,
    );
  }

  String _formatTime(DateTime dt) {
    final hour12 = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
    final minute = dt.minute.toString().padLeft(2, '0');
    final suffix = dt.hour >= 12 ? 'PM' : 'AM';
    return '$hour12:$minute $suffix';
  }
}
