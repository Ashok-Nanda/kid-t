import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../theme/driver_theme.dart';

/// Guided step-by-step onboarding checklist shown to Driver Partners until they
/// complete their Profile, KYC Verification, and First Route.
class DriverSetupGuideCard extends StatelessWidget {
  const DriverSetupGuideCard({
    super.key,
    required this.profileDone,
    required this.kycDone,
    required this.routeDone,
    required this.onCompleteProfile,
    required this.onCompleteKyc,
    required this.onCreateRoute,
  });

  final bool profileDone;
  final bool kycDone;
  final bool routeDone;
  final VoidCallback onCompleteProfile;
  final VoidCallback onCompleteKyc;
  final VoidCallback onCreateRoute;

  @override
  Widget build(BuildContext context) {
    final doneCount =
        (profileDone ? 1 : 0) + (kycDone ? 1 : 0) + (routeDone ? 1 : 0);
    if (doneCount == 3) return const SizedBox.shrink();

    return Container(
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 4),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: DriverTheme.softLavender,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: DriverTheme.lavenderBorder),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Icon(
                Icons.rocket_launch_rounded,
                color: DriverTheme.onPrimary,
                size: 20,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  KidTLanguageScope.tr(context, 'setup_title'),
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.onPrimary,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                decoration: BoxDecoration(
                  color: DriverTheme.headerStart,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  '$doneCount / 3',
                  style: TextStyle(
                    color: DriverTheme.vibrantMint,
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            KidTLanguageScope.tr(context, 'setup_subtitle'),
            style: TextStyle(fontSize: 12, color: DriverTheme.inkBody),
          ),
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(999),
            child: LinearProgressIndicator(
              value: doneCount / 3,
              minHeight: 7,
              backgroundColor: DriverTheme.cardWhite,
              valueColor: AlwaysStoppedAnimation(DriverTheme.vibrantMint),
            ),
          ),
          const SizedBox(height: 12),
          _stepTile(
            key: const Key('setup_step_profile'),
            stepNumber: '1',
            title: KidTLanguageScope.tr(context, 'step_profile'),
            subtitle: KidTLanguageScope.tr(context, 'step_profile_sub'),
            done: profileDone,
            cta: KidTLanguageScope.tr(context, 'update'),
            onTap: onCompleteProfile,
          ),
          const SizedBox(height: 8),
          _stepTile(
            key: const Key('setup_step_kyc'),
            stepNumber: '2',
            title: KidTLanguageScope.tr(context, 'step_kyc'),
            subtitle: KidTLanguageScope.tr(context, 'step_kyc_sub'),
            done: kycDone,
            cta: KidTLanguageScope.tr(context, 'verify'),
            onTap: onCompleteKyc,
          ),
          const SizedBox(height: 8),
          _stepTile(
            key: const Key('setup_step_route'),
            stepNumber: '3',
            title: KidTLanguageScope.tr(context, 'step_route'),
            subtitle: KidTLanguageScope.tr(context, 'step_route_sub'),
            done: routeDone,
            cta: KidTLanguageScope.tr(context, 'add_route'),
            onTap: onCreateRoute,
          ),
        ],
      ),
    );
  }

  Widget _stepTile({
    required Key key,
    required String stepNumber,
    required String title,
    required String subtitle,
    required bool done,
    required String cta,
    required VoidCallback onTap,
  }) {
    return InkWell(
      key: key,
      borderRadius: BorderRadius.circular(14),
      onTap: done ? null : onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: DriverTheme.cardWhite,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: done ? DriverTheme.vibrantMint : DriverTheme.cardBorder,
          ),
        ),
        child: Row(
          children: [
            CircleAvatar(
              radius: 14,
              backgroundColor:
                  done ? DriverTheme.vibrantMint : DriverTheme.headerStart,
              child: done
                  ? Icon(Icons.check, color: DriverTheme.onPrimary, size: 16)
                  : Text(
                      stepNumber,
                      style: TextStyle(
                        color: DriverTheme.vibrantMint,
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                      color: done ? DriverTheme.mintDark : DriverTheme.inkDark,
                      decoration: done ? TextDecoration.lineThrough : null,
                    ),
                  ),
                  Text(
                    subtitle,
                    style: TextStyle(
                      fontSize: 11,
                      color: DriverTheme.inkMuted,
                    ),
                  ),
                ],
              ),
            ),
            if (!done)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: DriverTheme.vibrantMint,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  cta,
                  style: TextStyle(
                    color: DriverTheme.onPrimary,
                    fontSize: 11,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
