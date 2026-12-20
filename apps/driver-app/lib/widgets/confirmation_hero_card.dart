import 'package:flutter/material.dart';
import '../theme/driver_theme.dart';

enum ConfirmationHeroMode {
  pickupPending,
  dropoffPending,
  completed,
}

/// High-impact Pickup Confirmation & Drop-off Confirmation hero card
/// styled with Navi Deep Plum (#26043A) + Vibrant Mint (#00C853) + Soft Mint (#E6FBF0)
/// while strictly enforcing OTP verification.
class ConfirmationHeroCard extends StatelessWidget {
  const ConfirmationHeroCard({
    super.key,
    required this.mode,
    required this.childName,
    required this.childCode,
    required this.parentName,
    required this.addressLabel,
    this.timeSubtitle,
    this.fareInr,
    this.ctaKey,
    this.ctaLabel,
    this.onCtaPressed,
    this.onSecondaryPressed,
    this.secondaryLabel,
  });

  final ConfirmationHeroMode mode;
  final String childName;
  final String childCode;
  final String parentName;
  final String addressLabel;
  final String? timeSubtitle;
  final int? fareInr;
  final Key? ctaKey;
  final String? ctaLabel;
  final VoidCallback? onCtaPressed;
  final VoidCallback? onSecondaryPressed;
  final String? secondaryLabel;

  @override
  Widget build(BuildContext context) {
    final isCompleted = mode == ConfirmationHeroMode.completed;
    final isPickup = mode == ConfirmationHeroMode.pickupPending;

    final topBannerTitle = isCompleted
        ? 'Drop-off Successful'
        : isPickup
            ? 'On Time · At Pickup'
            : 'Arrived at Drop-off';

    final topBannerSubtitle = timeSubtitle ??
        (isCompleted
            ? 'OTP Verified · Parent Notified'
            : isPickup
                ? 'Verify 4-Digit Parent OTP before boarding'
                : 'Verify 4-Digit Recipient OTP before handover');

    final statusPillTitle = isCompleted
        ? 'Ride Completed Safely'
        : isPickup
            ? 'Pickup OTP Verification Required'
            : 'Handover OTP Verification Required';

    final statusPillSubtitle = isCompleted
        ? (fareInr != null
            ? 'Pickup & Handover OTPs verified · ₹$fareInr added to Today\'s Earnings'
            : 'Pickup & Handover OTPs verified and recorded')
        : addressLabel;

    return Container(
      decoration: DriverTheme.cardDecoration(
        radius: 22,
        borderColor:
            isCompleted ? DriverTheme.mintBorder : DriverTheme.cardBorder,
      ),
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Top status banner in Soft Mint (#E6FBF0)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: DriverTheme.softMint,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              children: [
                const CircleAvatar(
                  radius: 14,
                  backgroundColor: DriverTheme.vibrantMint,
                  child: Icon(Icons.check, color: Colors.white, size: 17),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        topBannerTitle,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: DriverTheme.mintDark,
                        ),
                      ),
                      Text(
                        topBannerSubtitle,
                        style: const TextStyle(
                          fontSize: 12,
                          color: DriverTheme.mintDark,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),

          // Centered Child Avatar with Soft Mint Halo & Vibrant Mint Verified Check Badge
          Center(
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 124,
                  height: 124,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: DriverTheme.softMint,
                    border: Border.all(
                      color: DriverTheme.mintBorder,
                      width: 6,
                    ),
                  ),
                  child: Center(
                    child: Container(
                      width: 92,
                      height: 92,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: LinearGradient(
                          colors: [
                            DriverTheme.softLavender,
                            DriverTheme.lavenderBorder,
                          ],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            isPickup ? Icons.face_6 : Icons.face_3,
                            size: 46,
                            color: DriverTheme.deepPlum,
                          ),
                          Text(
                            childCode,
                            style: const TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.deepPlumAccent,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                Positioned(
                  right: 2,
                  bottom: 4,
                  child: Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: DriverTheme.vibrantMint,
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white, width: 3),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x3300C853),
                          blurRadius: 8,
                          offset: Offset(0, 3),
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.check_rounded,
                      color: Colors.white,
                      size: 20,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          // Child Name & Guardian Metadata
          Text(
            childName,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w800,
              color: DriverTheme.inkDark,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            'Guardian: $parentName · Code $childCode',
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w500,
              color: DriverTheme.inkMuted,
            ),
          ),
          const SizedBox(height: 16),

          // Confirmation / Verification Status Card
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              color: DriverTheme.softMint,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: DriverTheme.mintBorder),
            ),
            child: Row(
              children: [
                Icon(
                  isCompleted ? Icons.check_circle : Icons.verified_user,
                  color: DriverTheme.vibrantMint,
                  size: 24,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        statusPillTitle,
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: DriverTheme.mintDark,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        statusPillSubtitle,
                        style: const TextStyle(
                          fontSize: 12,
                          color: DriverTheme.mintDark,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          if (isCompleted) ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: DriverTheme.softLavender,
                borderRadius: BorderRadius.circular(999),
              ),
              child: const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.notifications_active_rounded,
                    color: DriverTheme.deepPlum,
                    size: 18,
                  ),
                  SizedBox(width: 8),
                  Text(
                    'Parent Notified via Kid T App',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: DriverTheme.deepPlum,
                    ),
                  ),
                ],
              ),
            ),
          ],

          if (onCtaPressed != null && ctaLabel != null) ...[
            const SizedBox(height: 16),
            FilledButton.icon(
              key: ctaKey,
              style: FilledButton.styleFrom(
                backgroundColor: DriverTheme.deepPlum,
                foregroundColor: Colors.white,
                minimumSize: const Size.fromHeight(54),
                shape: DriverTheme.pillShape,
              ),
              onPressed: onCtaPressed,
              icon: Icon(
                isCompleted ? Icons.home_rounded : Icons.verified_user_rounded,
                color: isCompleted ? Colors.white : DriverTheme.vibrantMint,
              ),
              label: Text(
                ctaLabel!,
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],

          if (onSecondaryPressed != null && secondaryLabel != null) ...[
            const SizedBox(height: 10),
            OutlinedButton(
              style: OutlinedButton.styleFrom(
                foregroundColor: DriverTheme.deepPlum,
                side: const BorderSide(color: DriverTheme.cardBorder),
                minimumSize: const Size.fromHeight(48),
                shape: DriverTheme.pillShape,
              ),
              onPressed: onSecondaryPressed,
              child: Text(
                secondaryLabel!,
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
