import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../../core/theme/driver_theme.dart';

/// Unified Driver Sign-In / Sign-Up screen wired to the real backend API:
/// 1. Mobile Number + OTP (debug common OTP: 130120)
/// 2. Continue with Google
class DriverAuthScreen extends StatefulWidget {
  const DriverAuthScreen({
    super.key,
    required this.onSendOtp,
    required this.onMobileOtpAuthenticated,
    required this.onGoogleAuthenticated,
    this.onReplayIntro,
    this.errorMessage,
  });

  final Future<bool> Function(String mobileNumber) onSendOtp;

  final Future<void> Function({
    required String mobileNumber,
    required String otpCode,
  }) onMobileOtpAuthenticated;

  final Future<void> Function({
    String? idToken,
    String? email,
    String? displayName,
  }) onGoogleAuthenticated;

  final VoidCallback? onReplayIntro;
  final String? errorMessage;

  @override
  State<DriverAuthScreen> createState() => _DriverAuthScreenState();
}

class _DriverAuthScreenState extends State<DriverAuthScreen> {
  final TextEditingController _phoneCtrl = TextEditingController();
  final TextEditingController _otpCtrl = TextEditingController();
  bool _otpSent = false;
  bool _isLoading = false;
  bool _detectedSignUp = false;
  String? _localError;

  @override
  void dispose() {
    _phoneCtrl.dispose();
    _otpCtrl.dispose();
    super.dispose();
  }

  String _cleanDigits(String raw) => raw.replaceAll(RegExp(r'\D'), '');

  Future<void> _sendOtp() async {
    final digits = _cleanDigits(_phoneCtrl.text);
    if (digits.length < 10) {
      setState(() => _localError = 'Enter a valid 10-digit mobile number.');
      return;
    }
    final phone = '+91${digits.substring(digits.length - 10)}';
    setState(() {
      _localError = null;
      _isLoading = true;
    });
    try {
      final isNew = await widget.onSendOtp(phone);
      if (!mounted) return;
      setState(() {
        _otpSent = true;
        _detectedSignUp = isNew;
      });
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _verifyOtp() async {
    final digits = _cleanDigits(_phoneCtrl.text);
    final otp = _otpCtrl.text.trim();
    if (otp.length < 6) {
      setState(() => _localError = 'Enter the 6-digit OTP.');
      return;
    }
    setState(() {
      _localError = null;
      _isLoading = true;
    });
    try {
      await widget.onMobileOtpAuthenticated(
        mobileNumber: '+91${digits.substring(digits.length - 10)}',
        otpCode: otp,
      );
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _openGoogleSheet() async {
    const clientId = String.fromEnvironment('GOOGLE_CLIENT_ID');
    setState(() {
      _localError = null;
      _isLoading = true;
    });
    try {
      final googleSignIn = GoogleSignIn(
        scopes: const ['email', 'profile'],
        clientId: kIsWeb && clientId.isNotEmpty ? clientId : null,
        serverClientId: !kIsWeb && clientId.isNotEmpty ? clientId : null,
      );
      final account = await googleSignIn.signIn();
      if (account == null) return;
      final auth = await account.authentication;
      await widget.onGoogleAuthenticated(
        idToken: auth.idToken,
        email: account.email.toLowerCase(),
        displayName: account.displayName,
      );
    } on PlatformException catch (e) {
      if (!mounted) return;
      setState(() {
        _localError = e.message?.isNotEmpty == true
            ? 'Google Sign-In failed: ${e.message}'
            : 'Google Sign-In failed. Please check OAuth configuration or use Mobile OTP.';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _localError = 'Google Sign-In unavailable: $e';
      });
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final errorText = _localError ?? widget.errorMessage;
    return Stack(
      children: [
        // Subtle auto-rickshaw background watermark anchored bottom-right
        Positioned(
          right: -34,
          bottom: -24,
          child: IgnorePointer(
            child: Icon(
              Icons.electric_rickshaw_rounded,
              size: 240,
              color: DriverTheme.vibrantMint.withValues(alpha: 0.08),
            ),
          ),
        ),
        Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 440),
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Centered highlighted Kid-T Driver brand header (no duplicate top bar)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Container(
                          width: 56,
                          height: 56,
                          decoration: BoxDecoration(
                            color: DriverTheme.headerStart,
                            borderRadius: BorderRadius.circular(18),
                          ),
                          child: Icon(
                            Icons.electric_rickshaw_rounded,
                            color: DriverTheme.vibrantMint,
                            size: 30,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: DriverTheme.vibrantMint,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            'Kid-T Driver',
                            style: TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w900,
                              color: DriverTheme.onPrimary,
                              letterSpacing: -0.3,
                            ),
                          ),
                        ),
                        const SizedBox(height: 5),
                        Text(
                          'Trust · Track · Transparency',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: DriverTheme.inkMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Card(
                elevation: 0,
                color: DriverTheme.cardWhite,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(22),
                  side: BorderSide(color: DriverTheme.cardBorder),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(22),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Icon(
                            Icons.verified_user,
                            size: 18,
                            color: DriverTheme.vibrantMint,
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              KidTLanguageScope.tr(context, 'driver_auth_title'),
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: DriverTheme.mintDark,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        KidTLanguageScope.tr(context, 'auth_subtitle'),
                        style: TextStyle(
                          fontSize: 12.5,
                          color: DriverTheme.inkMuted,
                          height: 1.4,
                        ),
                      ),
                      const SizedBox(height: 18),
                      TextField(
                        key: const Key('driver_mobile_field'),
                        controller: _phoneCtrl,
                        keyboardType: TextInputType.phone,
                        enabled: !_otpSent && !_isLoading,
                        maxLength: 10,
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                          LengthLimitingTextInputFormatter(10),
                        ],
                        decoration: InputDecoration(
                          labelText:
                              KidTLanguageScope.tr(context, 'mobile_number'),
                          counterText: '',
                          prefixText: '+91 ',
                          prefixIcon: const Icon(Icons.phone_android_rounded),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                      ),
                      if (_otpSent) ...[
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: DriverTheme.softLavender,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Text(
                            _detectedSignUp
                                ? 'New number — we will create your Driver account (Sign Up).'
                                : 'Enter the 6-digit OTP sent to your mobile.',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              color: DriverTheme.deepPlum,
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          key: const Key('driver_otp_field'),
                          controller: _otpCtrl,
                          keyboardType: TextInputType.number,
                          maxLength: 6,
                          decoration: InputDecoration(
                            labelText: 'Enter 6-digit OTP',
                            counterText: '',
                            prefixIcon: const Icon(Icons.password_rounded),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                        ),
                      ],
                      if (errorText != null) ...[
                        const SizedBox(height: 10),
                        Text(
                          errorText,
                          style: const TextStyle(
                            fontSize: 12,
                            color: Color(0xFFDC2626),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                      const SizedBox(height: 16),
                      FilledButton(
                        key: Key(
                          _otpSent
                              ? 'btn_verify_mobile_otp'
                              : 'btn_send_mobile_otp',
                        ),
                        style: FilledButton.styleFrom(
                          backgroundColor: DriverTheme.vibrantMint,
                          foregroundColor: DriverTheme.onPrimary,
                          minimumSize: const Size.fromHeight(52),
                          shape: DriverTheme.pillShape,
                        ),
                        onPressed: _isLoading
                            ? null
                            : _otpSent
                                ? _verifyOtp
                                : _sendOtp,
                        child: Text(
                          _isLoading
                              ? '...'
                              : _otpSent
                                  ? (_detectedSignUp
                                      ? KidTLanguageScope.tr(
                                          context, 'verify_sign_up')
                                      : KidTLanguageScope.tr(
                                          context, 'verify_sign_in'))
                                  : KidTLanguageScope.tr(context, 'send_otp'),
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      if (_otpSent)
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: _isLoading
                                ? null
                                : () => setState(() {
                                      _otpSent = false;
                                      _otpCtrl.clear();
                                    }),
                            child: const Text('Change number'),
                          ),
                        ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Expanded(child: Divider(color: DriverTheme.cardBorder)),
                          Padding(
                            padding: EdgeInsets.symmetric(horizontal: 10),
                            child: Text(
                              'OR',
                              style: TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w800,
                                color: DriverTheme.inkMuted,
                              ),
                            ),
                          ),
                          Expanded(child: Divider(color: DriverTheme.cardBorder)),
                        ],
                      ),
                      const SizedBox(height: 14),
                      OutlinedButton.icon(
                        key: const Key('btn_continue_with_google'),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: DriverTheme.inkDark,
                          side: BorderSide(color: DriverTheme.cardBorder),
                          minimumSize: const Size.fromHeight(52),
                          shape: DriverTheme.pillShape,
                        ),
                        onPressed: _isLoading ? null : _openGoogleSheet,
                        icon: SizedBox(
                          key: const Key('icon_google_original'),
                          width: 20,
                          height: 20,
                          child: CustomPaint(painter: _GoogleGLogoPainter()),
                        ),
                        label: Text(
                          KidTLanguageScope.tr(context, 'continue_google'),
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              if (widget.onReplayIntro != null) ...[
                const SizedBox(height: 12),
                TextButton.icon(
                  onPressed: widget.onReplayIntro,
                  icon: const Icon(Icons.play_circle_outline, size: 18),
                  label: const Text(
                    'How Kid T Driver works',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    ),
      ],
    );
  }
}

/// Crisp 4-color Google "G" mark matching Parent App's Continue with Google button.
class _GoogleGLogoPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final stroke = size.width * 0.21;
    final rect = Rect.fromLTWH(
      stroke / 2,
      stroke / 2,
      size.width - stroke,
      size.height - stroke,
    );
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.butt
      ..isAntiAlias = true;

    paint.color = const Color(0xFFEA4335);
    canvas.drawArc(rect, -math.pi * 0.85, math.pi * 0.62, false, paint);

    paint.color = const Color(0xFFFBBC05);
    canvas.drawArc(rect, math.pi * 0.72, math.pi * 0.43, false, paint);

    paint.color = const Color(0xFF34A853);
    canvas.drawArc(rect, math.pi * 0.14, math.pi * 0.58, false, paint);

    paint.color = const Color(0xFF4285F4);
    canvas.drawArc(rect, -0.04, math.pi * 0.22, false, paint);

    final barPaint = Paint()
      ..color = const Color(0xFF4285F4)
      ..style = PaintingStyle.fill
      ..isAntiAlias = true;
    final midY = size.height * 0.5;
    canvas.drawRect(
      Rect.fromLTWH(
        size.width * 0.5,
        midY - stroke * 0.48,
        size.width * 0.48,
        stroke * 0.96,
      ),
      barPaint,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
