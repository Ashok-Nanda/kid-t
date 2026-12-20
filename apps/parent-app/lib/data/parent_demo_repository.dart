import '../models/parent_demo_models.dart';

/// Isolated synthetic demo data for Interactive Demo Mode.
/// Replaceable with live backend API calls without modifying UI widgets.
class ParentDemoRepository {
  static const String demoParentName = 'Ananya Sharma';
  static const String demoParentPhone = '+91 98765 43210';
  static const String demoParentEmail = 'ananya.sharma@kidt-demo.example';
  static const String demoReferralCode = 'KIDT-ANANYA';
  static const int referralRewardPoints = 500;

  static List<ParentReferralRecord> initialReferrals() {
    final now = DateTime.now();
    return [
      ParentReferralRecord(
        id: 'ref-demo-1',
        referredName: 'Priya Menon',
        referredContactMasked: '98****41',
        status: ReferralStatus.subscribed,
        pointsAwarded: referralRewardPoints,
        createdAt: now.subtract(const Duration(days: 5)),
        subscribedAt: now.subtract(const Duration(days: 3)),
      ),
      ParentReferralRecord(
        id: 'ref-demo-2',
        referredName: 'Sneha Reddy',
        referredContactMasked: '91****78',
        status: ReferralStatus.waitingForSubscription,
        pointsAwarded: 0,
        createdAt: now.subtract(const Duration(days: 1)),
      ),
    ];
  }

  static String maskContact(String raw) {
    final trimmed = raw.trim();
    if (trimmed.length <= 4) return '****';
    return '${trimmed.substring(0, 2)}****${trimmed.substring(trimmed.length - 2)}';
  }

  static List<ParentChildProfile> initialChildren() => const [
        ParentChildProfile(
          id: 'child-1',
          displayCode: 'KT-CH-101',
          fullName: 'Aarav Sharma',
          ageYears: 8,
          careNotes: 'Prefers window seat. Confirm boarding via Student ID Card Scan.',
          relationship: 'Mother',
          preferredPickupLabel: 'Home — Green Park',
        ),
        ParentChildProfile(
          id: 'child-2',
          displayCode: 'KT-CH-102',
          fullName: 'Diya Sharma',
          ageYears: 6,
          careNotes: 'Carries blue backpack. Wait inside apartment gate until handover.',
          relationship: 'Mother',
          preferredPickupLabel: 'Home — Green Park',
        ),
      ];

  static List<SavedAddress> initialAddresses() => const [
        SavedAddress(
          id: 'addr-1',
          label: 'Home — Green Park',
          addressLine: 'Flat 402, Green Park Residency, North Zone',
          landmark: 'Near Main Gate Security Cabin',
          category: 'Home',
        ),
        SavedAddress(
          id: 'addr-2',
          label: 'Main Road Tuition Center',
          addressLine: '2nd Floor, Sunrise Plaza, Main Road',
          landmark: 'Opposite City Library',
          category: 'Activity',
        ),
        SavedAddress(
          id: 'addr-3',
          label: 'Grandparents Home',
          addressLine: 'Plot 18, Lotus Enclave, East Avenue',
          landmark: 'Next to Community Park',
          category: 'Family',
        ),
        SavedAddress(
          id: 'addr-4',
          label: 'Art & Music Studio',
          addressLine: '14 Harmony Lane, Indiranagar',
          landmark: 'Beside Corner Bakery',
          category: 'Activity',
        ),
      ];

  static List<VerifiedAutoDriver> verifiedDrivers() => const [
        VerifiedAutoDriver(
          id: 'drv-1',
          name: 'Ramesh Kumar',
          autoRegistration: 'TS 09 UA 4821',
          vehicleModel: 'Bajaj RE Compact (CNG)',
          rating: 4.9,
          completedRides: 312,
          etaMinutes: 4,
          estimatedFareInr: 85,
          mobileNumber: '9849012345',
        ),
        VerifiedAutoDriver(
          id: 'drv-2',
          name: 'Suresh Reddy',
          autoRegistration: 'TS 09 UB 7194',
          vehicleModel: 'Piaggio Ape City (Electric)',
          rating: 4.8,
          completedRides: 248,
          etaMinutes: 6,
          estimatedFareInr: 90,
          mobileNumber: '9849067890',
        ),
        VerifiedAutoDriver(
          id: 'drv-3',
          name: 'Venkatesh Rao',
          autoRegistration: 'TS 09 UC 3056',
          vehicleModel: 'TVS King Deluxe (CNG)',
          rating: 4.9,
          completedRides: 405,
          etaMinutes: 8,
          estimatedFareInr: 80,
          mobileNumber: '9849054321',
        ),
      ];

  static ParentRideRecord initialActiveRide() {
    final now = DateTime.now();
    return ParentRideRecord(
      id: 'ride-demo-active-1',
      childId: 'child-1',
      childName: 'Aarav Sharma',
      pickupLabel: 'Home — Green Park',
      pickupAddress: 'Flat 402, Green Park Residency, North Zone',
      dropoffLabel: 'Main Road Tuition Center',
      dropoffAddress: '2nd Floor, Sunrise Plaza, Main Road',
      stage: RideStage.driverEnRoute,
      driver: verifiedDrivers().first,
      pickupOtp: '4829',
      handoverOtp: '7315',
      scheduledTimeLabel: 'Today · 4:15 PM',
      fareInr: 85,
      updatedAt: now.subtract(const Duration(seconds: 25)),
      instructions: 'Call at main gate intercom 402 upon arrival.',
      isSimulated: true,
    );
  }

  static List<ParentRideRecord> initialRideHistory() {
    final now = DateTime.now();
    final drivers = verifiedDrivers();
    return [
      ParentRideRecord(
        id: 'ride-hist-1',
        childId: 'child-1',
        childName: 'Aarav Sharma',
        pickupLabel: 'Main Road Tuition Center',
        pickupAddress: '2nd Floor, Sunrise Plaza, Main Road',
        dropoffLabel: 'Home — Green Park',
        dropoffAddress: 'Flat 402, Green Park Residency, North Zone',
        stage: RideStage.rideCompleted,
        driver: drivers[0],
        pickupOtp: '2914',
        handoverOtp: '6042',
        scheduledTimeLabel: 'Yesterday · 6:00 PM',
        fareInr: 85,
        updatedAt: now.subtract(const Duration(days: 1)),
        pickupTimestamp: now.subtract(const Duration(days: 1, minutes: 24)),
        dropoffTimestamp: now.subtract(const Duration(days: 1, minutes: 6)),
        ratingGiven: 5,
        isSimulated: true,
      ),
      ParentRideRecord(
        id: 'ride-hist-2',
        childId: 'child-2',
        childName: 'Diya Sharma',
        pickupLabel: 'Home — Green Park',
        pickupAddress: 'Flat 402, Green Park Residency, North Zone',
        dropoffLabel: 'Art & Music Studio',
        dropoffAddress: '14 Harmony Lane, Indiranagar',
        stage: RideStage.rideCompleted,
        driver: drivers[1],
        pickupOtp: '5180',
        handoverOtp: '8423',
        scheduledTimeLabel: '2 days ago · 3:30 PM',
        fareInr: 90,
        updatedAt: now.subtract(const Duration(days: 2)),
        pickupTimestamp: now.subtract(const Duration(days: 2, minutes: 28)),
        dropoffTimestamp: now.subtract(const Duration(days: 2, minutes: 9)),
        ratingGiven: 5,
        isSimulated: true,
      ),
      ParentRideRecord(
        id: 'ride-hist-3',
        childId: 'child-1',
        childName: 'Aarav Sharma',
        pickupLabel: 'Home — Green Park',
        pickupAddress: 'Flat 402, Green Park Residency, North Zone',
        dropoffLabel: 'Grandparents Home',
        dropoffAddress: 'Plot 18, Lotus Enclave, East Avenue',
        stage: RideStage.rideCompleted,
        driver: drivers[2],
        pickupOtp: '1736',
        handoverOtp: '9251',
        scheduledTimeLabel: '4 days ago · 10:30 AM',
        fareInr: 80,
        updatedAt: now.subtract(const Duration(days: 4)),
        pickupTimestamp: now.subtract(const Duration(days: 4, minutes: 22)),
        dropoffTimestamp: now.subtract(const Duration(days: 4, minutes: 5)),
        ratingGiven: 4,
        isSimulated: true,
      ),
    ];
  }

  static List<ParentNotificationRecord> initialNotifications() {
    final now = DateTime.now();
    return [
      ParentNotificationRecord(
        id: 'notif-1',
        category: 'Alerts',
        title: 'Auto Driver En Route (Simulated)',
        body: 'Your verified auto driver is heading to the authorized pickup point. Open Kid T for ride status.',
        createdAt: now.subtract(const Duration(minutes: 2)),
      ),
      ParentNotificationRecord(
        id: 'notif-2',
        category: 'Updates',
        title: 'Student ID Card Scan Active',
        body: 'Pickup and drop-off confirmations are automatically logged with timestamp and location when your child scans their Student ID Card.',
        createdAt: now.subtract(const Duration(minutes: 6)),
      ),
      ParentNotificationRecord(
        id: 'notif-3',
        category: 'Updates',
        title: 'Previous Auto Ride Completed',
        body: 'Authorized handover was confirmed and the ride summary is saved in Ride History.',
        createdAt: now.subtract(const Duration(days: 1)),
        isRead: true,
      ),
      ParentNotificationRecord(
        id: 'notif-4',
        category: 'Alerts',
        title: 'Privacy & Lock-Screen Protection Active',
        body: 'Child names and full addresses are hidden from lock-screen alerts by default.',
        createdAt: now.subtract(const Duration(days: 2)),
        isRead: true,
      ),
    ];
  }
}
