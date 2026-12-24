import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import '../config/maps_availability.dart';
import '../config/maps_config.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../models/parent_demo_models.dart';
import '../theme/parent_theme.dart';
import '../widgets/stop_arrival_countdown_card.dart';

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

    final speedKmh = isDemoMode
        ? (activeDemoRide?.speedKmh ?? 32)
        : (recurringActive
            ? ((liveRecurringTrack?['speedKmh'] as num?)?.round() ?? 0)
            : 32);

    final liveEtaSec =
        (liveRecurringTrack?['etaSecondsToNextStop'] as num?)?.toInt();
    final showCountdown = currentStage == RideStage.driverEnRoute &&
        (isDemoMode ||
            !recurringActive ||
            liveRecurringTrack?['countdownActive'] == true ||
            (liveEtaSec != null && liveEtaSec <= 120));

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 24),
      children: [
        if (children.isNotEmpty) ...[
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: children
                .map(
                  (c) => ChoiceChip(
                    label: Text(c.fullName),
                    selected: selectedChildId == c.id,
                    onSelected: (_) => onSelectChild(c.id),
                  ),
                )
                .toList(),
          ),
          const SizedBox(height: 12),
        ],
        if (loading)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 40),
            child: Center(child: CircularProgressIndicator()),
          )
        else if (!hasActiveRide && !isDemoMode && linkedRoster != null)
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
        else if (!hasActiveRide)
          EmptyStateCard(
            icon: Icons.electric_rickshaw,
            title: 'No fixed auto driver linked yet',
            message:
                'Link your neighborhood Auto Driver once to get automatic daily Morning & Return tracking with live speed and Student ID Card scans — no daily booking needed.',
            actionLabel: 'Link Auto Driver & Assign Stop',
            onAction: onBookRide,
          )
        else ...[
          // 2-Minute Stop Arrival Countdown + Live Speed badge when driver is en route to pickup
          if (showCountdown) ...[
            StopArrivalCountdownCard(
              pickupLabel: isDemoMode
                  ? (activeDemoRide?.pickupLabel ?? 'Authorized Pickup Stop')
                  : 'Authorized Pickup Stop',
              speedKmh: speedKmh,
              isDemoMode: isDemoMode,
              initialSeconds: isDemoMode ? 118 : (liveEtaSec ?? 118),
            ),
            const SizedBox(height: 14),
          ],

          // Styled Route Map Card
          _buildStyledRouteMapCard(context, currentStage, speedKmh),
          const SizedBox(height: 14),

          // Student ID Card Scan Pickup & Drop-off Confirmation Status
          _buildStudentIdScanSection(currentStage),
          const SizedBox(height: 14),

          // Driver & Auto Verification Card
          _buildDriverAutoCard(),
          const SizedBox(height: 14),

          // Vertical Journey Progress Stepper (Daily Fixed-Driver Trip Progress)
          _buildVerticalJourneyStepper(currentStage),
          const SizedBox(height: 14),

          // Completed Ride Rating Card
          if (isDemoMode &&
              activeDemoRide != null &&
              activeDemoRide!.stage == RideStage.rideCompleted) ...[
            _buildRatingCard(activeDemoRide!),
            const SizedBox(height: 14),
          ],

          // Action Row: Refresh + Report Issue
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: onRefresh,
                  icon: const Icon(Icons.refresh, size: 18),
                  label: Text(isDemoMode ? 'Refresh Status' : 'Refresh Live'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: ParentTheme.redText,
                    side: const BorderSide(color: Color(0xFFFECACA)),
                  ),
                  onPressed: onReportIssue,
                  icon: const Icon(Icons.report_problem_outlined, size: 18),
                  label: const Text('Report Issue'),
                ),
              ),
            ],
          ),
        ],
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

  Widget _buildStyledRouteMapCard(
    BuildContext context,
    RideStage stage,
    int speedKmh,
  ) {
    final recurringLoc = liveRecurringTrack?['location'] as Map<String, dynamic>?;
    final recurringLat = (recurringLoc?['latitude'] as num?)?.toDouble();
    final recurringLng = (recurringLoc?['longitude'] as num?)?.toDouble();
    final recurringRecordedAt = recurringLoc?['recordedAt'] != null
        ? DateTime.tryParse(recurringLoc!['recordedAt'].toString())
        : null;
    final location = liveJourneyView?.location ?? liveDirectRide?.location;
    final effectiveFreshness = !isDemoMode && liveRecurringTrack?['freshness'] != null
        ? LocationFreshness.fromApi(liveRecurringTrack!['freshness'].toString())
        : liveFreshness;
    final endpoints = _resolveRouteEndpoints();
    final pickupLabel = endpoints.pickupName;
    final dropoffLabel = endpoints.dropoffName;
    final progress = (stage.stepNumber - 1) / (RideStage.values.length - 1);
    final driverLatLng = LatLng(
      recurringLat ??
          location?.latitude ??
          (endpoints.pickup.latitude +
              (endpoints.dropoff.latitude - endpoints.pickup.latitude) * progress),
      recurringLng ??
          location?.longitude ??
          (endpoints.pickup.longitude +
              (endpoints.dropoff.longitude - endpoints.pickup.longitude) * progress),
    );
    final mapHeight =
        (MediaQuery.of(context).size.height * 0.44).clamp(320.0, 440.0);

    return ParentSurfaceCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Expanded Live Map Canvas with floating status overlays
          ClipRRect(
            borderRadius: const BorderRadius.vertical(top: Radius.circular(17)),
            child: SizedBox(
              height: mapHeight,
              child: Stack(
                children: [
                  Positioned.fill(
                    child: _LiveRouteGoogleMap(
                      driverLatLng: driverLatLng,
                      pickupLatLng: endpoints.pickup,
                      dropoffLatLng: endpoints.dropoff,
                      pickupLabel: pickupLabel,
                      dropoffLabel: dropoffLabel,
                      speedKmh: speedKmh,
                      onRefresh: onRefresh,
                    ),
                  ),

                  // Top Floating Route & Freshness Header Card
                  Positioned(
                    top: 10,
                    left: 10,
                    right: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 9,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.96),
                        borderRadius: BorderRadius.circular(14),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x180F172A),
                            blurRadius: 12,
                            offset: Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Row(
                        children: [
                          Container(
                            width: 34,
                            height: 34,
                            decoration: BoxDecoration(
                              color: ParentTheme.softGreenBg,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: const Icon(
                              Icons.electric_rickshaw,
                              color: ParentTheme.pillGreenText,
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  '$pickupLabel → $dropoffLabel',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: ParentTheme.textPrimary,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 4,
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  children: [
                                    if (isDemoMode)
                                      const StatusPill(
                                        label: 'Simulated GPS (Demo Only)',
                                        backgroundColor:
                                            ParentTheme.softAmberBg,
                                        textColor: ParentTheme.amberText,
                                        icon: Icons.science_outlined,
                                      )
                                    else
                                      LocationFreshnessBadge(
                                        freshness: effectiveFreshness,
                                        recordedAt:
                                            recurringRecordedAt ?? location?.recordedAt,
                                      ),
                                    StatusPill(
                                      label: '$speedKmh km/h',
                                      backgroundColor: ParentTheme.softGreenBg,
                                      textColor: ParentTheme.pillGreenText,
                                      icon: Icons.speed_rounded,
                                    ),
                                    StatusPill(
                                      label:
                                          'Step ${stage.stepNumber}/${RideStage.values.length}',
                                      backgroundColor: ParentTheme.softBlueBg,
                                      textColor: ParentTheme.primaryBlue,
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  // Pickup Pin Label Badge (left-upper route start)
                  Positioned(
                    left: 14,
                    bottom: 66,
                    child: _mapPinChip(
                      icon: Icons.home_rounded,
                      color: ParentTheme.primaryBlue,
                      label: 'Pickup',
                    ),
                  ),

                  // Destination Pin Label Badge (bottom-right route end)
                  Positioned(
                    right: 54,
                    bottom: 14,
                    child: _mapPinChip(
                      icon: Icons.flag_rounded,
                      color: ParentTheme.primaryGreen,
                      label: 'Drop-off',
                    ),
                  ),

                  // Bottom-right subtle recenter indicator
                  Positioned(
                    right: 12,
                    bottom: 12,
                    child: Material(
                      color: Colors.white,
                      elevation: 2,
                      shape: const CircleBorder(),
                      child: InkWell(
                        customBorder: const CircleBorder(),
                        onTap: onRefresh,
                        child: const Padding(
                          padding: EdgeInsets.all(8),
                          child: Icon(
                            Icons.my_location_rounded,
                            size: 18,
                            color: ParentTheme.primaryBlue,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Stage Summary + Honest Coordinates / Demo Control Footer
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(7),
                      decoration: BoxDecoration(
                        color: ParentTheme.softBlueBg,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(
                        Icons.schedule_rounded,
                        size: 16,
                        color: ParentTheme.primaryBlue,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            stage.label,
                            style: const TextStyle(
                              fontSize: 15.5,
                              fontWeight: FontWeight.w800,
                              color: ParentTheme.textPrimary,
                            ),
                          ),
                          Text(
                            stage.description,
                            style: const TextStyle(
                              fontSize: 12,
                              color: ParentTheme.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  isDemoMode
                      ? 'Simulated route preview (synthetic demo): $pickupLabel → $dropoffLabel'
                      : (recurringLat != null && recurringLng != null
                          ? 'Live auto coordinates: ${recurringLat.toStringAsFixed(4)}, ${recurringLng.toStringAsFixed(4)}'
                          : (location != null
                              ? 'Last reported coordinates: ${location.latitude.toStringAsFixed(4)}, ${location.longitude.toStringAsFixed(4)}'
                              : 'Live GPS updates appear while your fixed auto driver is on this trip.')),
                  style: const TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: ParentTheme.textMuted,
                  ),
                ),
                if (isDemoMode &&
                    onSimulateNextStage != null &&
                    stage.next != null) ...[
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: ParentTheme.primaryGreen,
                      ),
                      onPressed: onSimulateNextStage,
                      icon: const Icon(Icons.fast_forward_rounded, size: 18),
                      label: Text('Simulate Next Stage: ${stage.next!.label}'),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _mapPinChip({
    required IconData icon,
    required Color color,
    required String label,
  }) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.94),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.28)),
        boxShadow: const [
          BoxShadow(
            color: Color(0x140F172A),
            blurRadius: 6,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: color),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w700,
              color: color,
            ),
          ),
        ],
      ),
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

    return ParentSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: ParentTheme.softLavender,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(
                  Icons.qr_code_scanner_rounded,
                  color: ParentTheme.deepPlum,
                  size: 19,
                ),
              ),
              const SizedBox(width: 10),
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Student ID Card Scan',
                      style: TextStyle(
                        fontSize: 14.5,
                        fontWeight: FontWeight.w800,
                        color: ParentTheme.textPrimary,
                      ),
                    ),
                    Text(
                      'Automatic boarding & drop-off confirmation (no booking OTP)',
                      style: TextStyle(
                        fontSize: 11.5,
                        color: ParentTheme.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: pickupScanned
                        ? ParentTheme.mintStripBg
                        : ParentTheme.surfaceCanvas,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: pickupScanned
                          ? ParentTheme.mintStripBorder
                          : ParentTheme.cardBorder,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            pickupScanned
                                ? Icons.check_circle_rounded
                                : Icons.badge_outlined,
                            size: 14,
                            color: pickupScanned
                                ? ParentTheme.pillGreenText
                                : ParentTheme.deepPlum,
                          ),
                          const SizedBox(width: 5),
                          const Expanded(
                            child: Text(
                              'PICKUP ID SCAN',
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.5,
                                color: ParentTheme.deepPlum,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        pickupScanned ? 'Confirmed' : 'Awaiting Scan',
                        style: TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w800,
                          color: pickupScanned
                              ? ParentTheme.pillGreenText
                              : ParentTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        pickupTimeLabel,
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: ParentTheme.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        pickupLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11,
                          color: ParentTheme.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: dropoffScanned
                        ? ParentTheme.mintStripBg
                        : ParentTheme.softLavender.withValues(alpha: 0.55),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: dropoffScanned
                          ? ParentTheme.mintStripBorder
                          : ParentTheme.lavenderBorder,
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            dropoffScanned
                                ? Icons.check_circle_rounded
                                : Icons.badge_outlined,
                            size: 14,
                            color: dropoffScanned
                                ? ParentTheme.pillGreenText
                                : ParentTheme.deepPlum,
                          ),
                          const SizedBox(width: 5),
                          const Expanded(
                            child: Text(
                              'DROP-OFF ID SCAN',
                              style: TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.5,
                                color: ParentTheme.deepPlum,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        dropoffScanned ? 'Confirmed' : 'Awaiting Scan',
                        style: TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w800,
                          color: dropoffScanned
                              ? ParentTheme.pillGreenText
                              : ParentTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        dropoffTimeLabel,
                        style: const TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: ParentTheme.textSecondary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        dropoffLabel,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11,
                          color: ParentTheme.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildDriverAutoCard() {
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
    final model = isDemoMode
        ? activeDemoRide?.driver.vehicleModel ?? 'Fixed Daily Auto Driver'
        : 'Fixed Daily Auto Driver';

    return ParentSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Row(
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: const BoxDecoration(
              color: ParentTheme.softGreenBg,
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.verified_user_rounded,
              color: ParentTheme.pillGreenText,
              size: 24,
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
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: ParentTheme.textPrimary,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '$autoReg · $model',
                  style: const TextStyle(
                    fontSize: 12,
                    color: ParentTheme.textMuted,
                  ),
                ),
              ],
            ),
          ),
          const StatusPill(
            label: 'Verified',
            backgroundColor: ParentTheme.softGreenBg,
            textColor: ParentTheme.pillGreenText,
            icon: Icons.verified_outlined,
          ),
        ],
      ),
    );
  }

  Widget _buildVerticalJourneyStepper(RideStage currentStage) {
    final currentIndex = RideStage.values.indexOf(currentStage);

    return ParentSurfaceCard(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionHeader(
            title: 'Daily Trip Progress',
            trailing: StatusPill(
              label: '${currentIndex + 1}/${RideStage.values.length}',
              backgroundColor: ParentTheme.softGreenBg,
              textColor: ParentTheme.pillGreenText,
            ),
          ),
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: LinearProgressIndicator(
              value: (currentIndex + 1) / RideStage.values.length,
              minHeight: 7,
              backgroundColor: const Color(0xFFE2E8F0),
              valueColor: const AlwaysStoppedAnimation<Color>(
                ParentTheme.primaryGreen,
              ),
            ),
          ),
          const SizedBox(height: 14),
          ...RideStage.values.asMap().entries.map((entry) {
            final idx = entry.key;
            final stage = entry.value;
            final done = idx < currentIndex;
            final active = idx == currentIndex;
            final isLast = idx == RideStage.values.length - 1;

            return IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Vertical timeline node & connecting rail
                  SizedBox(
                    width: 26,
                    child: Column(
                      children: [
                        Container(
                          width: 22,
                          height: 22,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: done
                                ? ParentTheme.pillGreenText
                                : active
                                    ? ParentTheme.primaryBlue
                                    : const Color(0xFFE2E8F0),
                            border: active
                                ? Border.all(
                                    color: const Color(0xFFBFDBFE),
                                    width: 3,
                                  )
                                : null,
                          ),
                          child: Icon(
                            done
                                ? Icons.check_rounded
                                : active
                                    ? Icons.electric_rickshaw
                                    : Icons.circle,
                            size: done ? 13 : (active ? 11 : 6),
                            color: done || active
                                ? Colors.white
                                : const Color(0xFF94A3B8),
                          ),
                        ),
                        if (!isLast)
                          Expanded(
                            child: Container(
                              width: 2,
                              margin: const EdgeInsets.symmetric(vertical: 2),
                              color: done
                                  ? ParentTheme.pillGreenText
                                  : const Color(0xFFE2E8F0),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  // Stage label & description
                  Expanded(
                    child: Padding(
                      padding: EdgeInsets.only(bottom: isLast ? 0 : 10),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  '${stage.stepNumber}. ${stage.label}',
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: active
                                        ? FontWeight.w800
                                        : (done
                                            ? FontWeight.w700
                                            : FontWeight.w500),
                                    color: active
                                        ? ParentTheme.primaryBlue
                                        : done
                                            ? ParentTheme.textPrimary
                                            : ParentTheme.textMuted,
                                  ),
                                ),
                                if (active || done)
                                  Text(
                                    stage.description,
                                    style: const TextStyle(
                                      fontSize: 11.5,
                                      color: ParentTheme.textMuted,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                          if (active)
                            const StatusPill(
                              label: 'Current',
                              backgroundColor: ParentTheme.softBlueBg,
                              textColor: ParentTheme.primaryBlue,
                            ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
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
  final int speedKmh;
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
                'Live GPS: ${widget.driverLatLng.latitude.toStringAsFixed(4)}, ${widget.driverLatLng.longitude.toStringAsFixed(4)} · ${widget.speedKmh} km/h',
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
      initialCameraPosition: CameraPosition(
        target: widget.driverLatLng,
        zoom: ParentMapsConfig.defaultZoom,
      ),
      onMapCreated: (ctrl) => _controller = ctrl,
      myLocationEnabled: false,
      myLocationButtonEnabled: false,
      zoomControlsEnabled: true,
      mapToolbarEnabled: true,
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
            snippet: '${widget.speedKmh} km/h',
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
          color: ParentTheme.primaryGreen,
          width: 5,
        ),
      },
    );
  }
}
