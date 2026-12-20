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
    expect(find.text('Trust. Track. Transparency.'), findsAtLeastNWidgets(1));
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
    expect(find.text('Trust. Track. Transparency.'), findsOneWidget);
    expect(find.text("Today's Auto Ride"), findsOneWidget);
    expect(find.text('Link Auto Driver & Assign Stop'), findsOneWidget);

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
    expect(find.text('32 km/h'), findsOneWidget);
    // 2-Minute Stop Arrival Countdown is visible while driver is en route to pickup
    expect(
      find.textContaining('Auto arriving at your stop in ~'),
      findsOneWidget,
    );

    // Advance simulated stage (scroll clear of bottom navigation bar)
    await tester.drag(find.byType(ListView).first, const Offset(0, -180));
    await tester.pumpAndSettle();
    await tester.tap(find.textContaining('Simulate Next Stage:'));
    await tester.pumpAndSettle();
    expect(find.text('Arrived at Pickup'), findsOneWidget);

    // Scroll down to verify Student ID Card Scan section and 10-Stage Status Bar
    await tester.scrollUntilVisible(
      find.text('Student ID Card Scan'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Student ID Card Scan'), findsOneWidget);
    expect(find.text('PICKUP ID SCAN'), findsOneWidget);
    expect(find.text('DROP-OFF ID SCAN'), findsOneWidget);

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

  testWidgets(
      'Link Auto Driver & Assign Stop 4-step one-time setup links driver and opens Track My Kid',
      (tester) async {
    await tester.pumpWidget(_buildApp());

    await tester.tap(find.text('Explore Interactive Demo (Simulated)'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Link Auto Driver & Assign Stop'));
    await tester.pumpAndSettle();

    // Step 1: Choose Child
    expect(find.text('Step 1 of 4 · Choose Child'), findsOneWidget);
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();

    // Step 2: Auto Driver Mobile & Driver Accepts Child
    expect(find.text('Step 2 of 4 · Auto Driver Mobile'), findsOneWidget);
    expect(find.text('Ramesh Kumar'), findsOneWidget);
    expect(find.text('Driver Accepts Child'), findsOneWidget);
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();

    // Step 3: Assign Route Stops
    expect(find.text('Step 3 of 4 · Assign Route Stops'), findsOneWidget);
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();

    // Step 4: Confirm One-Time Link
    expect(find.text('Step 4 of 4 · Confirm One-Time Link'), findsOneWidget);
    await tester.tap(find.text('Confirm Driver Link'));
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

    // Open Saved Addresses and add a new address (scroll clear of bottom bar/snackbar)
    await tester.drag(find.byType(ListView).first, const Offset(0, -180));
    await tester.pumpAndSettle();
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

  testWidgets(
      'Refer & Earn invites a friend (Waiting for Subscription 0 pts) and credits +500 pts once subscribed',
      (tester) async {
    await tester.pumpWidget(_buildApp());

    await tester.tap(find.text('Explore Interactive Demo (Simulated)'));
    await tester.pumpAndSettle();

    // Gold Coin Points pill in Home top bar shows initial 500 points
    expect(find.text('500'), findsOneWidget);
    await tester.tap(find.text('500'));
    await tester.pumpAndSettle();

    // Refer & Earn screen renders with referral code and initial 500 pts
    expect(find.text('Refer & Earn'), findsOneWidget);
    expect(find.text('KIDT-ANANYA'), findsOneWidget);
    expect(find.text('500 pts'), findsOneWidget);

    // Invite a new parent
    await tester.scrollUntilVisible(
      find.text('Send Invite'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, "Friend's Full Name"),
      'Kavita Nair',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Mobile Number or Email'),
      '9876543211',
    );
    await tester.ensureVisible(find.text('Send Invite'));
    await tester.tap(find.text('Send Invite'));
    await tester.pumpAndSettle();

    // Friend appears with "Waiting for Subscription (0 pts)"
    await tester.scrollUntilVisible(
      find.text('Kavita Nair'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Kavita Nair'), findsOneWidget);
    expect(
      find.text('Waiting for Subscription (0 pts)'),
      findsAtLeastNWidgets(1),
    );

    // Simulate friend subscribing -> status becomes Subscribed (+500 pts) & balance increases to 1000 pts
    await tester.scrollUntilVisible(
      find.text('Simulate Friend Subscribing (+500 pts)').first,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.text('Simulate Friend Subscribing (+500 pts)').first);
    await tester.pumpAndSettle();

    expect(find.text('Subscribed (+500 pts)'), findsAtLeastNWidgets(2));

    // Scroll back to top to verify Gold Coin balance updated to 1000 pts
    await tester.drag(find.byType(ListView).first, const Offset(0, 800));
    await tester.pumpAndSettle();
    expect(find.text('1000 pts'), findsOneWidget);

    // Return to Home and verify top bar Gold Coin pill shows 1000
    await tester.pageBack();
    await tester.pumpAndSettle();
    expect(find.text('1000'), findsOneWidget);
  });
}
