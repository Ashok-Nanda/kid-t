import 'package:flutter/material.dart';
import '../../core/theme/driver_theme.dart';

/// Clean editorial light header used on signed-out and sub-screen tabs.
/// Zero gradient arches — crisp 20px horizontal gutter & circular controls.
class DriverCurvedHeader extends StatelessWidget {
  const DriverCurvedHeader({
    super.key,
    required this.isSignedIn,
    required this.screenTitle,
    required this.notificationCount,
    this.onBackToHome,
    this.onOpenAlerts,
  });

  final bool isSignedIn;
  final String screenTitle;
  final int notificationCount;
  final VoidCallback? onBackToHome;
  final VoidCallback? onOpenAlerts;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      color: DriverTheme.canvas,
      padding: const EdgeInsets.fromLTRB(20, 14, 20, 10),
      child: !isSignedIn ? _buildSignedOutHeader() : _buildSubScreenHeader(),
    );
  }

  Widget _buildSignedOutHeader() {
    return Row(
      children: [
        Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            color: DriverTheme.secondary,
            borderRadius: BorderRadius.circular(13),
          ),
          child: const Icon(
            Icons.electric_rickshaw_rounded,
            color: Colors.white,
            size: 22,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Kid-T Driver',
                style: TextStyle(
                  color: DriverTheme.inkDark,
                  fontSize: 21,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.5,
                ),
              ),
              const SizedBox(height: 1),
              Text(
                'Safe Auto Ride. Happy Kids.',
                style: TextStyle(
                  color: DriverTheme.inkMuted,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildSubScreenHeader() {
    return Row(
      children: [
        Material(
          color: DriverTheme.surface,
          shape: const CircleBorder(),
          child: InkWell(
            customBorder: const CircleBorder(),
            onTap: onBackToHome,
            child: Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: DriverTheme.cardBorder),
              ),
              child: Icon(
                Icons.arrow_back_rounded,
                color: DriverTheme.inkDark,
                size: 20,
              ),
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            screenTitle,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: DriverTheme.inkDark,
              fontSize: 22,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.5,
            ),
          ),
        ),
        if (onOpenAlerts != null)
          Material(
            color: DriverTheme.surface,
            shape: const CircleBorder(),
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: onOpenAlerts,
              child: Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: DriverTheme.cardBorder),
                ),
                child: Center(
                  child: Badge(
                    isLabelVisible: notificationCount > 0,
                    backgroundColor: DriverTheme.alertRed,
                    label: Text('$notificationCount'),
                    child: Icon(
                      Icons.notifications_none_rounded,
                      color: DriverTheme.inkDark,
                      size: 20,
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}
