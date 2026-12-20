import 'package:flutter/material.dart';
import '../models/journey_models.dart';
import 'location_freshness_badge.dart';

class JourneyStatusCard extends StatelessWidget {
  const JourneyStatusCard({
    super.key,
    required this.journey,
    this.freshness,
    this.lastLocationAt,
    this.actions,
  });

  final JourneySummary journey;
  final LocationFreshness? freshness;
  final DateTime? lastLocationAt;
  final Widget? actions;

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: Color(0xFFE2E8F0)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    '${journey.routeCode} · ${journey.routeName}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 15,
                    ),
                  ),
                ),
                Chip(
                  label: Text(
                    journey.status,
                    style: const TextStyle(fontSize: 11),
                  ),
                  visualDensity: VisualDensity.compact,
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              'Vehicle: ${journey.vehicleRegistration}'
              '${journey.passengerCount > 0 ? ' · Passengers: ${journey.passengerCount}' : ''}',
              style: const TextStyle(color: Color(0xFF475569), fontSize: 13),
            ),
            if (freshness != null) ...[
              const SizedBox(height: 10),
              LocationFreshnessBadge(
                freshness: freshness!,
                recordedAt: lastLocationAt,
              ),
            ],
            if (actions != null) ...[
              const SizedBox(height: 12),
              actions!,
            ],
          ],
        ),
      ),
    );
  }
}
