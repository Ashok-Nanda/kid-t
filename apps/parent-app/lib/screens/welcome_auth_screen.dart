import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../theme/parent_theme.dart';

enum _AuthMethod { emailLive, mobileOtp }

class WelcomeAuthScreen extends StatefulWidget {
  const WelcomeAuthScreen({
    super.key,
    required this.onEmailSignIn,
    required this.onEnterDemoMode,
    required this.onMobileOtpVerified,
    this.errorMessage,
  });

  final SignInSubmitCallback onEmailSignIn;
  final VoidCallback onEnterDemoMode;
  final void Function(String phoneNumber) onMobileOtpVerified;
  final String? errorMessage;

  @override
  State<WelcomeAuthScreen> createState() => _WelcomeAuthScreenState();
}

class _WelcomeAuthScreenState extends State<WelcomeAuthScreen> {
  _AuthMethod _method = _AuthMethod.emailLive;

  // Mobile OTP state
  final _phoneFormKey = GlobalKey<FormState>();
  final _otpFormKey = GlobalKey<FormState>();
  final _phoneController = TextEditingController();
  final _otpController = TextEditingController();
  bool _otpSent = false;
  String? _otpError;

  @override
  void dispose() {
    _phoneController.dispose();
    _otpController.dispose();
    super.dispose();
  }

  void _sendOtp() {
    if (!_phoneFormKey.currentState!.validate()) return;
    setState(() {
      _otpSent = true;
      _otpError = null;
    });
  }

  void _verifyOtp() {
    if (!_otpFormKey.currentState!.validate()) return;
    final code = _otpController.text.trim();
    if (code != '123456') {
      setState(() {
        _otpError = 'For this simulated OTP preview, enter 123456.';
      });
      return;
    }
    widget.onMobileOtpVerified(_phoneController.text.trim());
  }

  @override
  Widget build(BuildContext context) {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 460),
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Welcome & Trust Hero (P01–P02)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const StatusPill(
                        label: ParentTheme.brandTagline,
                        backgroundColor: ParentTheme.softLavender,
                        textColor: ParentTheme.deepPlum,
                        icon: Icons.verified_user_outlined,
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Safe daily private auto rides for your child',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          color: ParentTheme.textPrimary,
                          height: 1.2,
                        ),
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        'Link your verified auto-rickshaw driver once, assign pickup & drop stops, and track every daily Morning & Return ride with Student ID Card Scan.',
                        style: TextStyle(
                          fontSize: 12,
                          color: ParentTheme.textSecondary,
                          height: 1.35,
                        ),
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: const [
                          StatusPill(
                            label: 'One-Time Driver Link',
                            backgroundColor: ParentTheme.softBlueBg,
                            textColor: ParentTheme.primaryBlue,
                            icon: Icons.link_rounded,
                          ),
                          StatusPill(
                            label: 'Student ID Card Scan',
                            backgroundColor: ParentTheme.softGreenBg,
                            textColor: ParentTheme.pillGreenText,
                            icon: Icons.badge_outlined,
                          ),
                          StatusPill(
                            label: 'Live Speed & Tracking',
                            backgroundColor: ParentTheme.softBlueBg,
                            textColor: ParentTheme.primaryBlue,
                            icon: Icons.speed_rounded,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),

              // Explore Interactive Demo CTA
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: ParentTheme.softGreenBg,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0xFFA7F3D0)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Row(
                      children: [
                        Icon(
                          Icons.explore_outlined,
                          color: ParentTheme.primaryGreen,
                          size: 18,
                        ),
                        SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Preview the complete Parent journey',
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: ParentTheme.primaryGreen,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: ParentTheme.primaryGreen,
                        foregroundColor: Colors.white,
                      ),
                      onPressed: widget.onEnterDemoMode,
                      icon: const Icon(Icons.play_circle_outline),
                      label: const Text('Explore Interactive Demo (Simulated)'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),

              // Sign-In Card (Email Live API or Mobile OTP P03–P04)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      SegmentedButton<_AuthMethod>(
                        segments: const [
                          ButtonSegment(
                            value: _AuthMethod.emailLive,
                            label: Text('Email (Live API)'),
                            icon: Icon(Icons.email_outlined, size: 16),
                          ),
                          ButtonSegment(
                            value: _AuthMethod.mobileOtp,
                            label: Text('Mobile OTP'),
                            icon: Icon(Icons.sms_outlined, size: 16),
                          ),
                        ],
                        selected: {_method},
                        onSelectionChanged: (set) {
                          setState(() {
                            _method = set.first;
                            _otpError = null;
                          });
                        },
                      ),
                      const SizedBox(height: 14),
                      AnimatedSwitcher(
                        duration: const Duration(milliseconds: 180),
                        child: _method == _AuthMethod.emailLive
                            ? KeyedSubtree(
                                key: const ValueKey('email-live'),
                                child: SignInFormWidget(
                                  roleLabel: 'Guardian',
                                  initialEmail: 'parent1@kidt-auto.example',
                                  onSubmit: widget.onEmailSignIn,
                                  errorMessage: widget.errorMessage,
                                ),
                              )
                            : KeyedSubtree(
                                key: const ValueKey('mobile-otp'),
                                child: _buildMobileOtpForm(),
                              ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMobileOtpForm() {
    if (!_otpSent) {
      return Form(
        key: _phoneFormKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Mobile Login / Register',
              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            const Text(
              'Enter your 10-digit mobile number to receive a verification code.',
              style: TextStyle(fontSize: 12, color: ParentTheme.textMuted),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _phoneController,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                labelText: 'Mobile Number',
                hintText: '9876543210',
                prefixText: '+91 ',
                prefixIcon: Icon(Icons.phone_android),
              ),
              validator: (v) {
                final digits = (v ?? '').replaceAll(RegExp(r'\D'), '');
                if (digits.length != 10) {
                  return 'Enter a valid 10-digit mobile number';
                }
                return null;
              },
            ),
            const SizedBox(height: 14),
            FilledButton.icon(
              onPressed: _sendOtp,
              icon: const Icon(Icons.sms_outlined, size: 18),
              label: const Text('Send Verification Code'),
            ),
          ],
        ),
      );
    }

    return Form(
      key: _otpFormKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            'OTP Verification',
            style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 4),
          Text(
            'Simulated verification code for +91 ${_phoneController.text.trim()} — enter 123456 to continue in demo mode.',
            style: const TextStyle(fontSize: 12, color: ParentTheme.amberText),
          ),
          const SizedBox(height: 12),
          if (_otpError != null)
            Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: ParentTheme.softRedBg,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                _otpError!,
                style: const TextStyle(color: ParentTheme.redText, fontSize: 12),
              ),
            ),
          TextFormField(
            controller: _otpController,
            keyboardType: TextInputType.number,
            maxLength: 6,
            decoration: const InputDecoration(
              labelText: '6-digit OTP',
              hintText: '123456',
              prefixIcon: Icon(Icons.lock_outline),
            ),
            validator: (v) {
              final digits = (v ?? '').trim();
              if (digits.length != 6) {
                return 'Enter the 6-digit OTP';
              }
              return null;
            },
          ),
          const SizedBox(height: 8),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: ParentTheme.primaryGreen,
            ),
            onPressed: _verifyOtp,
            child: const Text('Verify & Continue'),
          ),
          const SizedBox(height: 8),
          TextButton(
            onPressed: () {
              setState(() {
                _otpSent = false;
                _otpError = null;
                _otpController.clear();
              });
            },
            child: const Text('Change mobile number'),
          ),
        ],
      ),
    );
  }
}
