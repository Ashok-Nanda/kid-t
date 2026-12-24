import 'package:flutter/material.dart';
import '../theme/driver_theme.dart';

/// Curved Navi Deep Plum header used on signed-out and sub-screen tabs.
/// The Home tab uses its own pinned SliverAppBar + collapsible minimal scanner in DriverHomeScreen.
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
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [DriverTheme.deepPlum, DriverTheme.deepPlumAccent],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 12, 16),
            child: !isSignedIn
                ? _buildSignedOutHeader()
                : _buildSubScreenHeader(),
          ),
          // Curved canvas arch rising into the Deep Plum header
          Container(
            height: 18,
            width: double.infinity,
            decoration: BoxDecoration(
              color: DriverTheme.canvas,
              borderRadius: BorderRadius.vertical(
                top: Radius.circular(24),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSignedOutHeader() {
    return Row(
      children: [
        Container(
          width: 46,
          height: 46,
          decoration: BoxDecoration(
            color: DriverTheme.vibrantMint,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: Colors.white.withValues(alpha: 0.3),
              width: 1.5,
            ),
          ),
          child: Icon(
            Icons.electric_rickshaw,
            color: DriverTheme.onPrimary,
            size: 26,
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Kid T — Driver',
                style: TextStyle(
                  color: DriverTheme.vibrantMint,
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.2,
                ),
              ),
              SizedBox(height: 2),
              Text(
                'Safe Auto Ride. Happy Kids.',
                style: TextStyle(
                  color: DriverTheme.headerSubtitle,
                  fontSize: 13,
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
        IconButton(
          onPressed: onBackToHome,
          icon: Icon(Icons.arrow_back_rounded, color: DriverTheme.vibrantMint),
          tooltip: 'Back to Home',
        ),
        Expanded(
          child: Text(
            screenTitle,
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: DriverTheme.vibrantMint,
              fontSize: 18,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.2,
            ),
          ),
        ),
        _buildBellButton(),
      ],
    );
  }

  Widget _buildBellButton() {
    return Stack(
      clipBehavior: Clip.none,
      children: [
        IconButton(
          icon: Icon(
            Icons.notifications_outlined,
            color: DriverTheme.vibrantMint,
            size: 22,
          ),
          onPressed: onOpenAlerts,
          tooltip: 'Notifications & Offline Sync',
        ),
        if (notificationCount > 0)
          Positioned(
            right: 6,
            top: 6,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
              decoration: BoxDecoration(
                color: const Color(0xFFEF4444),
                borderRadius: BorderRadius.circular(999),
                border: Border.all(color: DriverTheme.deepPlum, width: 1.5),
              ),
              constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
              child: Text(
                notificationCount > 9 ? '9+' : '$notificationCount',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ),
      ],
    );
  }
}
