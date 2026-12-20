import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kid_t_driver_app/main.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

void main() {
  Widget buildApp() {
    return DriverApp(
      apiClient: KidTApiClient(baseUrl: 'http://localhost:4000/api/v1'),
      offlineQueue: OfflineEventQueueService(),
    );
  }

  testWidgets(
      'DriverApp renders brand header, live sign-in form, and Simulated Demo Mode entry',
      (tester) async {
    await tester.pumpWidget(buildApp());

    expect(find.text('Kid T — Driver'), findsOneWidget);
    expect(find.text('Driver Sign In'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
    expect(find.text('Explore Driver Demo (Simulated)'), findsOneWidget);
    // Verify zero school/bus/van copy
    expect(find.textContaining('School'), findsNothing);
    expect(find.textContaining('Bus'), findsNothing);
  });

  testWidgets(
      'Demo mode shows 5-tab navigation, simulated banner, and enforces OTP for pickup & handover',
      (tester) async {
    tester.view.physicalSize = const Size(1080, 2200);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(buildApp());

    // Enter Simulated Demo Mode
    await tester.tap(find.byKey(const Key('explore_driver_demo_button')));
    await tester.pumpAndSettle();

    // Persistent Simulated Demo Mode banner
    expect(
      find.text(
        'Simulated Demo Mode — Sample rides & simulated GPS (not live)',
      ),
      findsOneWidget,
    );

    // Verify 5-tab NavigationBar
    expect(find.text('Home'), findsOneWidget);
    expect(find.text('Rides'), findsOneWidget);
    expect(find.text('Active'), findsWidgets);
    expect(find.text('Alerts'), findsOneWidget);
    expect(find.text('Profile'), findsOneWidget);

    // 1. Accept Ride
    await tester.tap(find.byKey(const Key('accept_ride_demo-ride-101')));
    await tester.pumpAndSettle();

    // Automatically switches to Active tab with Start to Pickup action
    expect(find.text('Ride Accepted'), findsOneWidget);
    expect(find.byKey(const Key('btn_start_to_pickup')), findsOneWidget);

    // 2. Start to Pickup (En Route)
    await tester.tap(find.byKey(const Key('btn_start_to_pickup')));
    await tester.pumpAndSettle();
    expect(find.text('En Route to Pickup'), findsOneWidget);

    // 3. Arrived at Pickup
    await tester.tap(find.byKey(const Key('btn_arrived_pickup')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('btn_verify_pickup_otp')), findsOneWidget);

    // 4a. Invalid Pickup OTP is rejected
    await tester.tap(find.byKey(const Key('btn_verify_pickup_otp')));
    await tester.pumpAndSettle();
    expect(find.text('Simulated Demo OTP: 4821'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('otp_code_field')), '0000');
    await tester.tap(find.byKey(const Key('otp_verify_submit')));
    await tester.pumpAndSettle();
    expect(find.textContaining('Invalid 4-digit Pickup OTP'), findsOneWidget);
    // Still at pickup verification gate
    expect(find.byKey(const Key('btn_verify_pickup_otp')), findsOneWidget);

    // 4b. Valid Pickup OTP (4821) advances to In Transit
    await tester.tap(find.byKey(const Key('btn_verify_pickup_otp')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('otp_code_field')), '4821');
    await tester.tap(find.byKey(const Key('otp_verify_submit')));
    await tester.pumpAndSettle();
    expect(find.text('In Transit'), findsOneWidget);

    // 5. Simulated GPS Ping (clearly marked simulated, never live)
    await tester.tap(find.byKey(const Key('btn_gps_ping')));
    await tester.pumpAndSettle();
    expect(find.textContaining('SIMULATED GPS (DEMO) · 1 ping(s)'), findsOneWidget);

    // 6. Arrived at Drop-off
    await tester.tap(find.byKey(const Key('btn_arrived_dropoff')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('btn_verify_handover_otp')), findsOneWidget);

    // 7a. Invalid Handover OTP is rejected
    await tester.tap(find.byKey(const Key('btn_verify_handover_otp')));
    await tester.pumpAndSettle();
    expect(find.text('Simulated Demo OTP: 7392'), findsOneWidget);
    await tester.enterText(find.byKey(const Key('otp_code_field')), '1111');
    await tester.tap(find.byKey(const Key('otp_verify_submit')));
    await tester.pumpAndSettle();
    expect(find.textContaining('Invalid 4-digit Handover OTP'), findsOneWidget);

    // 7b. Valid Handover OTP (7392) completes the ride
    await tester.tap(find.byKey(const Key('btn_verify_handover_otp')));
    await tester.pumpAndSettle();
    await tester.enterText(find.byKey(const Key('otp_code_field')), '7392');
    await tester.tap(find.byKey(const Key('otp_verify_submit')));
    await tester.pumpAndSettle();
    expect(find.text('Ride Completed Safely'), findsOneWidget);
  });

  testWidgets(
      'Demo mode Alerts/Sync and Profile tabs display queue, incident reporting, verification, auto details, and earnings',
      (tester) async {
    tester.view.physicalSize = const Size(1080, 2200);
    tester.view.devicePixelRatio = 2.0;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(buildApp());

    await tester.tap(find.byKey(const Key('explore_driver_demo_button')));
    await tester.pumpAndSettle();

    // Navigate to Rides tab and inspect History segment
    await tester.tap(find.text('Rides'));
    await tester.pumpAndSettle();
    await tester.tap(find.textContaining('History'));
    await tester.pumpAndSettle();
    expect(find.textContaining('KID-V312'), findsOneWidget);

    // Navigate to Alerts tab
    await tester.tap(find.text('Alerts'));
    await tester.pumpAndSettle();
    expect(find.text('Offline Event Sync Queue'), findsOneWidget);
    expect(find.text('Report Incident / Safety Escalation'), findsOneWidget);

    // Navigate to Profile tab
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    expect(find.text('Driver Verification Status'), findsOneWidget);
    expect(find.text('Auto-Rickshaw Details'), findsOneWidget);
    expect(find.text('KA-01-AD-4821'), findsOneWidget);
    expect(find.text('Earnings Summary'), findsOneWidget);
  });
}
