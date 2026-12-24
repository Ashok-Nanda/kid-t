import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../theme/parent_theme.dart';

/// Unified Parent Sign-In / Sign-Up screen styled cleanly after Kid-T Driver:
/// - Centered Kid-T app logo & highlighted Kid-T Parent badge
/// - Subtle bottom-right auto-rickshaw watermark
/// - Mobile Number + OTP & Continue with Google (auto sign-in or sign-up)
class WelcomeAuthScreen extends StatefulWidget {
  const WelcomeAuthScreen({
    super.key,
    required this.onSendOtp,
    required this.onVerifyOtp,
    required this.onGoogleSignIn,
    this.onReplayIntro,
    this.errorMessage,
  });

  final Future<bool> Function(String phoneNumber) onSendOtp;
  final Future<void> Function(String phoneNumber, String otpCode) onVerifyOtp;
  final Future<void> Function(String email) onGoogleSignIn;
  final VoidCallback? onReplayIntro;
  final String? errorMessage;

  @override
  State<WelcomeAuthScreen> createState() => _WelcomeAuthScreenState();
}

class _WelcomeAuthScreenState extends State<WelcomeAuthScreen> {
  final _phoneController = TextEditingController();
  final _otpController = TextEditingController();
  bool _otpSent = false;
  bool _isNewUser = false;
  bool _loading = false;
  String? _otpError;

  @override
  void dispose() {
    _phoneController.dispose();
    _otpController.dispose();
    super.dispose();
  }

  String _cleanDigits(String raw) => raw.replaceAll(RegExp(r'\D'), '');

  Future<void> _sendOtp() async {
    final digits = _cleanDigits(_phoneController.text);
    if (digits.length < 10) {
      setState(() => _otpError = 'Enter a valid 10-digit mobile number.');
      return;
    }
    final phone = '+91${digits.substring(digits.length - 10)}';
    setState(() {
      _loading = true;
      _otpError = null;
    });
    try {
      final isNew = await widget.onSendOtp(phone);
      if (!mounted) return;
      setState(() {
        _otpSent = true;
        _isNewUser = isNew;
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _verifyOtp() async {
    final digits = _cleanDigits(_phoneController.text);
    final code = _otpController.text.trim();
    if (code.length < 6) {
      setState(() => _otpError = 'Enter the 6-digit OTP.');
      return;
    }
    final phone = '+91${digits.substring(digits.length - 10)}';
    setState(() {
      _loading = true;
      _otpError = null;
    });
    try {
      await widget.onVerifyOtp(phone, code);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _handleGoogleTap() async {
    final emailCtrl = TextEditingController();
    final email = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text(
          'Continue with Google',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
        content: TextField(
          controller: emailCtrl,
          keyboardType: TextInputType.emailAddress,
          decoration: const InputDecoration(
            labelText: 'Google Email Address',
            prefixIcon: Icon(Icons.email_outlined),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: ParentTheme.deepPlum,
              shape: const StadiumBorder(),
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
      _loading = true;
      _otpError = null;
    });
    try {
      await widget.onGoogleSignIn(email.toLowerCase());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final errorText = _otpError ?? widget.errorMessage;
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
              color: ParentTheme.deepPlum.withValues(alpha: 0.06),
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
                  // Centered Kid-T Parent brand header matching Driver App
                  Padding(
                    padding: const EdgeInsets.only(bottom: 18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Container(
                          width: 60,
                          height: 60,
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: ParentTheme.deepPlum,
                            borderRadius: BorderRadius.circular(18),
                            boxShadow: const [
                              BoxShadow(
                                color: Color(0x2226043A),
                                blurRadius: 12,
                                offset: Offset(0, 4),
                              ),
                            ],
                          ),
                          child: Image.asset(
                            'assets/kid-t-icon.png',
                            fit: BoxFit.contain,
                          ),
                        ),
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0xFFE6FBF0),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: ParentTheme.vibrantMint
                                  .withValues(alpha: 0.45),
                            ),
                          ),
                          child: const Text(
                            'Kid-T Parent',
                            style: TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w900,
                              color: ParentTheme.deepPlum,
                              letterSpacing: -0.3,
                            ),
                          ),
                        ),
                        const SizedBox(height: 5),
                        const Text(
                          'Trust · Track · Transparency',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: ParentTheme.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),

                  Card(
                    elevation: 0,
                    color: Colors.white,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(22),
                      side: const BorderSide(color: ParentTheme.cardBorder),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(22),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            children: [
                              const Icon(
                                Icons.verified_user,
                                size: 18,
                                color: ParentTheme.vibrantMint,
                              ),
                              const SizedBox(width: 6),
                              Expanded(
                                child: Text(
                                  KidTLanguageScope.tr(
                                    context,
                                    'parent_auth_title',
                                  ),
                                  style: const TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w800,
                                    color: Color(0xFF047857),
                                  ),
                                ),
                              ),
                              if (KidTLanguageScope.maybeOf(context) != null)
                                PopupMenuButton<String>(
                                  tooltip: 'Language',
                                  onSelected: (code) =>
                                      KidTLanguageScope.of(context)
                                          .setLanguageByCode(code),
                                  itemBuilder: (_) =>
                                      KidTLocalizations.languageOptions
                                          .map(
                                            (o) => PopupMenuItem<String>(
                                              value: o['code'],
                                              child: Text(o['native'] ?? ''),
                                            ),
                                          )
                                          .toList(),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: ParentTheme.softLavender,
                                      borderRadius: BorderRadius.circular(999),
                                    ),
                                    child: Text(
                                      KidTLocalizations.nativeName(
                                        KidTLanguageScope.of(context).lang,
                                      ),
                                      style: const TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w800,
                                        color: ParentTheme.deepPlum,
                                      ),
                                    ),
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text(
                            KidTLanguageScope.tr(context, 'auth_subtitle'),
                            style: const TextStyle(
                              fontSize: 12.5,
                              color: ParentTheme.textMuted,
                              height: 1.4,
                            ),
                          ),
                          const SizedBox(height: 18),
                          TextField(
                            key: const Key('parent_mobile_field'),
                            controller: _phoneController,
                            enabled: !_otpSent && !_loading,
                            keyboardType: TextInputType.phone,
                            decoration: InputDecoration(
                              labelText: KidTLanguageScope.tr(
                                  context, 'mobile_number'),
                              prefixText: '+91 ',
                              prefixIcon:
                                  const Icon(Icons.phone_android_rounded),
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
                                color: ParentTheme.softLavender,
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Text(
                                _isNewUser
                                    ? 'New number — we will create your Parent account (Sign Up).'
                                    : 'Enter the 6-digit OTP sent to your mobile.',
                                style: const TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w700,
                                  color: ParentTheme.deepPlum,
                                ),
                              ),
                            ),
                            const SizedBox(height: 12),
                            TextField(
                              key: const Key('parent_otp_field'),
                              controller: _otpController,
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
                                  ? 'btn_parent_verify_otp'
                                  : 'btn_parent_send_otp',
                            ),
                            style: FilledButton.styleFrom(
                              backgroundColor: ParentTheme.deepPlum,
                              foregroundColor: Colors.white,
                              minimumSize: const Size.fromHeight(52),
                              shape: const StadiumBorder(),
                            ),
                            onPressed: _loading
                                ? null
                                : _otpSent
                                    ? _verifyOtp
                                    : _sendOtp,
                            child: Text(
                              _loading
                                  ? '...'
                                  : _otpSent
                                      ? (_isNewUser
                                          ? KidTLanguageScope.tr(
                                              context, 'verify_sign_up')
                                          : KidTLanguageScope.tr(
                                              context, 'verify_sign_in'))
                                      : KidTLanguageScope.tr(
                                          context, 'send_otp'),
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
                                onPressed: _loading
                                    ? null
                                    : () => setState(() {
                                          _otpSent = false;
                                          _otpController.clear();
                                        }),
                                child: const Text('Change number'),
                              ),
                            ),
                          const SizedBox(height: 14),
                          const Row(
                            children: [
                              Expanded(
                                child: Divider(color: ParentTheme.cardBorder),
                              ),
                              Padding(
                                padding: EdgeInsets.symmetric(horizontal: 10),
                                child: Text(
                                  'OR',
                                  style: TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w800,
                                    color: ParentTheme.textMuted,
                                  ),
                                ),
                              ),
                              Expanded(
                                child: Divider(color: ParentTheme.cardBorder),
                              ),
                            ],
                          ),
                          const SizedBox(height: 14),
                          OutlinedButton.icon(
                            key: const Key('btn_parent_google_auth'),
                            style: OutlinedButton.styleFrom(
                              foregroundColor: ParentTheme.textPrimary,
                              side: const BorderSide(
                                color: ParentTheme.cardBorder,
                              ),
                              minimumSize: const Size.fromHeight(52),
                              shape: const StadiumBorder(),
                            ),
                            onPressed: _loading ? null : _handleGoogleTap,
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
                        'How Kid T Parent works',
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
