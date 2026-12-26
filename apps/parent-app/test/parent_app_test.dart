import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'package:kid_t_parent_app/app/parent_app.dart';
import 'package:kid_t_parent_app/shared/widgets/confirmation_alert_dialog.dart';
import 'package:kid_t_parent_app/core/services/attention_sound_service.dart';
import 'package:kid_t_parent_app/core/services/current_location_service.dart';
import 'package:kid_t_parent_app/core/services/mobile_push_notification_service.dart';
import 'package:shared_preferences/shared_preferences.dart';

ParentApp _buildApp({http.Client? httpClient}) => ParentApp(
      apiClient: KidTApiClient(
        baseUrl: 'http://localhost:4000/api/v1',
        httpClient: httpClient,
      ),
    );

void _seedSignedInParent() {
  SharedPreferences.setMockInitialValues({
    'kid_t_parent_onboarding_done_v1': true,
    'kid_t_parent_session_v1': jsonEncode({
      'accessToken': 'test-token',
      'refreshToken': 'test-refresh',
      'user': {
        'id': 'parent-1',
        'organizationId': 'org-1',
        'role': 'GUARDIAN',
        'displayName': 'Priya Sharma',
      },
    }),
  });
}

http.Client _mockParentApi({required List<Map<String, dynamic>> rosterLinks}) {
  return MockClient((request) async {
    final path = request.url.path;
    if (path.endsWith('/parent/children')) {
      return http.Response(
        jsonEncode([
          {
            'id': 'child-1',
            'displayCode': 'KID-101',
            'fullName': 'Aarav Sharma',
            'relationship': 'Mother',
          },
        ]),
        200,
      );
    }
    if (path.endsWith('/parent/roster')) {
      return http.Response(jsonEncode(rosterLinks), 200);
    }
    if (path.endsWith('/active-journey')) {
      return http.Response(
        jsonEncode({
          'journey': null,
          'location': null,
          'freshness': 'UNAVAILABLE',
          'milestones': [],
        }),
        200,
      );
    }
    if (path.endsWith('/live-track')) {
      return http.Response(
        jsonEncode({
          'status': 'IDLE',
          'location': null,
          'speedKmh': null,
          'countdownActive': false,
          'freshness': 'UNAVAILABLE',
          'events': [],
        }),
        200,
      );
    }
    if (path.endsWith('/notifications') ||
        path.endsWith('/parent/rides') ||
        path.endsWith('/timeline')) {
      return http.Response(jsonEncode([]), 200);
    }
    if (path.endsWith('/referrals/summary')) {
      return http.Response(
        jsonEncode({
          'referralCode': 'KIDT-123',
          'pointsBalance': 0,
          'pointsPerSubscription': 500,
          'referrals': [],
        }),
        200,
      );
    }
    return http.Response(jsonEncode({}), 200);
  });
}

void main() {
  testWidgets(
      'ParentApp shows 5 animated GIF flash screens (purple BG first) then Kid-T Parent login',
      (tester) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(_buildApp());
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));

    // Flash Screen 1: Purple BG + Less than ₹1 a day text
    expect(
      find.text("Less than ₹1 a day to monitor your child's safety."),
      findsOneWidget,
    );

    // Step through flash screens 2 -> 5
    for (final expectedTitle in [
      'Quick 1-Minute Registration',
      'Attach Your Regular Auto Driver',
      '2-Min Countdown & Pickup Alerts',
      'Full Live Tracking & Speed',
    ]) {
      await tester.tap(find.byKey(const Key('btn_parent_onboarding_next')));
      await tester.pump(const Duration(milliseconds: 400));
      await tester.pump(const Duration(milliseconds: 500));
      expect(find.text(expectedTitle), findsOneWidget);
    }

    // Finish onboarding -> redesigned Parent login screen
    await tester.tap(find.byKey(const Key('btn_parent_onboarding_next')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    expect(find.text('Kid-T Parent'), findsNothing);
    expect(
      find.text('Enter your mobile number or continue with Google.'),
      findsNothing,
    );
    expect(find.text('Mobile Number'), findsNothing);
    expect(find.text('0/10'), findsNothing);
    expect(find.byKey(const Key('btn_login_language_top_right')), findsOneWidget);
    expect(find.byKey(const Key('icon_google_original')), findsOneWidget);
    expect(find.byKey(const Key('parent_mobile_field')), findsOneWidget);
    expect(find.byKey(const Key('btn_parent_google_auth')), findsOneWidget);

    // Strictly enforce Indian mobile format (max 10 digits, must start with 6-9)
    await tester.enterText(
      find.byKey(const Key('parent_mobile_field')),
      '1234567890123',
    );
    await tester.pump();
    expect(
      find.text('Indian mobile number must start with 6, 7, 8, or 9.'),
      findsOneWidget,
    );

    await tester.enterText(
      find.byKey(const Key('parent_mobile_field')),
      '9876543210',
    );
    await tester.pump();
    // Valid 10-digit Indian mobile number (no 10/10 counter text)
    expect(find.text('10/10'), findsNothing);
    expect(
      find.text('Indian mobile number must start with 6, 7, 8, or 9.'),
      findsNothing,
    );
  });

  testWidgets(
      'Home screen shows child profile progress card (left % circle, right next step & Continue) and + icon',
      (tester) async {
    _seedSignedInParent();
    await tester.pumpWidget(
      _buildApp(httpClient: _mockParentApi(rosterLinks: const [])),
    );
    await tester.pumpAndSettle();

    expect(find.text("Today's Auto Ride"), findsNothing);
    expect(find.text('Manage'), findsNothing);
    expect(find.byKey(const Key('banner_home_step_attach_driver')), findsOneWidget);
    expect(find.byKey(const Key('profile_completion_percent')), findsOneWidget);
    expect(find.text('33%'), findsOneWidget);
    expect(find.text('Aarav Sharma'), findsWidgets);
    expect(find.text('Next: Attach Auto Driver'), findsOneWidget);
    expect(find.byKey(const Key('btn_profile_card_continue')), findsOneWidget);
    expect(find.text('Continue'), findsOneWidget);
    expect(find.byKey(const Key('btn_home_add_child_plus')), findsOneWidget);
  });

  testWidgets(
      'Home screen shows Daily Auto Ride Scheduled once driver and stops are assigned',
      (tester) async {
    _seedSignedInParent();
    await tester.pumpWidget(
      _buildApp(
        httpClient: _mockParentApi(
          rosterLinks: [
            {
              'id': 'link-1',
              'childId': 'child-1',
              'childName': 'Aarav Sharma',
              'driverName': 'Ramesh Kumar',
              'status': 'ACCEPTED',
              'routeId': 'route-1',
              'pickupStopId': 'stop-1',
              'dropStopId': 'stop-2',
            },
          ],
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Daily Auto Ride Scheduled'), findsOneWidget);
    expect(find.byKey(const Key('banner_home_step_attach_driver')), findsNothing);
    expect(find.byKey(const Key('banner_home_step_assign_stops')), findsNothing);
  });

  testWidgets(
      'ParentApp restores backend session on fresh build and only logs out after pressing Sign Out',
      (tester) async {
    SharedPreferences.setMockInitialValues({});
    var sessionActiveInBackend = true;
    var logoutCalled = false;

    final client = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/auth/session/restore')) {
        if (!sessionActiveInBackend) {
          return http.Response(jsonEncode({'message': 'Logged out'}), 401);
        }
        return http.Response(
          jsonEncode({
            'accessToken': 'restored-access',
            'refreshToken': 'restored-refresh',
            'user': {
              'id': 'parent-1',
              'organizationId': 'org-1',
              'role': 'GUARDIAN',
              'displayName': 'Priya Sharma',
            },
          }),
          200,
        );
      }
      if (path.endsWith('/auth/logout')) {
        logoutCalled = true;
        sessionActiveInBackend = false;
        return http.Response(jsonEncode({'revoked': true}), 200);
      }
      if (path.endsWith('/parent/children')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/parent/roster')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/referrals/summary')) {
        return http.Response(
          jsonEncode({
            'referralCode': 'KIDT-123',
            'pointsBalance': 0,
            'pointsPerSubscription': 500,
            'referrals': [],
          }),
          200,
        );
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(_buildApp(httpClient: client));
    await tester.pumpAndSettle();

    // Restored straight into Home without showing onboarding or login;
    // header shows parent's saved name (no greeting card)
    expect(find.text('Priya Sharma'), findsOneWidget);
    expect(find.text('Hello, Priya!'), findsNothing);
    expect(find.text('Kid-T Parent'), findsNothing);

    // Open Profile tab and tap Sign Out
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();

    final signOutBtn = find.text('Sign Out');
    await tester.scrollUntilVisible(
      signOutBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    await tester.tap(signOutBtn);
    await tester.pumpAndSettle();

    expect(logoutCalled, isTrue);
    expect(find.byKey(const Key('parent_mobile_field')), findsOneWidget);
  });

  testWidgets(
      'ParentApp plays attention sound and opens map confirmation dialog when pending manual request arrives',
      (tester) async {
    _seedSignedInParent();
    ManualConfirmationAlertDialog.disableInteractiveMapForTest = true;
    var soundPlayed = false;
    String? respondedStatus;
    AttentionSoundService.testPlayHook = () async {
      soundPlayed = true;
    };
    addTearDown(() {
      ManualConfirmationAlertDialog.disableInteractiveMapForTest = false;
      AttentionSoundService.testPlayHook = null;
    });

    final client = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/parent/children')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/parent/roster')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/notifications')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/parent/confirmations/pending')) {
        return http.Response(
          jsonEncode(
            respondedStatus == null
                ? [
                    {
                      'id': 'req-1',
                      'rideId': 'ride-1',
                      'childId': 'child-1',
                      'childName': 'Kabir',
                      'driverName': 'Ramesh Kumar',
                      'eventType': 'PICKUP',
                      'stopName': 'Maple Residency Gate',
                      'latitude': 12.9716,
                      'longitude': 77.5946,
                      'status': 'PENDING',
                    },
                  ]
                : [],
          ),
          200,
        );
      }
      if (path.endsWith('/parent/confirmations/req-1/respond')) {
        final decoded = jsonDecode(request.body) as Map<String, dynamic>;
        respondedStatus = decoded['status']?.toString();
        return http.Response(
          jsonEncode({'id': 'req-1', 'status': respondedStatus}),
          200,
        );
      }
      if (path.endsWith('/referrals/summary')) {
        return http.Response(
          jsonEncode({
            'referralCode': 'KIDT-123',
            'pointsBalance': 0,
            'pointsPerSubscription': 500,
            'referrals': [],
          }),
          200,
        );
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(_buildApp(httpClient: client));
    await tester.pumpAndSettle();

    expect(soundPlayed, isTrue);
    expect(find.text('NEEDS ATTENTION · CONFIRM NOW'), findsOneWidget);
    expect(
      find.text('Your child (Kabir) pickup — can you confirm?'),
      findsWidgets,
    );
    expect(find.textContaining('12.9716'), findsWidgets);

    await tester.tap(find.byKey(const Key('btn_accept_manual_confirm')));
    await tester.pumpAndSettle();
    expect(respondedStatus, 'CONFIRMED');

    // Let confirmation SnackBar dismiss cleanly, then sign out so poll timer stops before teardown
    await tester.pump(const Duration(seconds: 5));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    final signOutBtn = find.text('Sign Out');
    await tester.scrollUntilVisible(
      signOutBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    await tester.tap(signOutBtn);
    await tester.pumpAndSettle();
  });

  testWidgets(
      'Track screen uses 5-step fixed-driver Daily Trip Progress and larger map (no 10-stage booking flow)',
      (tester) async {
    _seedSignedInParent();
    final client = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/parent/children')) {
        return http.Response(
          jsonEncode([
            {
              'id': 'child-1',
              'displayCode': 'KID-101',
              'fullName': 'Aarav Sharma',
              'relationship': 'Mother',
            },
          ]),
          200,
        );
      }
      if (path.endsWith('/parent/roster')) {
        return http.Response(
          jsonEncode([
            {
              'id': 'link-1',
              'childId': 'child-1',
              'childName': 'Aarav Sharma',
              'driverName': 'Ramesh Kumar',
              'status': 'ACCEPTED',
              'routeId': 'route-1',
              'pickupStopId': 'stop-1',
              'dropStopId': 'stop-2',
            },
          ]),
          200,
        );
      }
      if (path.endsWith('/live-track')) {
        return http.Response(
          jsonEncode({
            'rideId': 'ride-1',
            'direction': 'TO_DESTINATION',
            'status': 'ACTIVE',
            'location': {
              'latitude': 12.974,
              'longitude': 77.596,
              'recordedAt': DateTime.now().toIso8601String(),
            },
            'speedKmh': 28,
            'etaSecondsToNextStop': 95,
            'countdownActive': true,
            'freshness': 'LIVE',
            'events': [],
          }),
          200,
        );
      }
      if (path.endsWith('/active-journey')) {
        return http.Response(
          jsonEncode({
            'journey': null,
            'location': null,
            'freshness': 'UNAVAILABLE',
            'milestones': [],
          }),
          200,
        );
      }
      if (path.endsWith('/notifications') ||
          path.endsWith('/parent/rides') ||
          path.endsWith('/timeline') ||
          path.endsWith('/parent/confirmations/pending')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/referrals/summary')) {
        return http.Response(
          jsonEncode({
            'referralCode': 'KIDT-123',
            'pointsBalance': 0,
            'pointsPerSubscription': 500,
            'referrals': [],
          }),
          200,
        );
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(_buildApp(httpClient: client));
    await tester.pumpAndSettle();

    // Track label removed from nav bar; Timeline moved to slot 2; 3rd nav is App Logo
    expect(find.text('Track'), findsNothing);
    expect(find.byKey(const Key('nav_center_app_logo')), findsOneWidget);

    // Switch to Track via center App Logo button
    await tester.tap(find.byKey(const Key('nav_center_app_logo')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    // No top header bar and no vertical Daily Trip Progress stepper
    expect(find.text('Track My Kid'), findsNothing);
    expect(find.text('Daily Trip Progress'), findsNothing);
    expect(find.text('Step 1/5'), findsOneWidget);
    expect(find.text('10-Stage Auto Ride Progress'), findsNothing);
    expect(find.textContaining('/10'), findsNothing);

    final mapSize = tester.getSize(find.byKey(const Key('parent_google_route_map')));
    expect(mapSize.height, greaterThanOrEqualTo(320.0));

    await tester.scrollUntilVisible(
      find.textContaining('Fixed Daily Auto Driver'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.textContaining('Fixed Daily Auto Driver'), findsOneWidget);

    // Switch to Referral tab: Share Your Link + Copy code (no Invite Parent form)
    await tester.tap(find.text('Referral'));
    await tester.pumpAndSettle();
    expect(find.text('1 FRIEND JOINS = 1 FREE MONTH'), findsOneWidget);
    expect(find.byKey(const Key('btn_share_referral_code')), findsOneWidget);
    expect(find.byKey(const Key('btn_copy_referral_code')), findsOneWidget);
    expect(find.text('Share Your Link'), findsOneWidget);
    expect(find.text('Send Invite'), findsNothing);

    // Open Profile tab and verify updated Profile screen
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('profile_parent_name')), findsOneWidget);
    expect(find.byKey(const Key('profile_parent_mobile')), findsOneWidget);
    expect(find.byKey(const Key('card_profile_subscription')), findsOneWidget);
    expect(find.byKey(const Key('card_profile_language')), findsOneWidget);
    expect(find.byKey(const Key('btn_profile_report_issue')), findsOneWidget);
    expect(find.byKey(const Key('btn_profile_privacy_policy')), findsOneWidget);
    final deleteBtn = find.byKey(const Key('btn_profile_delete_account'));
    await tester.scrollUntilVisible(
      deleteBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    expect(deleteBtn, findsOneWidget);

    final signOutBtn = find.byKey(const Key('btn_profile_sign_out'));
    await tester.ensureVisible(signOutBtn);
    await tester.pumpAndSettle();
    await tester.tap(signOutBtn);
    await tester.pumpAndSettle();
  });

  testWidgets(
      'Home screen shows 2-minute arrival countdown card and triggers mobile push notification',
      (tester) async {
    _seedSignedInParent();
    String? pushedTitle;
    String? pushedBody;
    AttentionSoundService.testPlayHook = () async {};
    MobilePushNotificationService.testNotifyHook = (id, title, body) async {
      pushedTitle = title;
      pushedBody = body;
    };
    addTearDown(() {
      AttentionSoundService.testPlayHook = null;
      MobilePushNotificationService.testNotifyHook = null;
    });

    final client = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/parent/children')) {
        return http.Response(
          jsonEncode([
            {
              'id': 'child-1',
              'displayCode': 'KID-101',
              'fullName': 'Aarav Sharma',
              'relationship': 'Mother',
            },
          ]),
          200,
        );
      }
      if (path.endsWith('/parent/roster')) {
        return http.Response(
          jsonEncode([
            {
              'id': 'link-1',
              'childId': 'child-1',
              'childName': 'Aarav Sharma',
              'driverName': 'Ramesh Kumar',
              'status': 'ACCEPTED',
              'routeId': 'route-1',
              'pickupStopId': 'stop-1',
              'dropStopId': 'stop-2',
            },
          ]),
          200,
        );
      }
      if (path.endsWith('/live-track')) {
        return http.Response(
          jsonEncode({
            'rideId': 'ride-countdown-1',
            'direction': 'TO_DESTINATION',
            'status': 'ACTIVE',
            'location': {
              'latitude': 12.974,
              'longitude': 77.596,
              'recordedAt': DateTime.now().toIso8601String(),
            },
            'speedKmh': 30,
            'etaSecondsToNextStop': 95,
            'countdownActive': true,
            'freshness': 'LIVE',
            'events': [],
          }),
          200,
        );
      }
      if (path.endsWith('/active-journey')) {
        return http.Response(
          jsonEncode({
            'journey': null,
            'location': null,
            'freshness': 'UNAVAILABLE',
            'milestones': [],
          }),
          200,
        );
      }
      if (path.endsWith('/notifications') ||
          path.endsWith('/parent/rides') ||
          path.endsWith('/timeline') ||
          path.endsWith('/parent/confirmations/pending')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/referrals/summary')) {
        return http.Response(
          jsonEncode({
            'referralCode': 'KIDT-123',
            'pointsBalance': 0,
            'pointsPerSubscription': 500,
            'referrals': [],
          }),
          200,
        );
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(_buildApp(httpClient: client));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    expect(find.byKey(const Key('card_two_min_countdown')), findsOneWidget);
    expect(find.textContaining('01:35'), findsWidgets);
    expect(find.byKey(const Key('banner_mobile_push_alert')), findsOneWidget);
    expect(pushedTitle, contains('2 minutes'));
    expect(pushedBody, isNotNull);

    // Stop poll timer cleanly via Sign Out
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    final signOutBtn = find.text('Sign Out');
    await tester.scrollUntilVisible(
      signOutBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    await tester.tap(signOutBtn);
    await tester.pumpAndSettle();
  });

  testWidgets(
      'Home banner flow: Add Child full screen -> auto redirect Attach Auto Driver -> Driver Profile -> Stops Map (no 3s blur)',
      (tester) async {
    _seedSignedInParent();
    final createdChildren = <Map<String, dynamic>>[];

    final client = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/parent/children') && request.method == 'POST') {
        final created = {
          'id': 'child-new-1',
          'displayCode': 'KID-201',
          'fullName': 'Aarav Rao',
          'relationship': 'Parent',
        };
        createdChildren.add(created);
        return http.Response(jsonEncode(created), 201);
      }
      if (path.endsWith('/parent/children')) {
        return http.Response(jsonEncode(createdChildren), 200);
      }
      if (path.endsWith('/parent/profile')) {
        return http.Response(
          jsonEncode({'displayName': 'Sita Rao', 'phone': '+919876543210'}),
          200,
        );
      }
      if (path.endsWith('/parent/drivers/lookup')) {
        return http.Response(
          jsonEncode({
            'found': true,
            'driver': {
              'id': 'drv-1',
              'displayName': 'Ramesh Kumar',
              'mobile': '+919849012345',
              'verificationStatus': 'APPROVED',
              'routes': [
                {
                  'id': 'route-1',
                  'name': 'Morning Auto Route',
                  'stops': [
                    {
                      'id': 'stop-1',
                      'sequence': 1,
                      'name': 'Green Park Gate',
                      'latitude': 12.9718,
                      'longitude': 77.5948,
                    },
                    {
                      'id': 'stop-2',
                      'sequence': 2,
                      'name': 'Main Road Gate',
                      'latitude': 12.9854,
                      'longitude': 77.6078,
                    },
                  ],
                },
              ],
            },
          }),
          200,
        );
      }
      if (path.endsWith('/parent/link-driver')) {
        return http.Response(jsonEncode({'id': 'link-1', 'status': 'PENDING_DRIVER_ACCEPT'}), 201);
      }
      if (path.endsWith('/parent/roster') ||
          path.endsWith('/notifications') ||
          path.endsWith('/parent/rides') ||
          path.endsWith('/parent/confirmations/pending')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/referrals/summary')) {
        return http.Response(
          jsonEncode({
            'referralCode': 'KIDT-123',
            'pointsBalance': 0,
            'pointsPerSubscription': 500,
            'referrals': [],
          }),
          200,
        );
      }
      if (path.endsWith('/parent/subscriptions')) {
        return http.Response(
          jsonEncode({
            'monthlyPriceInr': 29,
            'activeCount': 0,
            'expiringSoonCount': 0,
            'expiredCount': 0,
            'freeMonthsAvailable': 0,
            'subscriptions': [],
            'payments': [],
          }),
          200,
        );
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(_buildApp(httpClient: client));
    await tester.pumpAndSettle();

    // No 3-second blur modal even after 3 seconds
    await tester.pump(const Duration(seconds: 3));
    expect(find.byKey(const Key('guided_blur_backdrop')), findsNothing);
    expect(find.byKey(const Key('banner_home_step_add_child')), findsOneWidget);

    // 1. Tap Add Child banner -> opens full-screen AddChildScreen with ID Card Scan UX
    await tester.tap(find.byKey(const Key('banner_home_step_add_child')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('btn_pick_child_latest_pic')), findsOneWidget);
    expect(find.text('ID Card Scan Profile'), findsOneWidget);

    // Tapping photo avatar opens real Camera / Gallery picker sheet (never fakes attachment)
    await tester.tap(find.byKey(const Key('btn_pick_child_latest_pic')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('btn_photo_source_camera')), findsOneWidget);
    expect(find.byKey(const Key('btn_photo_source_gallery')), findsOneWidget);
    Navigator.of(tester.element(find.byKey(const Key('btn_photo_source_camera'))))
        .pop();
    await tester.pumpAndSettle();

    expect(
      find.byKey(const Key('btn_toggle_optional_child_details')),
      findsOneWidget,
    );
    // Optional fields are collapsed by default and not required
    expect(find.byKey(const Key('field_add_child_institute')), findsNothing);
    await tester.ensureVisible(
      find.byKey(const Key('btn_toggle_optional_child_details')),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('btn_toggle_optional_child_details')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('field_add_child_institute')), findsOneWidget);
    await tester.tap(find.byKey(const Key('btn_toggle_optional_child_details')));
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.byKey(const Key('field_add_child_name')));
    await tester.enterText(
      find.byKey(const Key('field_add_child_name')),
      'Aarav Rao',
    );
    // Guardian on file is collapsed into compact summary until Edit is tapped
    if (find.byKey(const Key('card_guardian_summary_compact')).evaluate().isNotEmpty) {
      await tester.ensureVisible(find.byKey(const Key('btn_edit_guardian_summary')));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(const Key('btn_edit_guardian_summary')));
      await tester.pumpAndSettle();
    }
    await tester.ensureVisible(find.byKey(const Key('field_add_parent_name')));
    await tester.enterText(
      find.byKey(const Key('field_add_parent_name')),
      'Sita Rao',
    );
    await tester.ensureVisible(find.byKey(const Key('btn_save_child_profile')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('btn_save_child_profile')));
    await tester.pumpAndSettle();

    // 2. Auto-redirected to AttachAutoDriverScreen -> enter 10-digit driver number
    expect(find.byKey(const Key('field_attach_driver_mobile')), findsOneWidget);
    await tester.enterText(
      find.byKey(const Key('field_attach_driver_mobile')),
      '9849012345',
    );
    await tester.pumpAndSettle();

    // Driver profile card appears -> select driver -> auto-redirects to street map & stops
    expect(find.byKey(const Key('card_found_driver_profile')), findsOneWidget);
    expect(find.text('Ramesh Kumar'), findsOneWidget);

    // Provide deterministic current location near stop-2 (Main Road Gate)
    CurrentLocationService.testLocationProvider = () async =>
        const ParentGeoPoint(latitude: 12.9855, longitude: 77.6077);
    addTearDown(() => CurrentLocationService.testLocationProvider = null);

    await tester.tap(find.byKey(const Key('btn_select_driver_profile')));
    await tester.pumpAndSettle();
    expect(find.text('Driver Routes & Stops'), findsOneWidget);
    expect(find.byKey(const Key('assign_stops_street_map')), findsOneWidget);
    final stopsMapSize =
        tester.getSize(find.byKey(const Key('assign_stops_street_map')));
    expect(stopsMapSize.height, greaterThanOrEqualTo(320.0));
    expect(find.byKey(const Key('btn_detect_nearest_stop')), findsOneWidget);
    expect(find.byKey(const Key('badge_nearest_stop_selected')), findsOneWidget);
    expect(find.textContaining('Main Road Gate'), findsWidgets);

    // Navigate back & sign out cleanly
    await tester.pageBack();
    await tester.pumpAndSettle();
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    final signOutBtn = find.text('Sign Out');
    await tester.scrollUntilVisible(
      signOutBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    await tester.tap(signOutBtn);
    await tester.pumpAndSettle();
  });

  testWidgets(
      'Quick Actions replaces Alerts with green/gold Payments tile and opens updated Subscriptions, Referral, and My Children screens',
      (tester) async {
    _seedSignedInParent();
    final client = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/parent/children')) {
        return http.Response(
          jsonEncode([
            {
              'id': 'child-1',
              'displayCode': 'KID-101',
              'fullName': 'Aarav Sharma',
              'relationship': 'Mother',
            },
          ]),
          200,
        );
      }
      if (path.endsWith('/parent/roster') ||
          path.endsWith('/notifications') ||
          path.endsWith('/parent/rides') ||
          path.endsWith('/timeline') ||
          path.endsWith('/parent/confirmations/pending')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/parent/referrals') ||
          path.endsWith('/referrals/summary')) {
        return http.Response(
          jsonEncode({
            'referralCode': 'KIDT-123',
            'pointsBalance': 500,
            'pointsPerSubscription': 500,
            'referrals': [],
          }),
          200,
        );
      }
      if (path.endsWith('/parent/subscriptions')) {
        return http.Response(
          jsonEncode({
            'monthlyPriceInr': 29,
            'referralPointsBalance': 500,
            'pointsPerFreeMonth': 500,
            'freeMonthsAvailable': 1,
            'activeCount': 1,
            'expiringSoonCount': 0,
            'expiredCount': 0,
            'gatewayMode': 'SANDBOX',
            'subscriptions': [
              {
                'childId': 'child-1',
                'childName': 'Aarav Sharma',
                'status': 'ACTIVE',
                'daysRemaining': 24,
                'source': 'RAZORPAY',
                'expiresAt': DateTime.now()
                    .add(const Duration(days: 24))
                    .toIso8601String(),
              },
            ],
            'payments': [],
          }),
          200,
        );
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(_buildApp(httpClient: client));
    await tester.pumpAndSettle();

    // Quick Actions has Trips, Child, Payments, Referral (no Alerts)
    expect(find.byKey(const Key('quick_action_trips')), findsOneWidget);
    expect(find.byKey(const Key('btn_home_add_child_plus')), findsOneWidget);
    expect(find.byKey(const Key('quick_action_payments')), findsOneWidget);
    expect(find.byKey(const Key('quick_action_referral')), findsOneWidget);
    expect(find.text('Trips'), findsOneWidget);
    expect(find.text('Child'), findsOneWidget);
    expect(find.text('Payments'), findsOneWidget);
    expect(find.text('Alerts'), findsNothing);

    // High-priority Referral Promotion Card on Home
    expect(find.text('1 MONTH FREE!'), findsOneWidget);
    expect(
      find.text(
        'Refer a friend. When they successfully subscribe, you get one month free.',
      ),
      findsOneWidget,
    );
    expect(
      find.byKey(const Key('btn_home_share_referral_link')),
      findsOneWidget,
    );

    // Tap Share Your Link -> opens canonical referral share sheet
    await tester.ensureVisible(
      find.byKey(const Key('btn_home_share_referral_link')),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('btn_home_share_referral_link')));
    await tester.pumpAndSettle();
    expect(find.text('Referral link copied to clipboard.'), findsOneWidget);
    await tester.tap(find.text('Done'));
    await tester.pumpAndSettle();

    // Open Payments screen via Quick Actions
    await tester.ensureVisible(find.byKey(const Key('quick_action_payments')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('quick_action_payments')));
    await tester.pumpAndSettle();

    expect(find.text('Subscription'), findsOneWidget);
    expect(find.byKey(const Key('card_subscription_renewal_hero')), findsOneWidget);
    expect(find.text('24 DAYS LEFT'), findsOneWidget);
    expect(find.byKey(const Key('btn_hero_renew_now')), findsOneWidget);
    expect(find.text('Child Plans (1)'), findsOneWidget);
    expect(find.text('Use Free Mo'), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();

    // Open Referral tab and check Share Your Link + Copy + How It Works
    await tester.tap(find.text('Referral').last);
    await tester.pumpAndSettle();
    expect(find.text('1 FRIEND JOINS = 1 FREE MONTH'), findsOneWidget);
    expect(find.byKey(const Key('btn_share_referral_code')), findsOneWidget);
    expect(find.byKey(const Key('btn_copy_referral_code')), findsOneWidget);
    expect(find.text('How It Works'), findsOneWidget);

    // Open Profile tab and verify updated Profile screen
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('profile_parent_name')), findsOneWidget);
    expect(find.byKey(const Key('profile_parent_mobile')), findsOneWidget);
    expect(find.byKey(const Key('card_profile_subscription')), findsOneWidget);
    expect(find.byKey(const Key('card_profile_language')), findsOneWidget);
    expect(find.byKey(const Key('btn_profile_report_issue')), findsOneWidget);
    expect(find.byKey(const Key('btn_profile_privacy_policy')), findsOneWidget);
    final deleteBtn = find.byKey(const Key('btn_profile_delete_account'));
    await tester.scrollUntilVisible(
      deleteBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    expect(deleteBtn, findsOneWidget);

    expect(find.byKey(const Key('btn_profile_sign_out')), findsOneWidget);
    final signOutBtn = find.byKey(const Key('btn_profile_sign_out'));
    await tester.ensureVisible(signOutBtn);
    await tester.pumpAndSettle();
    await tester.tap(signOutBtn);
    await tester.pumpAndSettle();
  });

  testWidgets(
      'Home shows 7-day expiry remaining days banner and My Children supports Edit Child Profile',
      (tester) async {
    _seedSignedInParent();
    String childName = 'Aarav Sharma';

    final client = MockClient((request) async {
      final path = request.url.path;
      if (path.endsWith('/parent/children/child-1') &&
          request.method == 'PUT') {
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        childName = (body['fullName'] ?? childName).toString();
        return http.Response(
          jsonEncode({
            'id': 'child-1',
            'displayCode': 'KID-101',
            'fullName': childName,
            'relationship': 'Parent',
          }),
          200,
        );
      }
      if (path.endsWith('/parent/children')) {
        return http.Response(
          jsonEncode([
            {
              'id': 'child-1',
              'displayCode': 'KID-101',
              'fullName': childName,
              'relationship': 'Mother',
            },
          ]),
          200,
        );
      }
      if (path.endsWith('/parent/subscriptions')) {
        return http.Response(
          jsonEncode({
            'monthlyPriceInr': 29,
            'referralPointsBalance': 0,
            'pointsPerFreeMonth': 500,
            'freeMonthsAvailable': 0,
            'activeCount': 1,
            'expiringSoonCount': 1,
            'expiredCount': 0,
            'gatewayMode': 'SANDBOX',
            'subscriptions': [
              {
                'childId': 'child-1',
                'childName': childName,
                'status': 'ACTIVE',
                'daysRemaining': 5,
                'source': 'RAZORPAY',
                'expiresAt': DateTime.now()
                    .add(const Duration(days: 5))
                    .toIso8601String(),
              },
            ],
            'payments': [],
          }),
          200,
        );
      }
      if (path.endsWith('/parent/roster') ||
          path.endsWith('/notifications') ||
          path.endsWith('/parent/rides') ||
          path.endsWith('/parent/confirmations/pending')) {
        return http.Response(jsonEncode([]), 200);
      }
      if (path.endsWith('/referrals/summary')) {
        return http.Response(
          jsonEncode({
            'referralCode': 'KIDT-123',
            'pointsBalance': 0,
            'pointsPerSubscription': 500,
            'referrals': [],
          }),
          200,
        );
      }
      return http.Response(jsonEncode({}), 200);
    });

    await tester.pumpWidget(_buildApp(httpClient: client));
    await tester.pumpAndSettle();

    // Home displays 7-day expiry banner with remaining days
    expect(
      find.byKey(const Key('card_subscription_expiry_banner')),
      findsOneWidget,
    );
    expect(find.text('5 Days Left'), findsOneWidget);
    expect(find.text('Renew ₹29'), findsOneWidget);

    // Open Child directly via Quick Access -> Edit Child Profile (with Change Driver & Route)
    await tester.tap(find.byKey(const Key('btn_home_add_child_plus')));
    await tester.pumpAndSettle();

    expect(find.byKey(const Key('card_child_places_child-1')), findsOneWidget);
    expect(find.byKey(const Key('btn_edit_child_child-1')), findsOneWidget);
    await tester.tap(find.byKey(const Key('btn_edit_child_child-1')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('btn_edit_change_driver')), findsOneWidget);
    expect(find.byKey(const Key('btn_edit_change_route')), findsOneWidget);

    await tester.ensureVisible(find.byKey(const Key('field_edit_child_name')));
    await tester.enterText(
      find.byKey(const Key('field_edit_child_name')),
      'Aarav Rao',
    );
    await tester.ensureVisible(find.byKey(const Key('btn_save_edit_child')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('btn_save_edit_child')));
    await tester.pumpAndSettle();
    expect(find.text('Aarav Rao'), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();

    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();

    final signOutBtn = find.byKey(const Key('btn_profile_sign_out'));
    await tester.scrollUntilVisible(
      signOutBtn,
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.pumpAndSettle();
    await tester.tap(signOutBtn);
    await tester.pumpAndSettle();
  });
}
