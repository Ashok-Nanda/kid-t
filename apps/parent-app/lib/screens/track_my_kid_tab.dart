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

    final pickupOtp = isDemoMode
        ? activeDemoRide?.pickupOtp
        : liveDirectRide?.pickupVerificationCode;
    final handoverOtp = isDemoMode
        ? activeDemoRide?.handoverOtp
        : liveDirectRide?.handoverVerificationCode;

    final hasActiveRide = isDemoMode
        ? activeDemoRide != null
        : (liveDirectRide != null || liveJourneyView?.journey != null);

    return ListView(
      padding: const EdgeInsets.all(16),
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
            title: 'No active auto ride right now',
            message:
                'Book a verified auto-rickshaw ride to view the 10-stage journey progress and OTP verification codes.',
            actionLabel: 'Book an Auto Ride',
            onAction: onBookRide,
          )
        else ...[
          // GPS / Map Visual Card (explicitly distinguishes Simulated vs Live/Stale/Unavailable)
          _buildLocationCard(currentStage),
          const SizedBox(height: 14),

          // Pickup OTP & Handover OTP Cards
          _buildOtpRow(pickupOtp, handoverOtp),
          const SizedBox(height: 14),

          // Driver & Auto Verification Card
          _buildDriverAutoCard(),
          const SizedBox(height: 14),

          // 10-Stage Status Bar (Section 10)
          _buildTenStageBar(currentStage),
          const SizedBox(height: 14),

          // Completed Ride Rating Card (P25–P26)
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

  Widget _buildLocationCard(RideStage stage) {
    final location = liveJourneyView?.location ?? liveDirectRide?.location;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFFE0F2FE), Color(0xFFECFDF5)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFBAE6FD)),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              if (isDemoMode)
                const StatusPill(
                  label: 'Simulated GPS (Demo Only)',
                  backgroundColor: ParentTheme.softAmberBg,
                  textColor: ParentTheme.amberText,
                  icon: Icons.science_outlined,
                )
              else
                LocationFreshnessBadge(
                  freshness: liveFreshness,
                  recordedAt: location?.recordedAt,
                ),
              StatusPill(
                label: 'Stage ${stage.stepNumber}/10',
                backgroundColor: Colors.white,
                textColor: ParentTheme.primaryBlue,
              ),
            ],
          ),
          const SizedBox(height: 14),
          const Icon(
            Icons.electric_rickshaw,
            size: 44,
            color: ParentTheme.primaryBlue,
          ),
          const SizedBox(height: 6),
          Text(
            stage.label,
            style: const TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.w800,
              color: ParentTheme.textPrimary,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            stage.description,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 12,
              color: ParentTheme.textSecondary,
            ),
          ),
          const SizedBox(height: 10),
          Text(
            isDemoMode
                ? 'Simulated route preview: ${activeDemoRide!.pickupLabel} → ${activeDemoRide!.dropoffLabel}'
                : (location != null
                    ? 'Last reported coordinates: ${location.latitude.toStringAsFixed(4)}, ${location.longitude.toStringAsFixed(4)}'
                    : 'Location updates appear only while an authorized auto ride is active.'),
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: ParentTheme.textPrimary,
            ),
          ),
          if (isDemoMode &&
              onSimulateNextStage != null &&
              stage.next != null) ...[
            const SizedBox(height: 12),
            FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: ParentTheme.primaryGreen,
              ),
              onPressed: onSimulateNextStage,
              icon: const Icon(Icons.fast_forward, size: 18),
              label: Text('Simulate Next Stage: ${stage.next!.label}'),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildOtpRow(String? pickupOtp, String? handoverOtp) {
    return Row(
      children: [
        Expanded(
          child: Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ParentTheme.softGreenBg,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFFA7F3D0)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'PICKUP OTP',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.6,
                    color: ParentTheme.primaryGreen,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  pickupOtp ?? '—',
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 3,
                    color: ParentTheme.primaryGreen,
                  ),
                ),
                const SizedBox(height: 2),
                const Text(
                  'Share at pickup only',
                  style: TextStyle(fontSize: 11, color: Color(0xFF065F46)),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ParentTheme.softBlueBg,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: const Color(0xFFBAE6FD)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'HANDOVER OTP',
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.6,
                    color: ParentTheme.primaryBlue,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  handoverOtp ?? '—',
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 3,
                    color: ParentTheme.primaryBlue,
                  ),
                ),
                const SizedBox(height: 2),
                const Text(
                  'For authorized drop-off',
                  style: TextStyle(fontSize: 11, color: ParentTheme.primaryBlue),
                ),
              ],
            ),
          ),
        ),
      ],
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

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          children: [
            const CircleAvatar(
              radius: 22,
              backgroundColor: ParentTheme.softGreenBg,
              child: Icon(Icons.verified_user, color: ParentTheme.primaryGreen),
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
                      fontWeight: FontWeight.w700,
                      color: ParentTheme.textPrimary,
                    ),
                  ),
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
              icon: Icons.verified_outlined,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTenStageBar(RideStage currentStage) {
    final currentIndex = RideStage.values.indexOf(currentStage);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SectionHeader(title: '10-Stage Auto Ride Progress'),
            const SizedBox(height: 10),
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: LinearProgressIndicator(
                value: (currentIndex + 1) / RideStage.values.length,
                minHeight: 8,
                backgroundColor: const Color(0xFFE2E8F0),
                valueColor: const AlwaysStoppedAnimation<Color>(
                  ParentTheme.primaryGreen,
                ),
              ),
            ),
            const SizedBox(height: 12),
            ...RideStage.values.asMap().entries.map((entry) {
              final idx = entry.key;
              final stage = entry.value;
              final done = idx < currentIndex;
              final active = idx == currentIndex;

              return Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  children: [
                    Icon(
                      done
                          ? Icons.check_circle
                          : active
                              ? Icons.radio_button_checked
                              : Icons.radio_button_unchecked,
                      size: 18,
                      color: done
                          ? ParentTheme.primaryGreen
                          : active
                              ? ParentTheme.primaryBlue
                              : const Color(0xFFCBD5E1),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        '${stage.stepNumber}. ${stage.label}',
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight:
                              active ? FontWeight.w700 : FontWeight.w500,
                          color: active
                              ? ParentTheme.primaryBlue
                              : done
                                  ? ParentTheme.textPrimary
                                  : ParentTheme.textMuted,
                        ),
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
              );
            }),
          ],
        ),
      ),
    );
  }

  Widget _buildRatingCard(ParentRideRecord ride) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Ride Completed Safely',
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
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
                    filled ? Icons.star : Icons.star_border,
                    color: const Color(0xFFF59E0B),
                  ),
                  tooltip: 'Rate $star stars',
                );
              }),
            ),
          ],
        ),
      ),
    );
  }
}
