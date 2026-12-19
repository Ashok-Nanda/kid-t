import 'package:flutter_test/flutter_test.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'package:kid_t_parent_app/main.dart';

void main() {
  testWidgets('ParentApp renders brand header and reusable guardian sign-in form',
      (tester) async {
    await tester.pumpWidget(
      ParentApp(
        apiClient: KidTApiClient(baseUrl: 'http://localhost:4000/api/v1'),
      ),
    );

    expect(find.text('Kid T — Parent'), findsOneWidget);
    expect(find.text('Guardian Sign In'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
  });
}
