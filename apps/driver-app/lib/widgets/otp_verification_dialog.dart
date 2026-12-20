import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../theme/driver_theme.dart';

/// Enforced 4-digit OTP verification dialog for Child Pickup and Authorized Handover,
/// styled with Navi Deep Plum (#26043A) + Vibrant Mint (#00C853) + Soft Mint (#E6FBF0).
class OtpVerificationDialog extends StatefulWidget {
  const OtpVerificationDialog({
    super.key,
    required this.title,
    required this.subtitle,
    required this.confirmLabel,
    this.demoOtpHint,
  });

  final String title;
  final String subtitle;
  final String confirmLabel;
  final String? demoOtpHint;

  @override
  State<OtpVerificationDialog> createState() => _OtpVerificationDialogState();
}

class _OtpVerificationDialogState extends State<OtpVerificationDialog> {
  final _codeCtrl = TextEditingController();
  String? _validationError;

  @override
  void dispose() {
    _codeCtrl.dispose();
    super.dispose();
  }

  void _submit() {
    final code = _codeCtrl.text.trim();
    if (code.length != 4 || int.tryParse(code) == null) {
      setState(() => _validationError = 'Enter a valid 4-digit OTP code.');
      return;
    }
    Navigator.of(context).pop(code);
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      backgroundColor: DriverTheme.cardWhite,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: const BorderSide(color: DriverTheme.cardBorder),
      ),
      title: Row(
        children: [
          const CircleAvatar(
            radius: 18,
            backgroundColor: DriverTheme.softMint,
            child: Icon(
              Icons.verified_user,
              color: DriverTheme.vibrantMint,
              size: 19,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              widget.title,
              style: const TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: DriverTheme.inkDark,
              ),
            ),
          ),
        ],
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            widget.subtitle,
            style: const TextStyle(fontSize: 13, color: DriverTheme.inkBody),
          ),
          if (widget.demoOtpHint != null) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
              decoration: BoxDecoration(
                color: DriverTheme.demoAmber,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: DriverTheme.demoAmberBorder),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.science_outlined,
                    size: 16,
                    color: DriverTheme.demoAmberText,
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      'Simulated Demo OTP: ${widget.demoOtpHint}',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: DriverTheme.demoAmberText,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 14),
          TextField(
            key: const Key('otp_code_field'),
            controller: _codeCtrl,
            keyboardType: TextInputType.number,
            maxLength: 4,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w800,
              letterSpacing: 10,
              color: DriverTheme.deepPlum,
            ),
            inputFormatters: [FilteringTextInputFormatter.digitsOnly],
            decoration: InputDecoration(
              labelText: '4-Digit OTP',
              hintText: '0000',
              errorText: _validationError,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(color: DriverTheme.cardBorder),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: const BorderSide(
                  color: DriverTheme.deepPlum,
                  width: 1.8,
                ),
              ),
            ),
            onChanged: (_) {
              if (_validationError != null) {
                setState(() => _validationError = null);
              }
            },
            onSubmitted: (_) => _submit(),
          ),
          const SizedBox(height: 6),
          const Text(
            'Safety check: Never confirm pickup or handover without verifying this code.',
            style: TextStyle(fontSize: 11, color: DriverTheme.inkMuted),
          ),
        ],
      ),
      actions: [
        TextButton(
          style: TextButton.styleFrom(
            foregroundColor: DriverTheme.inkMuted,
            shape: DriverTheme.pillShape,
          ),
          onPressed: () => Navigator.of(context).pop(null),
          child: const Text(
            'Cancel',
            style: TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
        FilledButton(
          key: const Key('otp_verify_submit'),
          style: FilledButton.styleFrom(
            backgroundColor: DriverTheme.deepPlum,
            foregroundColor: Colors.white,
            minimumSize: const Size(136, 48),
            shape: DriverTheme.pillShape,
          ),
          onPressed: _submit,
          child: Text(
            widget.confirmLabel,
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
        ),
      ],
    );
  }
}
