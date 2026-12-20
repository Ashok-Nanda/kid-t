import 'package:flutter/material.dart';
import '../theme/driver_theme.dart';

/// Curved Navi Deep Plum (#26043A → #3B0764) header for Kid T Auto Drivers.
class DriverCurvedHeader extends StatelessWidget {
  const DriverCurvedHeader({
    super.key,
    required this.isSignedIn,
    required this.isHomeTab,
    required this.screenTitle,
    required this.driverName,
    required this.autoRegistration,
    required this.notificationCount,
    required this.demoMode,
    this.onBackToHome,
    this.onOpenAlerts,
    this.onSignOut,
  });

  final bool isSignedIn;
  final bool isHomeTab;
  final String screenTitle;
  final String driverName;
  final String autoRegistration;
  final int notificationCount;
  final bool demoMode;
  final VoidCallback? onBackToHome;
  final VoidCallback? onOpenAlerts;
  final VoidCallback? onSignOut;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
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
                : isHomeTab
                    ? _buildHomeGreetingHeader()
                    : _buildSubScreenHeader(),
          ),
          // Curved canvas arch rising into the Deep Plum header
          Container(
            height: 18,
            width: double.infinity,
            decoration: const BoxDecoration(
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
          child: const Icon(
            Icons.electric_rickshaw,
            color: Colors.white,
            size: 26,
          ),
        ),
        const SizedBox(width: 12),
        const Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Kid T — Driver',
                style: TextStyle(
                  color: Colors.white,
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

  Widget _buildHomeGreetingHeader() {
    final initials = _initialsFor(driverName);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.electric_rickshaw,
                    color: DriverTheme.vibrantMint,
                    size: 18,
                  ),
                ),
                const SizedBox(width: 8),
                const Text(
                  'Kid T — Driver',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.2,
                  ),
                ),
              ],
            ),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                _buildBellButton(),
                IconButton(
                  icon: const Icon(Icons.logout, color: Colors.white, size: 21),
                  onPressed: onSignOut,
                  tooltip: demoMode ? 'Exit Demo Mode' : 'Sign out',
                ),
              ],
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  padding: const EdgeInsets.all(2.5),
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                  ),
                  child: CircleAvatar(
                    radius: 26,
                    backgroundColor: DriverTheme.softLavender,
                    child: Text(
                      initials,
                      style: const TextStyle(
                        color: DriverTheme.deepPlum,
                        fontWeight: FontWeight.w800,
                        fontSize: 18,
                      ),
                    ),
                  ),
                ),
                Positioned(
                  right: 0,
                  bottom: 0,
                  child: Container(
                    width: 17,
                    height: 17,
                    decoration: BoxDecoration(
                      color: DriverTheme.vibrantMint,
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white, width: 2),
                    ),
                    child: const Icon(
                      Icons.check,
                      size: 10,
                      color: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Good Morning!',
                    style: TextStyle(
                      color: DriverTheme.headerSubtitle,
                      fontSize: 13,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    driverName,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 21,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.3,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.verified,
                          size: 12,
                          color: DriverTheme.vibrantMint,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          'Verified Auto · $autoRegistration',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildSubScreenHeader() {
    return Row(
      children: [
        IconButton(
          onPressed: onBackToHome,
          icon: const Icon(Icons.arrow_back_rounded, color: Colors.white),
          tooltip: 'Back to Home',
        ),
        Expanded(
          child: Text(
            screenTitle,
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              color: Colors.white,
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
          onPressed: onOpenAlerts,
          icon: const Icon(
            Icons.notifications_rounded,
            color: Colors.white,
            size: 24,
          ),
          tooltip: 'Alerts',
        ),
        if (notificationCount > 0)
          Positioned(
            right: 8,
            top: 7,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
              decoration: BoxDecoration(
                color: DriverTheme.alertRed,
                borderRadius: BorderRadius.circular(999),
                border: Border.all(color: DriverTheme.deepPlum, width: 1.5),
              ),
              child: Text(
                notificationCount > 9 ? '9+' : '$notificationCount',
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

  String _initialsFor(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty || parts.first.isEmpty) return 'DR';
    if (parts.length == 1) return parts.first.substring(0, 1).toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }
}
