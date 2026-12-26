import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../../core/theme/parent_theme.dart';

/// Unified Parent Sign-In / Sign-Up screen:
/// - Language selector pinned top-right
/// - Clean Kid-T emblem (no "Kid-T Parent" text badge, no subtitle under Sign In/Up)
/// - Eye-focused Indian mobile number input (no label/counter clutter, max 10 digits, starts with 6–9)
/// - Smoothly shifts upward on Send OTP to reveal auto-read & auto-submit OTP field
/// - Edit icon inside mobile field replaces the verified check icon when OTP is sent
/// - Original 4-color Google logo on "Continue with Google"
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
  static final RegExp _indianMobileRegex = RegExp(r'^[6-9]\d{9}$');

  final _phoneController = TextEditingController();
  final _otpController = TextEditingController();
  final _phoneFocusNode = FocusNode();
  final _otpFocusNode = FocusNode();
  bool _otpSent = false;
  bool _isNewUser = false;
  bool _loading = false;
  bool _phoneFocused = false;
  String? _otpError;
  String? _lastAutoSubmittedOtp;

  @override
  void initState() {
    super.initState();
    _phoneFocusNode.addListener(_onFocusChange);
    _phoneController.addListener(_onPhoneChanged);
    _otpController.addListener(_onOtpChanged);
  }

  void _onFocusChange() {
    if (mounted) {
      setState(() => _phoneFocused = _phoneFocusNode.hasFocus);
    }
  }

  void _onPhoneChanged() {
    final digits = _cleanDigits(_phoneController.text);
    String? liveError;
    if (digits.isNotEmpty && !RegExp(r'^[6-9]').hasMatch(digits)) {
      liveError = 'Indian mobile number must start with 6, 7, 8, or 9.';
    }
    if (mounted) {
      setState(() => _otpError = liveError);
    }
  }

  void _onOtpChanged() {
    final code = _cleanDigits(_otpController.text);
    if (code.length < 6) {
      _lastAutoSubmittedOtp = null;
      return;
    }
    if (_otpSent && !_loading && code.length == 6 && _lastAutoSubmittedOtp != code) {
      _lastAutoSubmittedOtp = code;
      _verifyOtp();
    }
  }

  @override
  void dispose() {
    _phoneFocusNode.removeListener(_onFocusChange);
    _phoneController.removeListener(_onPhoneChanged);
    _otpController.removeListener(_onOtpChanged);
    _phoneFocusNode.dispose();
    _otpFocusNode.dispose();
    _phoneController.dispose();
    _otpController.dispose();
    super.dispose();
  }

  String _cleanDigits(String raw) => raw.replaceAll(RegExp(r'\D'), '');

  bool get _isValidIndianMobile =>
      _indianMobileRegex.hasMatch(_cleanDigits(_phoneController.text));

  void _editMobileNumber() {
    if (_loading) return;
    setState(() {
      _otpSent = false;
      _otpError = null;
      _lastAutoSubmittedOtp = null;
      _otpController.clear();
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _phoneFocusNode.requestFocus();
    });
  }

  Future<void> _sendOtp() async {
    final digits = _cleanDigits(_phoneController.text);
    if (!_indianMobileRegex.hasMatch(digits)) {
      setState(
        () => _otpError =
            'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
      );
      return;
    }
    final phone = '+91$digits';
    setState(() {
      _loading = true;
      _otpError = null;
      _lastAutoSubmittedOtp = null;
    });
    try {
      final isNew = await widget.onSendOtp(phone);
      if (!mounted) return;
      setState(() {
        _otpSent = true;
        _isNewUser = isNew;
      });
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) _otpFocusNode.requestFocus();
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _verifyOtp() async {
    final digits = _cleanDigits(_phoneController.text);
    final code = _cleanDigits(_otpController.text);
    if (!_indianMobileRegex.hasMatch(digits)) {
      setState(
        () => _otpError =
            'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
      );
      return;
    }
    if (code.length < 6) {
      setState(() => _otpError = 'Enter the 6-digit OTP.');
      return;
    }
    final phone = '+91$digits';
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

        // Smoothly shifts slightly upward when OTP is revealed
        AnimatedAlign(
          duration: const Duration(milliseconds: 340),
          curve: Curves.easeOutCubic,
          alignment: _otpSent ? const Alignment(0, -0.35) : Alignment.center,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 440),
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 52, 20, 20),
              child: AutofillGroup(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Centered Kid-T emblem (compact when OTP is shown)
                    AnimatedPadding(
                      duration: const Duration(milliseconds: 300),
                      curve: Curves.easeOutCubic,
                      padding: EdgeInsets.only(bottom: _otpSent ? 10 : 18),
                      child: Center(
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 300),
                          curve: Curves.easeOutCubic,
                          width: _otpSent ? 50 : 64,
                          height: _otpSent ? 50 : 64,
                          padding: EdgeInsets.all(_otpSent ? 7 : 9),
                          decoration: BoxDecoration(
                            color: ParentTheme.deepPlum,
                            borderRadius:
                                BorderRadius.circular(_otpSent ? 15 : 20),
                            boxShadow: const [
                              BoxShadow(
                                color: Color(0x2626043A),
                                blurRadius: 14,
                                offset: Offset(0, 5),
                              ),
                            ],
                          ),
                          child: Image.asset(
                            'assets/kid-t-icon.png',
                            fit: BoxFit.contain,
                          ),
                        ),
                      ),
                    ),

                    Card(
                      elevation: 0,
                      color: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(24),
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
                                  Icons.verified_user_rounded,
                                  size: 19,
                                  color: ParentTheme.vibrantMint,
                                ),
                                const SizedBox(width: 7),
                                Expanded(
                                  child: Text(
                                    KidTLanguageScope.tr(
                                      context,
                                      'parent_auth_title',
                                    ),
                                    style: const TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w800,
                                      color: ParentTheme.textPrimary,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 16),

                            // Clean eye-focused Indian Mobile Input (no "Mobile Number" or "10/10" text)
                            AnimatedContainer(
                              duration: const Duration(milliseconds: 220),
                              padding: const EdgeInsets.symmetric(
                                horizontal: 12,
                                vertical: 8,
                              ),
                              decoration: BoxDecoration(
                                color: _phoneFocused
                                    ? const Color(0xFFF5F3FF)
                                    : const Color(0xFFF8FAFC),
                                borderRadius: BorderRadius.circular(18),
                                border: Border.all(
                                  color: errorText != null
                                      ? const Color(0xFFDC2626)
                                      : _isValidIndianMobile
                                          ? ParentTheme.vibrantMint
                                          : _phoneFocused
                                              ? ParentTheme.deepPlum
                                              : ParentTheme.deepPlum
                                                  .withValues(alpha: 0.35),
                                  width: _phoneFocused || _isValidIndianMobile
                                      ? 2.2
                                      : 1.5,
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: (_isValidIndianMobile
                                            ? ParentTheme.vibrantMint
                                            : ParentTheme.deepPlum)
                                        .withValues(alpha: 0.10),
                                    blurRadius: 14,
                                    offset: const Offset(0, 4),
                                  ),
                                ],
                              ),
                              child: Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 10,
                                      vertical: 8,
                                    ),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(12),
                                      border: Border.all(
                                        color: ParentTheme.cardBorder,
                                      ),
                                    ),
                                    child: const Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          '🇮🇳',
                                          style: TextStyle(fontSize: 16),
                                        ),
                                        SizedBox(width: 5),
                                        Text(
                                          '+91',
                                          style: TextStyle(
                                            fontSize: 15.5,
                                            fontWeight: FontWeight.w900,
                                            color: ParentTheme.deepPlum,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: TextField(
                                      key: const Key('parent_mobile_field'),
                                      controller: _phoneController,
                                      focusNode: _phoneFocusNode,
                                      readOnly: _otpSent || _loading,
                                      keyboardType: TextInputType.number,
                                      autofillHints: const [
                                        AutofillHints.telephoneNumberLocal,
                                      ],
                                      maxLength: 10,
                                      inputFormatters: [
                                        FilteringTextInputFormatter.digitsOnly,
                                        LengthLimitingTextInputFormatter(10),
                                      ],
                                      style: const TextStyle(
                                        fontSize: 19,
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: 1.4,
                                        color: ParentTheme.textPrimary,
                                        fontFeatures: [
                                          FontFeature.tabularFigures(),
                                        ],
                                      ),
                                      decoration: InputDecoration(
                                        counterText: '',
                                        isDense: true,
                                        hintText: '9876543210',
                                        hintStyle: TextStyle(
                                          fontSize: 18,
                                          fontWeight: FontWeight.w600,
                                          letterSpacing: 1.2,
                                          color: ParentTheme.textMuted
                                              .withValues(alpha: 0.45),
                                        ),
                                        border: InputBorder.none,
                                        enabledBorder: InputBorder.none,
                                        focusedBorder: InputBorder.none,
                                        filled: false,
                                        contentPadding:
                                            const EdgeInsets.symmetric(
                                          vertical: 6,
                                        ),
                                        suffixIcon: _otpSent
                                            ? IconButton(
                                                key: const Key(
                                                  'btn_edit_mobile_number',
                                                ),
                                                tooltip: 'Edit number',
                                                onPressed: _loading
                                                    ? null
                                                    : _editMobileNumber,
                                                icon: const Icon(
                                                  Icons.edit_rounded,
                                                  color: ParentTheme.deepPlum,
                                                  size: 20,
                                                ),
                                              )
                                            : (_isValidIndianMobile
                                                ? const Icon(
                                                    Icons.check_circle_rounded,
                                                    color:
                                                        ParentTheme.vibrantMint,
                                                    size: 22,
                                                  )
                                                : null),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),

                            // Smoothly expands OTP field right below mobile field after Send OTP
                            AnimatedSize(
                              duration: const Duration(milliseconds: 300),
                              curve: Curves.easeOutCubic,
                              child: _otpSent
                                  ? Column(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.stretch,
                                      children: [
                                        const SizedBox(height: 12),
                                        Container(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 10,
                                            vertical: 6,
                                          ),
                                          decoration: BoxDecoration(
                                            color: ParentTheme.softLavender,
                                            borderRadius:
                                                BorderRadius.circular(10),
                                          ),
                                          child: Text(
                                            _isNewUser
                                                ? 'OTP sent · Auto-verifies once 6 digits are filled (Sign Up).'
                                                : 'OTP sent · Auto-verifies once 6 digits are filled.',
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
                                          focusNode: _otpFocusNode,
                                          keyboardType: TextInputType.number,
                                          autofillHints: const [
                                            AutofillHints.oneTimeCode,
                                          ],
                                          maxLength: 6,
                                          inputFormatters: [
                                            FilteringTextInputFormatter
                                                .digitsOnly,
                                            LengthLimitingTextInputFormatter(6),
                                          ],
                                          style: const TextStyle(
                                            fontSize: 19,
                                            fontWeight: FontWeight.w800,
                                            letterSpacing: 4,
                                            fontFeatures: [
                                              FontFeature.tabularFigures(),
                                            ],
                                          ),
                                          decoration: InputDecoration(
                                            labelText: 'Enter 6-digit OTP',
                                            counterText: '',
                                            prefixIcon: const Icon(
                                              Icons.password_rounded,
                                            ),
                                            border: OutlineInputBorder(
                                              borderRadius:
                                                  BorderRadius.circular(14),
                                            ),
                                          ),
                                        ),
                                      ],
                                    )
                                  : const SizedBox.shrink(),
                            ),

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
                                backgroundColor: Colors.white,
                                foregroundColor: ParentTheme.textPrimary,
                                side: const BorderSide(
                                  color: ParentTheme.cardBorder,
                                ),
                                minimumSize: const Size.fromHeight(52),
                                shape: const StadiumBorder(),
                              ),
                              onPressed: _loading ? null : _handleGoogleTap,
                              icon: const _GoogleOriginalLogo(size: 22),
                              label: Text(
                                KidTLanguageScope.tr(
                                    context, 'continue_google'),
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
        ),

        // Language selector pinned at top-right
        if (KidTLanguageScope.maybeOf(context) != null)
          Positioned(
            top: 12,
            right: 16,
            child: PopupMenuButton<String>(
              key: const Key('btn_login_language_top_right'),
              tooltip: 'Language',
              onSelected: (code) =>
                  KidTLanguageScope.of(context).setLanguageByCode(code),
              itemBuilder: (_) => KidTLocalizations.languageOptions
                  .map(
                    (o) => PopupMenuItem<String>(
                      value: o['code'],
                      child: Text(o['native'] ?? ''),
                    ),
                  )
                  .toList(),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 7,
                ),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: ParentTheme.lavenderBorder),
                  boxShadow: const [
                    BoxShadow(
                      color: Color(0x120F172A),
                      blurRadius: 8,
                      offset: Offset(0, 2),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.translate_rounded,
                      size: 15,
                      color: ParentTheme.deepPlum,
                    ),
                    const SizedBox(width: 5),
                    Text(
                      KidTLocalizations.nativeName(
                        KidTLanguageScope.of(context).lang,
                      ),
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: ParentTheme.deepPlum,
                      ),
                    ),
                    const SizedBox(width: 2),
                    const Icon(
                      Icons.keyboard_arrow_down_rounded,
                      size: 16,
                      color: ParentTheme.deepPlum,
                    ),
                  ],
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// Official 4-color Google "G" mark rendered crisply across Web, Android, and iOS.
class _GoogleOriginalLogo extends StatelessWidget {
  const _GoogleOriginalLogo({this.size = 22});

  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      key: const Key('icon_google_original'),
      width: size,
      height: size,
      child: CustomPaint(painter: _GoogleGLogoPainter()),
    );
  }
}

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

    // Red top-left arc
    paint.color = const Color(0xFFEA4335);
    canvas.drawArc(rect, -math.pi * 0.85, math.pi * 0.62, false, paint);

    // Yellow left-bottom arc
    paint.color = const Color(0xFFFBBC05);
    canvas.drawArc(rect, math.pi * 0.72, math.pi * 0.43, false, paint);

    // Green bottom arc
    paint.color = const Color(0xFF34A853);
    canvas.drawArc(rect, math.pi * 0.14, math.pi * 0.58, false, paint);

    // Blue right arc
    paint.color = const Color(0xFF4285F4);
    canvas.drawArc(rect, -0.04, math.pi * 0.22, false, paint);

    // Blue horizontal crossbar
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
