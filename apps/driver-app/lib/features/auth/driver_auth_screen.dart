import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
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
    required String email,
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
    final emailCtrl = TextEditingController();
    final email = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text(
          'Continue with Google Email',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Enter your Google email address to sign in, or use Mobile OTP on the previous screen.',
              style: TextStyle(fontSize: 12.5, color: Color(0xFF6B7280)),
            ),
            const SizedBox(height: 12),
            TextField(
              key: const Key('google_email_field'),
              controller: emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(
                labelText: 'Google Email Address',
                prefixIcon: Icon(Icons.email_outlined),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            key: const Key('btn_confirm_google_email'),
            style: FilledButton.styleFrom(
              backgroundColor: DriverTheme.deepPlum,
              shape: DriverTheme.pillShape,
            ),
            onPressed: () => Navigator.of(ctx).pop(emailCtrl.text.trim()),
            child: const Text('Continue'),
          ),
        ],
      ),
    );
    emailCtrl.dispose();
    if (email == null || email.isEmpty || !email.contains('@')) return;

    setState(() {
      _localError = null;
      _isLoading = true;
    });
    try {
      await widget.onGoogleAuthenticated(email: email.toLowerCase());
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
                        icon: const Icon(
                          Icons.g_mobiledata_rounded,
                          size: 28,
                          color: Color(0xFFEA4335),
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
