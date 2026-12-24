import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'package:kid_t_parent_app/main.dart';
import 'package:kid_t_parent_app/screens/confirmation_alert_dialog.dart';
import 'package:kid_t_parent_app/services/attention_sound_service.dart';
import 'package:kid_t_parent_app/services/mobile_push_notification_service.dart';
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

    // Finish onboarding -> Driver-app-style Kid-T Parent login screen
    await tester.tap(find.byKey(const Key('btn_parent_onboarding_next')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    expect(find.text('Kid-T Parent'), findsOneWidget);
    expect(find.byKey(const Key('parent_mobile_field')), findsOneWidget);
    expect(find.byKey(const Key('btn_parent_google_auth')), findsOneWidget);
    expect(find.text('How Kid T Parent works'), findsOneWidget);
  });

  testWidgets(
      'Home screen has no duplicate button under empty assign auto driver card when no driver is linked',
      (tester) async {
    _seedSignedInParent();
    await tester.pumpWidget(
      _buildApp(httpClient: _mockParentApi(rosterLinks: const [])),
    );
    await tester.pumpAndSettle();

    expect(find.text('No linked auto ride in progress'), findsOneWidget);
    expect(find.text('Link Auto Driver & Assign Stop'), findsOneWidget);
  });

  testWidgets(
      'Home screen hides Link Auto Driver & Assign Stop once driver is attached',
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

    expect(find.text('Driver accepted your request'), findsOneWidget);
    expect(find.text('Daily Auto Ride Scheduled'), findsOneWidget);
    expect(find.text('No linked auto ride in progress'), findsNothing);
    expect(find.text('Link Auto Driver & Assign Stop'), findsNothing);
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

    // Restored straight into Home without showing onboarding or login
    expect(find.text('Hello, Priya!'), findsOneWidget);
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
    expect(find.text('Kid-T Parent'), findsOneWidget);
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

    // Switch to Track tab
    await tester.tap(find.text('Track'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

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

    await tester.scrollUntilVisible(
      find.text('Daily Trip Progress'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Daily Trip Progress'), findsOneWidget);
    expect(find.text('1/5'), findsOneWidget);

    // Stop confirmation poll timer cleanly via Sign Out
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
}
