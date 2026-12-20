import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../models/parent_demo_models.dart';
import '../theme/parent_theme.dart';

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

  @override
  Widget build(BuildContext context) {
    final currentStage = isDemoMode
        ? (activeDemoRide?.stage ?? RideStage.driverEnRoute)
        : (liveDirectRide != null
            ? RideStage.fromApiStatus(liveDirectRide!.status)
            : RideStage.fromApiStatus(
                liveJourneyView?.journey?.status ?? 'DRIVER_ASSIGNED',
              ));

    final hasActiveRide = isDemoMode
        ? activeDemoRide != null
        : (liveDirectRide != null || liveJourneyView?.journey != null);

    final speedKmh = isDemoMode
        ? (activeDemoRide?.speedKmh ?? 32)
        : 32;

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
        else if (!hasActiveRide)
          EmptyStateCard(
            icon: Icons.electric_rickshaw,
            title: 'No linked auto ride right now',
            message:
                'Complete the one-time Auto Driver link to track daily Morning & Return rides with live speed and Student ID Card Scan confirmations.',
            actionLabel: 'Link Auto Driver & Assign Stop',
            onAction: onBookRide,
          )
        else ...[
          // 2-Minute Stop Arrival Countdown + Live Speed badge when driver is en route to pickup
          if (currentStage == RideStage.driverEnRoute) ...[
            _StopArrivalCountdownCard(
              pickupLabel: isDemoMode
                  ? (activeDemoRide?.pickupLabel ?? 'Authorized Pickup Stop')
                  : 'Authorized Pickup Stop',
              speedKmh: speedKmh,
              isDemoMode: isDemoMode,
            ),
            const SizedBox(height: 14),
          ],

          // Styled Vector Route Map Canvas (explicitly distinguishes Simulated vs Live/Stale/Unavailable)
          _buildStyledRouteMapCard(currentStage, speedKmh),
          const SizedBox(height: 14),

          // Student ID Card Scan Pickup & Drop-off Confirmation Status
          _buildStudentIdScanSection(currentStage),
          const SizedBox(height: 14),

          // Driver & Auto Verification Card
          _buildDriverAutoCard(),
          const SizedBox(height: 14),

          // Vertical Journey Progress Stepper (10-Stage Auto Ride Progress)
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

  Widget _buildStyledRouteMapCard(RideStage stage, int speedKmh) {
    final location = liveJourneyView?.location ?? liveDirectRide?.location;
    final pickupLabel = isDemoMode
        ? (activeDemoRide?.pickupLabel ?? 'Authorized Pickup')
        : 'Pickup Point';
    final dropoffLabel = isDemoMode
        ? (activeDemoRide?.dropoffLabel ?? 'Authorized Drop-off')
        : 'Drop-off Point';
    final progress = (stage.stepNumber - 1) / (RideStage.values.length - 1);

    return ParentSurfaceCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Styled Map Canvas with floating status overlays
          ClipRRect(
            borderRadius: const BorderRadius.vertical(top: Radius.circular(17)),
            child: SizedBox(
              height: 192,
              child: Stack(
                children: [
                  Positioned.fill(
                    child: CustomPaint(
                      painter: _AutoRouteMapPainter(progress: progress),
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
                                        freshness: liveFreshness,
                                        recordedAt: location?.recordedAt,
                                      ),
                                    StatusPill(
                                      label: '$speedKmh km/h',
                                      backgroundColor: ParentTheme.softGreenBg,
                                      textColor: ParentTheme.pillGreenText,
                                      icon: Icons.speed_rounded,
                                    ),
                                    StatusPill(
                                      label: 'Stage ${stage.stepNumber}/10',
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
                      : (location != null
                          ? 'Last reported coordinates: ${location.latitude.toStringAsFixed(4)}, ${location.longitude.toStringAsFixed(4)}'
                          : 'Location updates appear only while an authorized auto ride is active.'),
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
        currentStage.stepNumber >= RideStage.childHandoverConfirmed.stepNumber;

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
        : (liveDirectRide?.driverName ?? 'Assigned Auto Driver');
    final autoReg = isDemoMode
        ? activeDemoRide?.driver.autoRegistration ?? 'TS 09 UA 4821'
        : (liveDirectRide?.autoRegistration ??
            liveJourneyView?.journey?.vehicleRegistration ??
            'Pending');
    final model = isDemoMode
        ? activeDemoRide?.driver.vehicleModel ?? 'Verified Auto-Rickshaw'
        : 'Verified Private Auto-Rickshaw';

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
            title: '10-Stage Auto Ride Progress',
            trailing: StatusPill(
              label: '${currentIndex + 1}/10',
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

/// Vector-styled route map canvas inspired by parent.png:
/// soft street grid, park patches, Cobalt Blue polyline, pickup & destination pins,
/// and a highlighted auto-rickshaw marker positioned along the route.
class _AutoRouteMapPainter extends CustomPainter {
  const _AutoRouteMapPainter({required this.progress});

  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    // 1. Calm map land base
    final bgPaint = Paint()..color = const Color(0xFFEEF4F9);
    canvas.drawRect(Offset.zero & size, bgPaint);

    // 2. Soft park / green neighborhood blocks
    final parkPaint = Paint()..color = const Color(0xFFDDF1DC);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.04, size.height * 0.28, size.width * 0.24,
            size.height * 0.34),
        const Radius.circular(14),
      ),
      parkPaint,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.66, size.height * 0.14, size.width * 0.28,
            size.height * 0.28),
        const Radius.circular(14),
      ),
      parkPaint,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.16, size.height * 0.72, size.width * 0.32,
            size.height * 0.22),
        const Radius.circular(12),
      ),
      Paint()..color = const Color(0xFFE6F4E5),
    );

    // 3. Styled street grid (minor & major roads)
    final minorRoad = Paint()
      ..color = const Color(0xFFFDFEFF)
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round;

    final majorRoadBorder = Paint()
      ..color = const Color(0xFFD9E3EE)
      ..strokeWidth = 9.5
      ..strokeCap = StrokeCap.round;

    final majorRoadFill = Paint()
      ..color = Colors.white
      ..strokeWidth = 7.0
      ..strokeCap = StrokeCap.round;

    // Horizontal & angled minor streets
    for (final yFrac in [0.24, 0.48, 0.70, 0.88]) {
      canvas.drawLine(
        Offset(0, size.height * yFrac),
        Offset(size.width, size.height * (yFrac - 0.04)),
        minorRoad,
      );
    }
    for (final xFrac in [0.18, 0.42, 0.68, 0.86]) {
      canvas.drawLine(
        Offset(size.width * xFrac, 0),
        Offset(size.width * (xFrac + 0.05), size.height),
        minorRoad,
      );
    }

    // Major diagonal avenues
    final avenue1Start = Offset(0, size.height * 0.62);
    final avenue1End = Offset(size.width, size.height * 0.32);
    canvas.drawLine(avenue1Start, avenue1End, majorRoadBorder);
    canvas.drawLine(avenue1Start, avenue1End, majorRoadFill);

    final avenue2Start = Offset(size.width * 0.28, 0);
    final avenue2End = Offset(size.width * 0.56, size.height);
    canvas.drawLine(avenue2Start, avenue2End, majorRoadBorder);
    canvas.drawLine(avenue2Start, avenue2End, majorRoadFill);

    // 4. Route polyline waypoints (Pickup -> intermediate turns -> Destination)
    final waypoints = <Offset>[
      Offset(size.width * 0.16, size.height * 0.72),
      Offset(size.width * 0.30, size.height * 0.55),
      Offset(size.width * 0.50, size.height * 0.50),
      Offset(size.width * 0.64, size.height * 0.66),
      Offset(size.width * 0.80, size.height * 0.80),
    ];

    final routePath = Path()..moveTo(waypoints.first.dx, waypoints.first.dy);
    for (int i = 1; i < waypoints.length; i++) {
      routePath.lineTo(waypoints[i].dx, waypoints[i].dy);
    }

    // Soft outer route glow
    canvas.drawPath(
      routePath,
      Paint()
        ..color = ParentTheme.primaryBlue.withValues(alpha: 0.20)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 10
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );

    // Crisp Cobalt Blue route line
    canvas.drawPath(
      routePath,
      Paint()
        ..color = ParentTheme.primaryBlue
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4.2
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round,
    );

    // Small white waypoint dots at intermediate turns
    for (int i = 1; i < waypoints.length - 1; i++) {
      canvas.drawCircle(
        waypoints[i],
        4.5,
        Paint()..color = ParentTheme.primaryBlue,
      );
      canvas.drawCircle(
        waypoints[i],
        2.3,
        Paint()..color = Colors.white,
      );
    }

    // 5. Pickup Pin (Start)
    _drawPin(
      canvas,
      waypoints.first,
      outerColor: ParentTheme.primaryBlue,
      innerColor: Colors.white,
    );

    // 6. Destination Pin (End)
    _drawPin(
      canvas,
      waypoints.last,
      outerColor: ParentTheme.primaryGreen,
      innerColor: Colors.white,
    );

    // 7. Highlighted Auto-Rickshaw Marker positioned along the polyline
    final autoPos = _interpolateAlong(waypoints, progress.clamp(0.08, 0.94));

    // Soft halo
    canvas.drawCircle(
      autoPos,
      20,
      Paint()..color = const Color(0xFFF59E0B).withValues(alpha: 0.24),
    );
    // White ring
    canvas.drawCircle(
      autoPos,
      14,
      Paint()..color = Colors.white,
    );
    // Amber-gold auto marker core
    canvas.drawCircle(
      autoPos,
      11.5,
      Paint()..color = const Color(0xFFF59E0B),
    );
    // Crisp dark auto-rickshaw silhouette roof + cabin inside marker
    final autoCab = RRect.fromRectAndRadius(
      Rect.fromCenter(center: autoPos, width: 12, height: 8),
      const Radius.circular(3),
    );
    canvas.drawRRect(autoCab, Paint()..color = const Color(0xFF0F172A));
    canvas.drawRect(
      Rect.fromCenter(
        center: autoPos + const Offset(2.5, -0.5),
        width: 4,
        height: 4,
      ),
      Paint()..color = const Color(0xFFFEF08A),
    );
  }

  void _drawPin(
    Canvas canvas,
    Offset center, {
    required Color outerColor,
    required Color innerColor,
  }) {
    canvas.drawCircle(
      center,
      11,
      Paint()..color = outerColor.withValues(alpha: 0.22),
    );
    canvas.drawCircle(center, 7.5, Paint()..color = outerColor);
    canvas.drawCircle(center, 3.2, Paint()..color = innerColor);
  }

  Offset _interpolateAlong(List<Offset> points, double t) {
    if (points.length < 2) return points.first;
    final segLengths = <double>[];
    double total = 0;
    for (int i = 0; i < points.length - 1; i++) {
      final len = (points[i + 1] - points[i]).distance;
      segLengths.add(len);
      total += len;
    }
    double target = total * t;
    for (int i = 0; i < segLengths.length; i++) {
      if (target <= segLengths[i] || i == segLengths.length - 1) {
        final localT =
            segLengths[i] == 0 ? 0.0 : (target / segLengths[i]).clamp(0.0, 1.0);
        return Offset.lerp(points[i], points[i + 1], localT)!;
      }
      target -= segLengths[i];
    }
    return points.last;
  }

  @override
  bool shouldRepaint(covariant _AutoRouteMapPainter oldDelegate) {
    return (oldDelegate.progress - progress).abs() > math.pow(10, -4);
  }
}

/// 2-Minute Stop Arrival Countdown banner shown when the auto driver is en route
/// to the authorized pickup stop (`RideStage.driverEnRoute`).
class _StopArrivalCountdownCard extends StatefulWidget {
  const _StopArrivalCountdownCard({
    required this.pickupLabel,
    required this.speedKmh,
    required this.isDemoMode,
  });

  final String pickupLabel;
  final int speedKmh;
  final bool isDemoMode;

  @override
  State<_StopArrivalCountdownCard> createState() =>
      _StopArrivalCountdownCardState();
}

class _StopArrivalCountdownCardState extends State<_StopArrivalCountdownCard> {
  static const int _initialSeconds = 118; // 01:58
  late int _remainingSeconds;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _remainingSeconds = _initialSeconds;
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_remainingSeconds <= 0) {
        timer.cancel();
        return;
      }
      setState(() => _remainingSeconds -= 1);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  String get _formattedCountdown {
    final mins = (_remainingSeconds ~/ 60).toString().padLeft(2, '0');
    final secs = (_remainingSeconds % 60).toString().padLeft(2, '0');
    return '$mins:$secs';
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [ParentTheme.deepPlum, ParentTheme.deepPlumSoft],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(18),
        boxShadow: ParentTheme.cardShadow,
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: ParentTheme.mintCircleBg,
              borderRadius: BorderRadius.circular(14),
            ),
            child: const Icon(
              Icons.timer_rounded,
              color: ParentTheme.vibrantMint,
              size: 26,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Auto arriving at your stop in ~$_formattedCountdown — Be ready!',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    height: 1.25,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  widget.isDemoMode
                      ? 'Pickup stop: ${widget.pickupLabel} · Driving Speed: ${widget.speedKmh} km/h (Simulated)'
                      : 'Pickup stop: ${widget.pickupLabel} · Driving Speed: ${widget.speedKmh} km/h',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Color(0xFFE9D5FF),
                    fontSize: 11.5,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: ParentTheme.vibrantMint,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              _formattedCountdown,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 13,
                fontWeight: FontWeight.w900,
                fontFeatures: [FontFeature.tabularFigures()],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
