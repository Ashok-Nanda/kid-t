import 'package:flutter_test/flutter_test.dart';
import 'package:kid_t_driver_app/main.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

void main() {
  testWidgets('DriverApp renders brand header and reusable driver sign-in form',
      (tester) async {
    await tester.pumpWidget(
      DriverApp(
        apiClient: KidTApiClient(baseUrl: 'http://localhost:4000/api/v1'),
        offlineQueue: OfflineEventQueueService(),
      ),
    );

    expect(find.text('Kid T — Driver'), findsOneWidget);
    expect(find.text('Driver Sign In'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
  });
}
