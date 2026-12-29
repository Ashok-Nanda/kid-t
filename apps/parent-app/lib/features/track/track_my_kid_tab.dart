import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import '../../core/config/maps_availability.dart';
import '../../core/config/maps_config.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/theme/parent_theme.dart';

class TrackMyKidTab extends StatelessWidget {
  const TrackMyKidTab({
    super.key,
    required this.isDemoMode,
    required this.children,
    required this.selectedChildId,
    required this.onSelectChild,
    required this.activeDemoRide,
    required this.liveJourneyView,
    required this.liveDirectRide,
    required this.liveFreshness,
    required this.loading,
    required this.onRefresh,
    required this.onSimulateNextStage,
    required this.onRateCompletedRide,
    required this.onReportIssue,
    required this.onBookRide,
    this.linkedRoster,
    this.liveRecurringTrack,
  });

  final bool isDemoMode;
  final List<ParentChildProfile> children;
  final String? selectedChildId;
  final void Function(String childId) onSelectChild;
  final ParentRideRecord? activeDemoRide;
  final ParentActiveJourneyView? liveJourneyView;
  final DirectRideView? liveDirectRide;
  final LocationFreshness liveFreshness;
  final bool loading;
  final VoidCallback onRefresh;
  final VoidCallback? onSimulateNextStage;
  final void Function(int stars)? onRateCompletedRide;
  final VoidCallback onReportIssue;
  final VoidCallback onBookRide;
  final Map<String, dynamic>? linkedRoster;
  final Map<String, dynamic>? liveRecurringTrack;

  RideStage _resolveRecurringStage() {
    final events =
        (liveRecurringTrack?['events'] as List<dynamic>? ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
    if (events.any((e) => e['eventType'] == 'DROP')) {
      return RideStage.rideCompleted;
    }
    if (events.any((e) => e['eventType'] == 'PICKUP')) {
      return RideStage.inTransit;
    }
    return RideStage.driverEnRoute;
  }

  @override
  Widget build(BuildContext context) {
    final recurringActive =
        !isDemoMode && liveRecurringTrack?['status'] == 'ACTIVE';
    final currentStage = isDemoMode
        ? (activeDemoRide?.stage ?? RideStage.driverEnRoute)
        : (liveDirectRide != null
            ? RideStage.fromApiStatus(liveDirectRide!.status)
            : (recurringActive
                ? _resolveRecurringStage()
                : RideStage.fromApiStatus(
                    liveJourneyView?.journey?.status ?? 'DRIVER_EN_ROUTE',
                  )));

    final hasActiveRide = isDemoMode
        ? activeDemoRide != null
        : (liveDirectRide != null ||
            liveJourneyView?.journey != null ||
            recurringActive);

    final int? speedKmh = isDemoMode
        ? activeDemoRide?.speedKmh
        : (recurringActive && liveFreshness == LocationFreshness.live
            ? (liveRecurringTrack?['speedKmh'] as num?)?.round()
            : null);

    if (loading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (!hasActiveRide) {
      return ListView(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 24),
        children: [
          if (children.isNotEmpty) ...[
            _buildMinimalChildNameSwitcher(),
            const SizedBox(height: 12),
          ],
          if (!isDemoMode && linkedRoster != null)
            EmptyStateCard(
              icon: Icons.electric_rickshaw,
              title: linkedRoster!['status'] == 'ACCEPTED'
                  ? 'Fixed Driver Linked · Daily Auto Active'
                  : 'Waiting for Auto Driver Acceptance',
              message: linkedRoster!['status'] == 'ACCEPTED'
                  ? '${linkedRoster!['driverName'] ?? 'Your Auto Driver'} picks up and drops off daily — no daily request needed. Live GPS & Student ID scan updates appear here once the trip starts.'
                  : 'Link request sent to ${linkedRoster!['driverName'] ?? 'your Auto Driver'}. Once accepted, your fixed daily pickup & drop tracking starts automatically.',
              actionLabel: 'Refresh Live',
              onAction: onRefresh,
            )
          else
            EmptyStateCard(
              icon: Icons.electric_rickshaw,
              title: 'No fixed auto driver linked yet',
              message:
                  'Link your neighborhood Auto Driver once to get automatic daily Morning & Return tracking with live speed and Student ID Card scans — no daily booking needed.',
              actionLabel: 'Link Auto Driver & Assign Stop',
              onAction: onBookRide,
            ),
        ],
      );
    }

    return _buildCleanMapTrackingLayout(context, currentStage, speedKmh);
  }

  /// Minimal name-only child switcher pill(s) — no avatars, icons, or clutter.
  Widget _buildMinimalChildNameSwitcher({bool overlayOnMap = false}) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: children.map((c) {
          final selected = selectedChildId == c.id;
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: Material(
              color: selected
                  ? const Color(0xFF111827)
                  : Colors.white.withValues(alpha: overlayOnMap ? 0.94 : 1.0),
              borderRadius: BorderRadius.circular(999),
              elevation: overlayOnMap ? 3 : 0,
              shadowColor: const Color(0x260F172A),
              child: InkWell(
                key: Key('track_child_switch_${c.id}'),
                borderRadius: BorderRadius.circular(999),
                onTap: () => onSelectChild(c.id),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 7,
                  ),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(999),
                    border: selected
                        ? null
                        : Border.all(color: const Color(0xFFE5E7EB)),
                  ),
                  child: Text(
                    c.fullName,
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: selected
                          ? Colors.white
                          : const Color(0xFF111827),
                    ),
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildFreshnessBadge() {
    if (isDemoMode) {
      return _freshnessPill(
        icon: Icons.science_outlined,
        label: 'Demo GPS',
        bg: const Color(0xFFF3E8FF),
        fg: ParentTheme.deepPlum,
      );
    }
    switch (liveFreshness) {
      case LocationFreshness.live:
        return _freshnessPill(
          icon: Icons.sensors_rounded,
          label: 'Live GPS',
          bg: ParentTheme.softGreenBg,
          fg: ParentTheme.pillGreenText,
        );
      case LocationFreshness.stale:
        return _freshnessPill(
          icon: Icons.schedule_rounded,
          label: 'Stale GPS',
          bg: const Color(0xFFFEF3C7),
          fg: const Color(0xFF92400E),
        );
      case LocationFreshness.offline:
        return _freshnessPill(
          icon: Icons.signal_wifi_off_rounded,
          label: 'GPS Offline',
          bg: ParentTheme.softRedBg,
          fg: ParentTheme.redText,
        );
      case LocationFreshness.unavailable:
        return _freshnessPill(
          icon: Icons.gps_off_rounded,
          label: 'GPS Unavailable',
          bg: const Color(0xFFF3F4F6),
          fg: const Color(0xFF4B5563),
        );
    }
  }

  Widget _freshnessPill({
    required IconData icon,
    required String label,
    required Color bg,
    required Color fg,
  }) {
    return Container(
      key: const Key('track_gps_freshness_badge'),
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: fg),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              color: fg,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCleanMapTrackingLayout(
    BuildContext context,
    RideStage currentStage,
    int? speedKmh,
  ) {
    final recurringLoc =
        liveRecurringTrack?['location'] as Map<String, dynamic>?;
    final recurringLat = (recurringLoc?['latitude'] as num?)?.toDouble();
    final recurringLng = (recurringLoc?['longitude'] as num?)?.toDouble();
    final location = liveJourneyView?.location ?? liveDirectRide?.location;
    final endpoints = _resolveRouteEndpoints();
    final progress =
        (currentStage.stepNumber - 1) / (RideStage.values.length - 1);
    final driverLatLng = LatLng(
      recurringLat ??
          location?.latitude ??
          (endpoints.pickup.latitude +
              (endpoints.dropoff.latitude - endpoints.pickup.latitude) *
                  progress),
      recurringLng ??
          location?.longitude ??
          (endpoints.pickup.longitude +
              (endpoints.dropoff.longitude - endpoints.pickup.longitude) *
                  progress),
    );
    final mapHeight =
        (MediaQuery.of(context).size.height * 0.48).clamp(340.0, 480.0);
    final currentIndex = RideStage.values.indexOf(currentStage);
    final driverName = isDemoMode
        ? activeDemoRide?.driver.name ?? 'Ramesh Kumar'
        : (liveDirectRide?.driverName ??
            linkedRoster?['driverName']?.toString() ??
            'Assigned Auto Driver');
    final autoReg = isDemoMode
        ? activeDemoRide?.driver.autoRegistration ?? 'TS 09 UA 4821'
        : (liveDirectRide?.autoRegistration ??
            liveJourneyView?.journey?.vehicleRegistration ??
            'Pending');
    final shortStageLabels = const [
      'En Route',
      'Arrived',
      'Picked Up',
      'In Transit',
      'Dropped',
    ];

    return ListView(
      padding: EdgeInsets.zero,
      children: [
        // Top: Full-bleed, completely clear map with ONLY minimal child-name switcher
        SizedBox(
          height: mapHeight,
          child: Stack(
            children: [
              Positioned.fill(
                child: _LiveRouteGoogleMap(
                  driverLatLng: driverLatLng,
                  pickupLatLng: endpoints.pickup,
                  dropoffLatLng: endpoints.dropoff,
                  pickupLabel: endpoints.pickupName,
                  dropoffLabel: endpoints.dropoffName,
                  speedKmh: speedKmh,
                  onRefresh: onRefresh,
                ),
              ),
              if (children.isNotEmpty)
                Positioned(
                  top: 12,
                  left: 14,
                  right: 14,
                  child: _buildMinimalChildNameSwitcher(overlayOnMap: true),
                ),
            ],
          ),
        ),

        // Bottom: Clean white rounded sheet overlapping the map bottom
        Transform.translate(
          offset: const Offset(0, -22),
          child: Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
              boxShadow: [
                BoxShadow(
                  color: Color(0x160F172A),
                  blurRadius: 18,
                  offset: Offset(0, -4),
                ),
              ],
            ),
            padding: const EdgeInsets.fromLTRB(20, 22, 20, 28),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Primary status headline + concise subtitle
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            currentStage.label,
                            style: const TextStyle(
                              fontSize: 22,
                              fontWeight: FontWeight.w800,
                              color: Color(0xFF111827),
                              letterSpacing: -0.4,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            speedKmh != null
                                ? '${currentStage.description} · $speedKmh km/h'
                                : '${currentStage.description} · Speed unavailable',
                            style: const TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w500,
                              color: Color(0xFF6B7280),
                            ),
                          ),
                          const SizedBox(height: 8),
                          _buildFreshnessBadge(),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF3F4F6),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        'Step ${currentStage.stepNumber}/${RideStage.values.length}',
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF111827),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),

                // Clean segmented horizontal progress bar (like reference)
                Row(
                  children: List.generate(RideStage.values.length, (idx) {
                    final completedOrActive = idx <= currentIndex;
                    return Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(
                          right: idx == RideStage.values.length - 1 ? 0 : 6,
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              height: 3.5,
                              decoration: BoxDecoration(
                                color: completedOrActive
                                    ? const Color(0xFF111827)
                                    : const Color(0xFFE5E7EB),
                                borderRadius: BorderRadius.circular(999),
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              shortStageLabels[idx],
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: completedOrActive
                                    ? FontWeight.w700
                                    : FontWeight.w500,
                                color: completedOrActive
                                    ? const Color(0xFF111827)
                                    : const Color(0xFF9CA3AF),
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }),
                ),
                const SizedBox(height: 18),
                const Divider(height: 1, color: Color(0xFFF1F5F9)),
                const SizedBox(height: 14),

                // Driver Row (clean, minimal)
                Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: const BoxDecoration(
                        color: Color(0xFFF3F4F6),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.electric_rickshaw_rounded,
                        color: Color(0xFF111827),
                        size: 22,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            driverName,
                            style: const TextStyle(
                              fontSize: 15.5,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF111827),
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            autoReg.toLowerCase() == 'pending'
                                ? 'Fixed Daily Auto Driver · Vehicle pending'
                                : 'Fixed Daily Auto Driver · $autoReg',
                            style: const TextStyle(
                              fontSize: 12.5,
                              color: Color(0xFF6B7280),
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: onRefresh,
                      tooltip: 'Refresh Live',
                      style: IconButton.styleFrom(
                        side: const BorderSide(color: Color(0xFFE5E7EB)),
                      ),
                      icon: const Icon(
                        Icons.refresh_rounded,
                        size: 18,
                        color: Color(0xFF111827),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                const Divider(height: 1, color: Color(0xFFF1F5F9)),
                const SizedBox(height: 14),

                // Demo simulate stage button (if demo mode)
                if (isDemoMode &&
                    onSimulateNextStage != null &&
                    currentStage.next != null) ...[
                  FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: const Color(0xFF111827),
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                    onPressed: onSimulateNextStage,
                    icon: const Icon(Icons.fast_forward_rounded, size: 18),
                    label: Text(
                      'Simulate Next Stage: ${currentStage.next!.label}',
                    ),
                  ),
                  const SizedBox(height: 14),
                ],

                // Student ID Card Scan confirmation status
                _buildStudentIdScanSection(currentStage),
                const SizedBox(height: 14),

                if (isDemoMode &&
                    activeDemoRide != null &&
                    activeDemoRide!.stage == RideStage.rideCompleted) ...[
                  _buildRatingCard(activeDemoRide!),
                  const SizedBox(height: 14),
                ],

                // Bottom clean side-by-side outline action buttons (matching reference)
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: const Color(0xFF111827),
                          side: const BorderSide(color: Color(0xFFE5E7EB)),
                          padding: const EdgeInsets.symmetric(vertical: 13),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: onRefresh,
                        child: Text(
                          isDemoMode ? 'Refresh Status' : 'Refresh Live',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: const Color(0xFF111827),
                          side: const BorderSide(color: Color(0xFFE5E7EB)),
                          padding: const EdgeInsets.symmetric(vertical: 13),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: onReportIssue,
                        child: const Text(
                          'Report Issue',
                          style: TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  ({LatLng pickup, LatLng dropoff, String pickupName, String dropoffName})
      _resolveRouteEndpoints() {
    var pickup = const LatLng(12.9718, 77.5948);
    var dropoff = const LatLng(12.9854, 77.6078);
    var pickupName =
        isDemoMode ? (activeDemoRide?.pickupLabel ?? 'Authorized Pickup') : 'Pickup Stop';
    var dropoffName =
        isDemoMode ? (activeDemoRide?.dropoffLabel ?? 'Authorized Drop-off') : 'Drop Stop';

    final routes = (linkedRoster?['driverRoutes'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final routeId = linkedRoster?['routeId']?.toString();
    final pickupStopId = linkedRoster?['pickupStopId']?.toString();
    final dropStopId = linkedRoster?['dropStopId']?.toString();

    if (routes.isNotEmpty) {
      final route = routes.firstWhere(
        (r) => r['id']?.toString() == routeId,
        orElse: () => routes.first,
      );
      final stops = (route['stops'] as List<dynamic>? ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();
      if (stops.isNotEmpty) {
        final pStop = stops.firstWhere(
          (s) => s['id']?.toString() == pickupStopId,
          orElse: () => stops.first,
        );
        final dStop = stops.firstWhere(
          (s) => s['id']?.toString() == dropStopId,
          orElse: () => stops.last,
        );
        final pLat = (pStop['latitude'] as num?)?.toDouble();
        final pLng = (pStop['longitude'] as num?)?.toDouble();
        final dLat = (dStop['latitude'] as num?)?.toDouble();
        final dLng = (dStop['longitude'] as num?)?.toDouble();
        if (pLat != null && pLng != null) pickup = LatLng(pLat, pLng);
        if (dLat != null && dLng != null) dropoff = LatLng(dLat, dLng);
        if (pStop['name'] != null) pickupName = pStop['name'].toString();
        if (dStop['name'] != null) dropoffName = dStop['name'].toString();
      }
    }
    return (
      pickup: pickup,
      dropoff: dropoff,
      pickupName: pickupName,
      dropoffName: dropoffName,
    );
  }

  String _formatScanTime(DateTime? dt, {required String fallback}) {
    if (dt == null) return fallback;
    final hour12 = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
    final minute = dt.minute.toString().padLeft(2, '0');
    final period = dt.hour >= 12 ? 'PM' : 'AM';
    return '$hour12:$minute $period';
  }

  Widget _buildStudentIdScanSection(RideStage currentStage) {
    final pickupLabel = isDemoMode
        ? (activeDemoRide?.pickupLabel ?? 'Home — Green Park')
        : 'Assigned Pickup Stop';
    final dropoffLabel = isDemoMode
        ? (activeDemoRide?.dropoffLabel ?? 'Main Road Tuition Center')
        : 'Assigned Drop Stop';

    final pickupScanned =
        currentStage.stepNumber >= RideStage.childPickupConfirmed.stepNumber;
    final dropoffScanned =
        currentStage.stepNumber >= RideStage.rideCompleted.stepNumber;

    final pickupTimeLabel = pickupScanned
        ? _formatScanTime(
            activeDemoRide?.pickupTimestamp,
            fallback: '08:05 AM',
          )
        : 'Pending scan';
    final dropoffTimeLabel = dropoffScanned
        ? _formatScanTime(
            activeDemoRide?.dropoffTimestamp,
            fallback: '08:32 AM',
          )
        : 'Pending scan';

    return GroupedSection(
      dividerIndent: 16,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
          child: Row(
            children: [
              const Icon(
                Icons.qr_code_scanner_rounded,
                color: ParentTheme.ink,
                size: 19,
              ),
              const SizedBox(width: 10),
              const Expanded(
                child: Text(
                  'Student ID Card Scan',
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w700,
                    color: ParentTheme.ink,
                    letterSpacing: -0.2,
                  ),
                ),
              ),
              SemanticDotLabel(
                label: dropoffScanned
                    ? 'Dropped'
                    : pickupScanned
                        ? 'Boarded'
                        : 'Pending',
                color: dropoffScanned || pickupScanned
                    ? ParentTheme.positive
                    : ParentTheme.inkSecondary,
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'PICKUP SCAN',
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.5,
                        color: ParentTheme.inkMuted,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      pickupScanned ? 'Confirmed' : 'Awaiting scan',
                      style: TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w700,
                        color: pickupScanned
                            ? ParentTheme.positive
                            : ParentTheme.ink,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '$pickupTimeLabel · $pickupLabel',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 12,
                        color: ParentTheme.inkSecondary,
                        fontFeatures: ParentTheme.tabularFigures,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                width: 1,
                height: 44,
                margin: const EdgeInsets.symmetric(horizontal: 12),
                color: ParentTheme.border,
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'DROP-OFF SCAN',
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 0.5,
                        color: ParentTheme.inkMuted,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      dropoffScanned ? 'Confirmed' : 'Awaiting scan',
                      style: TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w700,
                        color: dropoffScanned
                            ? ParentTheme.positive
                            : ParentTheme.ink,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '$dropoffTimeLabel · $dropoffLabel',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 12,
                        color: ParentTheme.inkSecondary,
                        fontFeatures: ParentTheme.tabularFigures,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildRatingCard(ParentRideRecord ride) {
    return ParentSurfaceCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Ride Completed Safely',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: ParentTheme.primaryGreen,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            'Rate your auto ride with ${ride.driver.name} (optional):',
            style: const TextStyle(fontSize: 12, color: ParentTheme.textMuted),
          ),
          const SizedBox(height: 8),
          Row(
            children: List.generate(5, (i) {
              final star = i + 1;
              final filled = (ride.ratingGiven ?? 0) >= star;
              return IconButton(
                onPressed: onRateCompletedRide == null
                    ? null
                    : () => onRateCompletedRide!(star),
                icon: Icon(
                  filled ? Icons.star_rounded : Icons.star_border_rounded,
                  color: const Color(0xFFF59E0B),
                  size: 28,
                ),
                tooltip: 'Rate $star stars',
              );
            }),
          ),
        ],
      ),
    );
  }
}

/// Live Google Map canvas with safe Web SDK check, EagerGestureRecognizer,
/// smooth camera updates when driver GPS moves, and graceful fallback when offline.
class _LiveRouteGoogleMap extends StatefulWidget {
  const _LiveRouteGoogleMap({
    required this.driverLatLng,
    required this.pickupLatLng,
    required this.dropoffLatLng,
    required this.pickupLabel,
    required this.dropoffLabel,
    required this.speedKmh,
    required this.onRefresh,
  });

  final LatLng driverLatLng;
  final LatLng pickupLatLng;
  final LatLng dropoffLatLng;
  final String pickupLabel;
  final String dropoffLabel;
  final int? speedKmh;
  final VoidCallback onRefresh;

  @override
  State<_LiveRouteGoogleMap> createState() => _LiveRouteGoogleMapState();
}

class _LiveRouteGoogleMapState extends State<_LiveRouteGoogleMap> {
  GoogleMapController? _controller;

  @override
  void didUpdateWidget(covariant _LiveRouteGoogleMap oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.driverLatLng != widget.driverLatLng) {
      _controller?.animateCamera(
        CameraUpdate.newLatLng(widget.driverLatLng),
      );
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final canRenderGoogleMap = !kIsWeb || isGoogleMapsWebSdkReady;
    if (!canRenderGoogleMap) {
      return Container(
        key: const Key('parent_google_route_map'),
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFFE8F4FD), Color(0xFFE6FBF0)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        padding: const EdgeInsets.all(20),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.electric_rickshaw_rounded,
                size: 40,
                color: ParentTheme.primaryGreen,
              ),
              const SizedBox(height: 8),
              Text(
                '${widget.pickupLabel} → ${widget.dropoffLabel}',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontWeight: FontWeight.w800,
                  fontSize: 13.5,
                  color: ParentTheme.textPrimary,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                widget.speedKmh != null
                    ? 'Live GPS: ${widget.driverLatLng.latitude.toStringAsFixed(4)}, ${widget.driverLatLng.longitude.toStringAsFixed(4)} · ${widget.speedKmh} km/h'
                    : 'GPS: ${widget.driverLatLng.latitude.toStringAsFixed(4)}, ${widget.driverLatLng.longitude.toStringAsFixed(4)} · Speed unavailable',
                style: const TextStyle(
                  fontSize: 12,
                  color: ParentTheme.textSecondary,
                ),
              ),
            ],
          ),
        ),
      );
    }

    return GoogleMap(
      key: const Key('parent_google_route_map'),
      padding: const EdgeInsets.only(bottom: 28),
      initialCameraPosition: CameraPosition(
        target: widget.driverLatLng,
        zoom: ParentMapsConfig.defaultZoom,
      ),
      onMapCreated: (ctrl) => _controller = ctrl,
      myLocationEnabled: false,
      myLocationButtonEnabled: false,
      zoomControlsEnabled: false,
      mapToolbarEnabled: false,
      compassEnabled: false,
      markers: {
        Marker(
          markerId: const MarkerId('pickup_stop'),
          position: widget.pickupLatLng,
          infoWindow: InfoWindow(title: widget.pickupLabel),
          icon: BitmapDescriptor.defaultMarkerWithHue(
            BitmapDescriptor.hueViolet,
          ),
        ),
        Marker(
          markerId: const MarkerId('dropoff_stop'),
          position: widget.dropoffLatLng,
          infoWindow: InfoWindow(title: widget.dropoffLabel),
          icon: BitmapDescriptor.defaultMarkerWithHue(
            BitmapDescriptor.hueGreen,
          ),
        ),
        Marker(
          markerId: const MarkerId('auto_live'),
          position: widget.driverLatLng,
          infoWindow: InfoWindow(
            title: 'Auto Driver',
            snippet: widget.speedKmh != null
                ? '${widget.speedKmh} km/h'
                : 'Speed unavailable',
          ),
          icon: BitmapDescriptor.defaultMarkerWithHue(
            BitmapDescriptor.hueYellow,
          ),
        ),
      },
      polylines: {
        Polyline(
          polylineId: const PolylineId('parent_auto_route'),
          points: [
            widget.pickupLatLng,
            widget.driverLatLng,
            widget.dropoffLatLng,
          ],
          color: const Color(0xFF111827),
          width: 4,
        ),
      },
    );
  }
}
