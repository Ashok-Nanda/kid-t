import 'package:flutter/material.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/theme/parent_theme.dart';

class RideHistoryScreen extends StatelessWidget {
  const RideHistoryScreen({
    super.key,
    required this.history,
    required this.isDemoMode,
  });

  final List<ParentRideRecord> history;
  final bool isDemoMode;

  String _formatTime(DateTime? dt) {
    if (dt == null) return '—';
    final local = dt.toLocal();
    final hour = local.hour % 12 == 0 ? 12 : local.hour % 12;
    final min = local.minute.toString().padLeft(2, '0');
    final suffix = local.hour >= 12 ? 'PM' : 'AM';
    return '$hour:$min $suffix';
  }

  void _showRideDetail(BuildContext context, ParentRideRecord ride) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Completed Auto Ride Summary',
                  style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                ),
                StatusPill(
                  label: ride.isSimulated ? 'Completed (Simulated)' : 'Completed',
                  icon: Icons.check_circle_outline,
                ),
              ],
            ),
            const SizedBox(height: 14),
            _detailRow('Child', ride.childName),
            _detailRow('Scheduled', ride.scheduledTimeLabel),
            _detailRow('Pickup', ride.pickupAddress),
            _detailRow('Drop-off', ride.dropoffAddress),
            _detailRow(
              'Auto Driver',
              '${ride.driver.name} (${ride.driver.autoRegistration})',
            ),
            _detailRow('Pickup Verified', _formatTime(ride.pickupTimestamp)),
            _detailRow('Handover Verified', _formatTime(ride.dropoffTimestamp)),
            _detailRow('Fare', '₹${ride.fareInr}'),
            const SizedBox(height: 14),
            FilledButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Close'),
            ),
          ],
        ),
      ),
    );
  }

  Widget _detailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 12,
                color: ParentTheme.textMuted,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(
                fontSize: 13,
                color: ParentTheme.textPrimary,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Ride History'),
      ),
      body: Column(
        children: [
          if (isDemoMode) const SimulatedDemoBanner(),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                SectionHeader(
                  title: 'Past Auto Rides (${history.length})',
                ),
                const SizedBox(height: 12),
                if (history.isEmpty)
                  const EmptyStateCard(
                    icon: Icons.history,
                    title: 'No completed rides yet',
                    message:
                        'Once an auto ride is completed and handed over, its full summary and timestamps appear here.',
                  )
                else
                  ...history.map(
                    (ride) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Card(
                        child: InkWell(
                          borderRadius: BorderRadius.circular(16),
                          onTap: () => _showRideDetail(context, ride),
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Expanded(
                                      child: Text(
                                        '${ride.childName} · ${ride.scheduledTimeLabel}',
                                        style: const TextStyle(
                                          fontSize: 14,
                                          fontWeight: FontWeight.w700,
                                          color: ParentTheme.textPrimary,
                                        ),
                                      ),
                                    ),
                                    Text(
                                      '₹${ride.fareInr}',
                                      style: const TextStyle(
                                        fontSize: 14,
                                        fontWeight: FontWeight.w800,
                                        color: ParentTheme.primaryBlue,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.trip_origin,
                                      size: 14,
                                      color: ParentTheme.primaryGreen,
                                    ),
                                    const SizedBox(width: 6),
                                    Expanded(
                                      child: Text(
                                        ride.pickupLabel,
                                        style: const TextStyle(
                                          fontSize: 13,
                                          color: ParentTheme.textSecondary,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 4),
                                Row(
                                  children: [
                                    const Icon(
                                      Icons.location_on,
                                      size: 14,
                                      color: ParentTheme.primaryBlue,
                                    ),
                                    const SizedBox(width: 6),
                                    Expanded(
                                      child: Text(
                                        ride.dropoffLabel,
                                        style: const TextStyle(
                                          fontSize: 13,
                                          color: ParentTheme.textSecondary,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                                const Divider(height: 18),
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    Expanded(
                                      child: Text(
                                        '${ride.driver.name} · ${ride.driver.autoRegistration}',
                                        style: const TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600,
                                          color: ParentTheme.textMuted,
                                        ),
                                      ),
                                    ),
                                    Text(
                                      'Pickup ${_formatTime(ride.pickupTimestamp)} · Drop ${_formatTime(ride.dropoffTimestamp)}',
                                      style: const TextStyle(
                                        fontSize: 11,
                                        color: ParentTheme.textMuted,
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
