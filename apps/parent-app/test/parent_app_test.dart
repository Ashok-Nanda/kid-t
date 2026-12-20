import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'package:kid_t_parent_app/main.dart';

ParentApp _buildApp() => ParentApp(
      apiClient: KidTApiClient(baseUrl: 'http://localhost:4000/api/v1'),
    );

void main() {
  testWidgets(
      'ParentApp renders brand header, guardian sign-in form, and Explore Interactive Demo CTA',
      (tester) async {
    await tester.pumpWidget(_buildApp());

    expect(find.text('Kid T — Parent'), findsOneWidget);
    expect(find.text('Explore Interactive Demo (Simulated)'), findsOneWidget);
    expect(find.text('Guardian Sign In'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
  });

  testWidgets('Mobile OTP toggle validates mobile number and verifies demo OTP',
      (tester) async {
    await tester.pumpWidget(_buildApp());

    await tester.ensureVisible(find.text('Mobile OTP'));
    await tester.tap(find.text('Mobile OTP'));
    await tester.pumpAndSettle();

    expect(find.text('Mobile Login / Register'), findsOneWidget);

    await tester.ensureVisible(find.text('Send Verification Code'));
    await tester.tap(find.text('Send Verification Code'));
    await tester.pumpAndSettle();
    expect(find.text('Enter a valid 10-digit mobile number'), findsOneWidget);

    await tester.enterText(find.byType(TextFormField).first, '9876543210');
    await tester.tap(find.text('Send Verification Code'));
    await tester.pumpAndSettle();

    expect(find.text('OTP Verification'), findsOneWidget);
    await tester.enterText(find.byType(TextFormField).first, '123456');
    await tester.ensureVisible(find.text('Verify & Continue'));
    await tester.tap(find.text('Verify & Continue'));
    await tester.pumpAndSettle();

    expect(
      find.text('Simulated Demo Mode — Synthetic rides & GPS (not live)'),
      findsOneWidget,
    );
    expect(find.text('Hello, Ananya!'), findsOneWidget);
  });

  testWidgets(
      'Interactive Demo Mode shows Home Dashboard, Track My Kid 10-stage bar, Notifications filters, and Profile',
      (tester) async {
    await tester.pumpWidget(_buildApp());

    await tester.tap(find.text('Explore Interactive Demo (Simulated)'));
    await tester.pumpAndSettle();

    // Persistent demo banner + Home Dashboard
    expect(
      find.text('Simulated Demo Mode — Synthetic rides & GPS (not live)'),
      findsOneWidget,
    );
    expect(find.text("Today's Auto Ride"), findsOneWidget);
    expect(find.text('Book an Auto Ride'), findsOneWidget);

    // Scroll to child cards section
    await tester.scrollUntilVisible(
      find.text('Aarav Sharma'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Aarav Sharma'), findsOneWidget);

    // Navigate to Track My Kid tab
    await tester.tap(find.text('Track'));
    await tester.pumpAndSettle();

    expect(find.text('Simulated GPS (Demo Only)'), findsOneWidget);

    // Advance simulated stage
    await tester.tap(find.textContaining('Simulate Next Stage:'));
    await tester.pumpAndSettle();
    expect(find.text('Arrived at Pickup'), findsOneWidget);

    // Scroll down to verify Pickup OTP, Handover OTP, and 10-Stage Status Bar
    await tester.scrollUntilVisible(
      find.text('PICKUP OTP'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('PICKUP OTP'), findsOneWidget);
    expect(find.text('HANDOVER OTP'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('10-Stage Auto Ride Progress'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('10-Stage Auto Ride Progress'), findsOneWidget);

    // Navigate to Notifications tab and test filter chips
    await tester.tap(find.text('Notifications').last);
    await tester.pumpAndSettle();
    expect(find.text('All'), findsOneWidget);
    expect(find.text('Alerts'), findsOneWidget);
    expect(find.text('Updates'), findsOneWidget);

    await tester.tap(find.text('Alerts'));
    await tester.pumpAndSettle();
    expect(find.textContaining('Lock-screen-safe alerts'), findsOneWidget);

    // Navigate to Profile tab
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    expect(find.text('Simulated Demo Account'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('Help & Report an Issue'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Help & Report an Issue'), findsOneWidget);
  });

  testWidgets('Book an Auto Ride 4-step flow confirms ride and opens Track My Kid',
      (tester) async {
    await tester.pumpWidget(_buildApp());

    await tester.tap(find.text('Explore Interactive Demo (Simulated)'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Book an Auto Ride'));
    await tester.pumpAndSettle();

    // Step 1: Choose Child
    expect(find.text('Step 1 of 4 · Choose Child'), findsOneWidget);
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();

    // Step 2: Pickup & Drop-off
    expect(find.text('Step 2 of 4 · Pickup & Drop-off'), findsOneWidget);
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();

    // Step 3: Verified Auto Driver
    expect(find.text('Step 3 of 4 · Verified Auto Driver'), findsOneWidget);
    expect(find.text('Ramesh Kumar'), findsOneWidget);
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();

    // Step 4: Confirm Request
    expect(find.text('Step 4 of 4 · Confirm Request'), findsOneWidget);
    await tester.tap(find.text('Confirm Ride Request'));
    await tester.pumpAndSettle();

    // Lands on Track My Kid
    expect(find.text('Driver Assigned'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('10-Stage Auto Ride Progress'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('10-Stage Auto Ride Progress'), findsOneWidget);
  });

  testWidgets('My Children, Saved Addresses, and Ride History screens work end-to-end',
      (tester) async {
    await tester.pumpWidget(_buildApp());

    await tester.tap(find.text('Explore Interactive Demo (Simulated)'));
    await tester.pumpAndSettle();

    // Open Profile -> My Children
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('My Children'));
    await tester.pumpAndSettle();
    expect(find.text('Registered Children (2)'), findsOneWidget);

    // Add a new child
    await tester.tap(find.text('Add Child'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Child Full Name'),
      'Kabir Sharma',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Age (years)'),
      '7',
    );
    await tester.ensureVisible(find.text('Save Child'));
    await tester.tap(find.text('Save Child'));
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.text('Kabir Sharma'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Kabir Sharma'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();

    // Open Saved Addresses and add a new address
    await tester.tap(find.text('Saved Addresses'));
    await tester.pumpAndSettle();
    expect(find.text('Authorized Locations (4)'), findsOneWidget);

    await tester.tap(find.text('Add Address'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Short Label'),
      'Tennis Coaching Center',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Full Street Address'),
      'Plot 22, Park View Road, West Zone',
    );
    await tester.ensureVisible(find.text('Save Address'));
    await tester.tap(find.text('Save Address'));
    await tester.pumpAndSettle();

    await tester.scrollUntilVisible(
      find.text('Tennis Coaching Center'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Tennis Coaching Center'), findsOneWidget);
    await tester.pageBack();
    await tester.pumpAndSettle();

    // Open Ride History (scroll clear of bottom bar/snackbar)
    await tester.drag(find.byType(ListView).first, const Offset(0, -180));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Ride History'));
    await tester.pumpAndSettle();
    expect(find.text('Past Auto Rides (3)'), findsOneWidget);
  });
}
