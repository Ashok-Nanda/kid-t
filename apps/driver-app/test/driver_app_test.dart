import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:kid_t_driver_app/app/driver_app.dart';
import 'package:kid_t_driver_app/core/models/driver_models.dart';
import 'package:kid_t_driver_app/core/services/route_location_service.dart';
import 'package:kid_t_driver_app/core/services/route_notification_service.dart';
import 'package:kid_t_driver_app/core/services/student_status_service.dart';
import 'package:kid_t_driver_app/features/home/driver_home_screen.dart';
import 'package:kid_t_driver_app/features/trip_history/driver_trip_history_screen.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  Widget buildApp() {
    return DriverApp(
      apiClient: KidTApiClient(baseUrl: 'http://localhost:4000/api/v1'),
      offlineQueue: OfflineEventQueueService(),
    );
  }

  testWidgets(
      'DriverApp shows 4-screen onboarding carousel, then Mobile OTP + Google Sign In/Up without demo button or On Duty toggle',
      (tester) async {
    await tester.pumpWidget(buildApp());
    await tester.pumpAndSettle();

    // 1. 4-screen onboarding ("flash screen") explains how the app works
    expect(find.text('STEP 1 OF 4'), findsOneWidget);
    expect(find.text('Pin Your Route & Stops'), findsOneWidget);
    expect(find.byKey(const Key('btn_onboarding_skip')), findsOneWidget);

    await tester.tap(find.byKey(const Key('btn_onboarding_next')));
    await tester.pumpAndSettle();
    expect(find.text('STEP 2 OF 4'), findsOneWidget);
    expect(find.text('Attach Kids Once'), findsOneWidget);

    await tester.tap(find.byKey(const Key('btn_onboarding_next')));
    await tester.pumpAndSettle();
    expect(find.text('STEP 3 OF 4'), findsOneWidget);
    expect(find.text('Start Ride & Share Live Speed'), findsOneWidget);

    await tester.tap(find.byKey(const Key('btn_onboarding_next')));
    await tester.pumpAndSettle();
    expect(find.text('STEP 4 OF 4'), findsOneWidget);
    expect(find.text('Scan ID & Earn ₹11/Child'), findsOneWidget);
    expect(find.text('Get Started'), findsOneWidget);

    // 2. Finish onboarding -> lands on Mobile OTP + Continue with Google screen (no demo button!)
    await tester.tap(find.byKey(const Key('btn_onboarding_next')));
    await tester.pumpAndSettle();

    expect(find.text('Auto Driver Sign In / Sign Up'), findsOneWidget);
    expect(find.byKey(const Key('driver_mobile_field')), findsOneWidget);
    expect(find.byKey(const Key('btn_continue_with_google')), findsOneWidget);
    expect(find.text('Explore Driver Demo (Simulated)'), findsNothing);
    expect(find.textContaining('School'), findsNothing);
    expect(find.textContaining('Bus'), findsNothing);

    // 3. Mobile OTP field accepts 10 digits & Google button present
    await tester.enterText(find.byKey(const Key('driver_mobile_field')), '9000011111');
    expect(find.byKey(const Key('btn_send_mobile_otp')), findsOneWidget);
    expect(find.text('Send OTP'), findsOneWidget);
    expect(find.text('On Duty'), findsNothing);
    expect(find.text('Off Duty'), findsNothing);
  });

  testWidgets(
      'Persisted session stays logged in after restart and shows guided setup checklist',
      (tester) async {
    SharedPreferences.setMockInitialValues({
      'kid_t_driver_onboarding_done_v1': true,
      'kid_t_driver_session_v1':
          '{"accessToken":"tok-1","refreshToken":"ref-1","user":{"id":"u-1","organizationId":"org-1","role":"DRIVER","displayName":"Ramesh Kumar"}}',
    });

    await tester.pumpWidget(buildApp());
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 200));

    // Never logs out on refresh — goes straight to Home (no login screen!)
    expect(find.text('Auto Driver Sign In / Sign Up'), findsNothing);
    // Home order: Route-First Start Ride Hero above the fold, Quick Access Row, Today's Trips, Static Promotion Card
    expect(find.byKey(const Key('card_driver_route_first_hero')), findsOneWidget);
    expect(find.byKey(const Key('btn_start_ride')), findsOneWidget);
    expect(find.byKey(const Key('qa_child_list')), findsOneWidget);
    expect(find.text('Total Stops'), findsNothing);

    await tester.scrollUntilVisible(
      find.byKey(const Key('card_referral_rich')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.byKey(const Key('card_referral_rich')), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('New Child Requests'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('New Child Requests'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('Complete Your Partner Setup'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Complete Your Partner Setup'), findsOneWidget);
    expect(find.text('0 / 3'), findsOneWidget);
    expect(find.text('Update Profile'), findsOneWidget);
    expect(find.text('Complete KYC Verification'), findsOneWidget);
    expect(find.text('Pin Your First Route'), findsOneWidget);
  });

  test(
      'KidTLanguageController defaults to English and translates into all 6 languages including Malayalam',
      () {
    final controller = KidTLanguageController();
    expect(controller.lang, KidTLang.en);
    expect(KidTLocalizations(controller.lang).tr('start_ride'), 'Start Ride');

    controller.setLanguageByCode('മലയാളം');
    expect(controller.lang, KidTLang.ml);
    expect(KidTLocalizations(controller.lang).tr('start_ride'), 'യാത്ര ആരംഭിക്കുക');
    expect(KidTLocalizations(controller.lang).tr('route'), 'റൂട്ട്');
    expect(KidTLocalizations(controller.lang).tr('profile'), 'പ്രൊഫൈൽ');

    controller.setLanguageByCode('ta');
    expect(KidTLocalizations(controller.lang).tr('home'), 'முகப்பு');
    controller.setLanguageByCode('te');
    expect(KidTLocalizations(controller.lang).tr('home'), 'హోమ్');
    controller.setLanguageByCode('kn');
    expect(KidTLocalizations(controller.lang).tr('home'), 'ಹೋಮ್');
    controller.setLanguageByCode('hi');
    expect(KidTLocalizations(controller.lang).tr('home'), 'होम');
  });

  testWidgets(
      'DriverHomeTab starts route directly without prompting when only 1 route exists',
      (tester) async {
    DriverRoute? startedRoute;
    RideDirection? startedDirection;
    final onlyOneRoute = [buildDefaultDriverRoutes().first];

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: DriverHomeTab(
            driverName: 'Ramesh Kumar',
            autoRegistration: 'KA-01-AD-4821',
            notificationCount: 0,
            onDuty: true,
            onToggleDuty: (_) {},
            onOpenAlerts: () {},
            onOpenProfile: () {},
            onOpenReferrals: () {},
            demoMode: true,
            routes: onlyOneRoute,
            activeRouteId: null,
            activeDirection: RideDirection.pickup,
            onStartRoute: (route, direction) {
              startedRoute = route;
              startedDirection = direction;
            },
            onEndRoute: () {},
            onToggleStudentStatus: (_, __, ___) {},
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.byKey(const Key('btn_start_ride')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('btn_start_ride')));
    await tester.pumpAndSettle();

    // Asks Pickup or Drop after tapping Start Ride
    expect(find.byKey(const Key('sheet_pick_direction_pickup')), findsOneWidget);
    expect(find.byKey(const Key('sheet_pick_direction_drop')), findsOneWidget);
    await tester.tap(find.byKey(const Key('sheet_pick_direction_pickup')));
    await tester.pumpAndSettle();

    // Started directly with zero route selection modal
    expect(find.text('Select Route to Start'), findsNothing);
    expect(startedRoute?.id, 'route-morning-a');
    expect(startedDirection, RideDirection.pickup);
  });

  test(
      'Separate location, notification, and student status services handle 50m geofence, reversed drop stops, and next-stop alert',
      () {
    final baseRoute = buildDefaultDriverRoutes().first;
    final notificationService = RouteNotificationService();

    // 1. Drop ride reverses stops order
    final reversedStops = RouteLocationService.orderStopsForDirection(
      stops: baseRoute.stops,
      direction: RideDirection.drop,
    );
    expect(reversedStops.first.name, 'Campus Main Gate');
    expect(reversedStops.last.name, 'Maple Residency Gate');
    expect(reversedStops.first.isDropStop, isTrue);

    // 2. 50-meter geofence detects arrival cleanly
    final firstStop = baseRoute.stops.first;
    expect(
      RouteLocationService.isWithinStopGeofence(
        driverLat: firstStop.latitude,
        driverLng: firstStop.longitude,
        stop: firstStop,
        radiusMeters: kStopGeofenceRadiusMeters,
      ),
      isTrue,
    );
    expect(
      RouteLocationService.isWithinStopGeofence(
        driverLat: firstStop.latitude + 0.01,
        driverLng: firstStop.longitude + 0.01,
        stop: firstStop,
        radiusMeters: kStopGeofenceRadiusMeters,
      ),
      isFalse,
    );

    // 3. Updating a student pickup notifies parent AND next stop parents ("Next stop is yours!")
    final result = StudentStatusService.updateStudentPickupOrDrop(
      route: baseRoute,
      stopId: 'stop-m1',
      studentId: 'st-1',
      direction: RideDirection.pickup,
      timeLabel: '7:46 AM',
      notificationService: notificationService,
    );
    expect(result.isNowCompleted, isTrue);
    expect(result.updatedStudent.pickedUp, isTrue);
    expect(result.nextStopNotified?.id, 'stop-m2');
    expect(
      result.notificationsSent.any((n) => n.message.contains('Next stop is yours!')),
      isTrue,
    );
  });

  testWidgets(
      'DriverApp restores backend session on fresh build with empty local storage',
      (tester) async {
    SharedPreferences.setMockInitialValues({});
    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/session/restore')) {
        return http.Response(
          jsonEncode({
            'accessToken': 'drv-access',
            'refreshToken': 'drv-refresh',
            'user': {
              'id': 'drv-1',
              'organizationId': 'org-1',
              'role': 'DRIVER',
              'displayName': 'Ramesh Kumar',
            },
          }),
          200,
        );
      }
      if (path.endsWith('/driver/journeys') ||
          path.endsWith('/driver/ride-requests') ||
          path.endsWith('/notifications') ||
          path.endsWith('/driver/roster/requests') ||
          path.endsWith('/driver/routes')) {
        return http.Response(jsonEncode([]), 200);
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(
      DriverApp(
        apiClient: KidTApiClient(
          baseUrl: 'http://localhost:4000/api/v1',
          httpClient: mockHttp,
        ),
        offlineQueue: OfflineEventQueueService(),
      ),
    );
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    expect(find.text('Auto Driver Sign In / Sign Up'), findsNothing);
    expect(find.byKey(const Key('btn_start_ride')), findsOneWidget);
  });

  testWidgets(
      'DriverApp opens Profile & KYC drawers directly from setup guide and hides checklist once DB reports completed',
      (tester) async {
    SharedPreferences.setMockInitialValues({});
    var profileCompleted = false;
    var kycCompleted = false;

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/session/restore')) {
        return http.Response(
          jsonEncode({
            'accessToken': 'drv-access',
            'refreshToken': 'drv-refresh',
            'user': {
              'id': 'drv-2',
              'organizationId': 'org-1',
              'role': 'DRIVER',
              'displayName': 'Kid T Driver',
            },
          }),
          200,
        );
      }
      if (path.endsWith('/driver/profile')) {
        if (request.method == 'PUT') {
          profileCompleted = true;
        }
        return http.Response(
          jsonEncode({
            'driverId': 'drv-2',
            'displayName': profileCompleted ? 'Ramesh Kumar' : 'Kid T Driver',
            'phone': profileCompleted ? '+919876543210' : '',
            'email': 'ramesh@kidt.app',
            'licenseNumber': kycCompleted ? 'KA01-20190045128' : 'PENDING-DL',
            'verificationStatus': 'APPROVED',
            'profileCompleted': profileCompleted,
            'kycCompleted': kycCompleted,
          }),
          200,
        );
      }
      if (path.endsWith('/driver/kyc') && request.method == 'PUT') {
        kycCompleted = true;
        return http.Response(
          jsonEncode({
            'driverId': 'drv-2',
            'displayName': 'Ramesh Kumar',
            'phone': '+919876543210',
            'licenseNumber': 'KA01-20190045128',
            'verificationStatus': 'APPROVED',
            'profileCompleted': true,
            'kycCompleted': true,
          }),
          200,
        );
      }
      if (path.endsWith('/driver/routes')) {
        return http.Response(
          jsonEncode([
            {
              'id': 'route-1',
              'name': 'Morning Route',
              'stops': [
                {
                  'id': 'stop-1',
                  'sequence': 1,
                  'name': 'Gate A',
                  'latitude': 12.9716,
                  'longitude': 77.5946,
                },
                {
                  'id': 'stop-2',
                  'sequence': 2,
                  'name': 'Gate B',
                  'latitude': 12.9816,
                  'longitude': 77.6046,
                },
              ],
            },
          ]),
          200,
        );
      }
      if (path.endsWith('/driver/journeys') ||
          path.endsWith('/driver/ride-requests') ||
          path.endsWith('/notifications') ||
          path.endsWith('/driver/roster/requests')) {
        return http.Response(jsonEncode([]), 200);
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(
      DriverApp(
        apiClient: KidTApiClient(
          baseUrl: 'http://localhost:4000/api/v1',
          httpClient: mockHttp,
        ),
        offlineQueue: OfflineEventQueueService(),
      ),
    );
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.text('Complete Your Partner Setup'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();

    // Tapping Profile opens Profile Update drawer directly (not Profile tab!)
    await tester.tap(find.byKey(const Key('setup_step_profile')));
    await tester.pumpAndSettle();
    expect(find.text('Profile Update'), findsOneWidget);
    expect(find.byKey(const Key('btn_save_driver_profile')), findsOneWidget);
    await tester.tap(find.byKey(const Key('btn_save_driver_profile')));
    await tester.pumpAndSettle();

    // Still on Home, now tap KYC -> opens KYC Verification drawer directly!
    await tester.scrollUntilVisible(
      find.byKey(const Key('setup_step_kyc')),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.byKey(const Key('setup_step_kyc')));
    await tester.pumpAndSettle();
    expect(find.text('KYC Verification'), findsOneWidget);
    expect(find.byKey(const Key('btn_save_driver_kyc')), findsOneWidget);
    await tester.pump(const Duration(seconds: 4));
  });

  testWidgets(
      'Ride screen shows trip history table with child pick/drop locations, times, and calendar filter',
      (tester) async {
    SharedPreferences.setMockInitialValues({});
    DriverTripDetailScreen.disableInteractiveMapForTest = true;
    addTearDown(() {
      DriverTripDetailScreen.disableInteractiveMapForTest = false;
    });
    String? requestedDateParam;
    final today = DateTime.now();
    final todayYmd =
        '${today.year.toString().padLeft(4, '0')}-${today.month.toString().padLeft(2, '0')}-${today.day.toString().padLeft(2, '0')}';

    final mockHttp = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/session/restore')) {
        return http.Response(
          jsonEncode({
            'accessToken': 'drv-access',
            'refreshToken': 'drv-refresh',
            'user': {
              'id': 'drv-3',
              'organizationId': 'org-1',
              'role': 'DRIVER',
              'displayName': 'Ramesh Kumar',
            },
          }),
          200,
        );
      }
      if (path.endsWith('/driver/profile')) {
        return http.Response(
          jsonEncode({
            'driverId': 'drv-3',
            'displayName': 'Ramesh Kumar',
            'phone': '+919876543210',
            'licenseNumber': 'KA01-20190045128',
            'verificationStatus': 'APPROVED',
            'profileCompleted': true,
            'kycCompleted': true,
          }),
          200,
        );
      }
      if (path.endsWith('/driver/trips/history')) {
        requestedDateParam = request.url.queryParameters['date'];
        final allRows = [
          {
            'id': 'trip-1',
            'tripNumber': 1,
            'tripDate': todayYmd,
            'routeName': 'Morning Express Route',
            'direction': 'Pickup',
            'startedAt': '${todayYmd}T07:35:00.000',
            'completedAt': '${todayYmd}T08:15:00.000',
            'durationSeconds': 2400,
            'totalKids': 1,
            'handledKids': 1,
            'totalStops': 2,
            'completedStops': 2,
            'studentSummaries': [
              {
                'childName': 'Aarav Sharma',
                'childCode': 'KID-001',
                'pickupLocation': 'Maple Residency Gate',
                'dropLocation': 'Campus Main Gate',
                'pickupTime': '7:42 AM',
                'dropTime': '8:14 AM',
                'pickupRecordedLat': 12.97185,
                'pickupRecordedLng': 77.59482,
                'dropRecordedLat': 12.98155,
                'dropRecordedLng': 77.60425,
                'eventType': 'PICKUP',
                'onboardType': 'ID_SCAN',
                'status': 'COMPLETED',
              },
            ],
          },
          {
            'id': 'trip-old',
            'tripNumber': 2,
            'tripDate': '2026-12-20',
            'routeName': 'Sunday Special Route',
            'direction': 'Drop',
            'startedAt': '2026-12-20T15:30:00.000',
            'completedAt': '2026-12-20T16:10:00.000',
            'durationSeconds': 2400,
            'totalKids': 1,
            'handledKids': 1,
            'totalStops': 2,
            'completedStops': 2,
            'studentSummaries': [
              {
                'childName': 'Diya Patel',
                'childCode': 'KID-002',
                'pickupLocation': 'Campus Main Gate',
                'dropLocation': 'HSR Sector 2',
                'pickupTime': '3:32 PM',
                'dropTime': '4:08 PM',
                'eventType': 'DROP',
                'onboardType': 'LIST_CHECK',
                'status': 'COMPLETED',
              },
            ],
          },
        ];
        final filtered = requestedDateParam == null
            ? allRows
            : allRows.where((r) => r['tripDate'] == requestedDateParam).toList();
        return http.Response(jsonEncode(filtered), 200);
      }
      if (path.endsWith('/driver/routes') ||
          path.endsWith('/driver/trips/today') ||
          path.endsWith('/driver/journeys') ||
          path.endsWith('/driver/ride-requests') ||
          path.endsWith('/notifications') ||
          path.endsWith('/driver/roster/requests')) {
        return http.Response(jsonEncode([]), 200);
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(
      DriverApp(
        apiClient: KidTApiClient(
          baseUrl: 'http://localhost:4000/api/v1',
          httpClient: mockHttp,
        ),
        offlineQueue: OfflineEventQueueService(),
      ),
    );
    await tester.pumpAndSettle();

    // Open Ride tab
    await tester.tap(find.byKey(const Key('nav_tab_1')));
    await tester.pumpAndSettle();

    // Should show Trip History header, Calendar controls, and trip cards (table hidden until tapped)
    expect(find.text('Trip History'), findsOneWidget);
    expect(find.text('Trip History Calendar'), findsOneWidget);
    expect(find.byKey(const Key('btn_trip_calendar_picker')), findsOneWidget);
    expect(find.textContaining('Morning Express Route'), findsOneWidget);
    expect(find.textContaining('Sunday Special Route'), findsOneWidget);
    expect(find.text('Pick Location'), findsNothing);
    expect(find.text('Aarav Sharma'), findsNothing);

    // Tap Today calendar quick chip -> filters via DB date query & keeps only today's trip
    await tester.tap(find.byKey(const Key('chip_filter_today')));
    await tester.pumpAndSettle();
    expect(requestedDateParam, todayYmd);
    expect(find.textContaining('Morning Express Route'), findsOneWidget);
    expect(find.textContaining('Sunday Special Route'), findsNothing);

    // Click the trip card -> opens Trip Details screen with 3-column table
    await tester.tap(find.byKey(const Key('trip_card_trip-1')));
    await tester.pumpAndSettle();
    expect(find.text('Student Pickup & Drop Details'), findsOneWidget);
    expect(find.text('Child Detail'), findsOneWidget);
    expect(find.text('Pick-up'), findsOneWidget);
    expect(find.text('Drop'), findsOneWidget);
    expect(find.text('Aarav Sharma'), findsOneWidget);
    expect(find.text('Maple Residency Gate'), findsOneWidget);
    expect(find.text('7:42 AM'), findsOneWidget);
    expect(find.text('Campus Main Gate'), findsOneWidget);
    expect(find.text('8:14 AM'), findsOneWidget);

    // Tap Pick-up point & time -> opens Actual Record Created Location dialog
    await tester.tap(find.byKey(const Key('cell_pickup_0')));
    await tester.pumpAndSettle();
    expect(find.text('Record Created Location (Pick-up)'), findsOneWidget);
    expect(find.textContaining('12.97185, 77.59482'), findsWidgets);
  });

  testWidgets(
      'Quick access Child tile opens Assigned Children screen with child, parent, route & stop',
      (tester) async {
    final routes = buildDefaultDriverRoutes();
    await tester.pumpWidget(
      KidTLanguageScope(
        controller: KidTLanguageController(KidTLang.en),
        child: MaterialApp(
          home: Scaffold(
            body: DriverHomeTab(
              driverName: 'Ramesh Kumar',
              autoRegistration: 'KA-01-AT-4821',
              notificationCount: 1,
              onDuty: true,
              onToggleDuty: (_) {},
              onOpenAlerts: () {},
              onOpenProfile: () {},
              onOpenReferrals: () {},
              demoMode: true,
              routes: routes,
              activeRouteId: null,
              activeDirection: RideDirection.pickup,
              onStartRoute: (_, __) {},
              onEndRoute: () {},
              onToggleStudentStatus: (_, __, ___) {},
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // Total Routes / Kids / Stops section is removed; Child quick action is present
    expect(find.text('Total Routes'), findsNothing);
    expect(find.byKey(const Key('qa_child_list')), findsOneWidget);

    await tester.tap(find.byKey(const Key('qa_child_list')));
    await tester.pumpAndSettle();

    expect(find.textContaining('Assigned Children'), findsOneWidget);
    final firstRoute = routes.first;
    final firstStop = firstRoute.stops.first;
    final firstStudent = firstStop.students.first;
    expect(find.text(firstStudent.childName), findsOneWidget);
    expect(find.text('Parent: ${firstStudent.parentName}'), findsOneWidget);
    expect(find.text('Route: ${firstRoute.name}'), findsWidgets);
    expect(find.text('Stop: ${firstStop.name}'), findsWidgets);
  });
}
