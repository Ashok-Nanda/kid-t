import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/services/external_link_launcher.dart';
import '../../core/theme/parent_theme.dart';

/// Builds the canonical Kid-T parent referral share message & link.
String buildParentReferralShareText(String referralCode) {
  final code = referralCode.trim();
  final link = '$kidTLandingBaseUrl/?ref=${Uri.encodeQueryComponent(code)}';
  return 'Track your child\'s daily auto ride safely with Kid-T. '
      'Sign up using my referral link $link (code: $code) — when you subscribe, we earn 1 month free!';
}

/// Reusable referral share sheet shared by Home Screen and Refer & Earn Screen
/// so there is one single referral sharing flow across the Parent App.
Future<void> showParentReferralShareSheet(
  BuildContext context, {
  required String referralCode,
}) async {
  final shareText = buildParentReferralShareText(referralCode);
  // Copy in background so the share sheet opens immediately with zero latency.
  Clipboard.setData(ClipboardData(text: shareText)).catchError((_) {});
  if (!context.mounted) return;
  await showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
    ),
    builder: (ctx) => SafeArea(
      top: false,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
          Center(
            child: Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: ParentTheme.border,
                borderRadius: BorderRadius.circular(999),
              ),
            ),
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: ParentTheme.softLavender,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.share_rounded,
                  color: ParentTheme.deepPlum,
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Share Your Link',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        color: ParentTheme.ink,
                      ),
                    ),
                    Text(
                      'Copied — paste in WhatsApp or SMS',
                      style: TextStyle(
                        fontSize: 12.5,
                        color: ParentTheme.inkSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ParentTheme.canvas,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: ParentTheme.border),
            ),
            child: Text(
              shareText,
              style: const TextStyle(
                fontSize: 13,
                color: ParentTheme.inkSecondary,
                height: 1.45,
              ),
            ),
          ),
          const SizedBox(height: 12),
          const Row(
            children: [
              Icon(
                Icons.check_circle_rounded,
                size: 16,
                color: ParentTheme.positive,
              ),
              SizedBox(width: 6),
              Expanded(
                child: Text(
                  'Referral link copied to clipboard.',
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: ParentTheme.pillGreenText,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Done'),
          ),
        ],
        ),
      ),
    ),
  );
}
