export 'external_link_launcher_stub.dart'
    if (dart.library.js_interop) 'external_link_launcher_web.dart';

const String kidTLandingBaseUrl = String.fromEnvironment(
  'LANDING_BASE_URL',
  defaultValue: 'http://localhost:3000',
);

const String kidTPrivacyPolicyUrl = '$kidTLandingBaseUrl/privacy-policy';
const String kidTPaymentPolicyUrl = '$kidTLandingBaseUrl/payment-policy';
const String kidTRefundPolicyUrl = '$kidTLandingBaseUrl/refund-policy';
const String kidTTermsUrl = '$kidTLandingBaseUrl/terms';
const String kidTChildSafetyUrl = '$kidTLandingBaseUrl/child-safety';
