import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

void main() {
  group('LocationFreshnessService', () {
    const service = LocationFreshnessService(
      staleThreshold: Duration(seconds: 60),
    );

    test('classifies LIVE, STALE, OFFLINE, and UNAVAILABLE honestly', () {
      final now = DateTime.utc(2026, 12, 19, 12, 0, 0);
      expect(
        service.classify(now.subtract(const Duration(seconds: 15)), now: now),
        LocationFreshness.live,
      );
      expect(
        service.classify(now.subtract(const Duration(seconds: 95)), now: now),
        LocationFreshness.stale,
      );
      expect(
        service.classify(now, isOffline: true, now: now),
        LocationFreshness.offline,
      );
      expect(
        service.classify(null, now: now),
        LocationFreshness.unavailable,
      );
    });
  });

  group('OfflineEventQueueService', () {
    test('queues events with unique idempotency keys and flushes on reconnect',
        () async {
      final queue = OfflineEventQueueService();
      final e1 = queue.enqueue(
        journeyId: 'j-1',
        childId: 'c-1',
        eventType: 'PICKUP',
      );
      final e2 = queue.enqueue(
        journeyId: 'j-1',
        childId: 'c-2',
        eventType: 'PICKUP',
      );

      expect(e1.idempotencyKey, isNot(equals(e2.idempotencyKey)));
      expect(queue.pendingCount, 2);

      // Simulate offline failure on first flush attempt
      await expectLater(
        queue.flush((_) async => throw Exception('offline')),
        throwsException,
      );
      expect(queue.pendingCount, 2);

      // Simulate reconnect flush
      final deliveredKeys = <String>[];
      final count = await queue.flush((evt) async {
        deliveredKeys.add(evt.idempotencyKey);
      });
      expect(count, 2);
      expect(queue.pendingCount, 0);
      expect(deliveredKeys, [e1.idempotencyKey, e2.idempotencyKey]);
    });
  });

  group('Reusable Widgets', () {
    testWidgets('LocationFreshnessBadge shows explicit STALE label',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: LocationFreshnessBadge(
              freshness: LocationFreshness.stale,
              recordedAt:
                  DateTime.now().toUtc().subtract(const Duration(minutes: 3)),
            ),
          ),
        ),
      );
      expect(find.textContaining('Stale GPS'), findsOneWidget);
    });

    testWidgets('SignInFormWidget validates and submits credentials',
        (tester) async {
      String? capturedEmail;
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SignInFormWidget(
              roleLabel: 'Parent',
              onSubmit: ({
                required email,
                required password,
                organizationSlug,
              }) async {
                capturedEmail = email;
              },
            ),
          ),
        ),
      );

      await tester.enterText(
        find.byType(TextFormField).at(0),
        'guardian1@demo-school-alpha.example',
      );
      await tester.enterText(
        find.byType(TextFormField).at(1),
        'ChangeMe!2026',
      );
      await tester.tap(find.text('Sign in'));
      await tester.pumpAndSettle();

      expect(capturedEmail, 'guardian1@demo-school-alpha.example');
    });
  });
}
