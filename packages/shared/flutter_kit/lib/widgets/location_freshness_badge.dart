import 'package:flutter/material.dart';
import '../models/journey_models.dart';
import '../services/location_freshness_service.dart';

/// Displays honest GPS freshness (LIVE, STALE, OFFLINE, UNAVAILABLE).
class LocationFreshnessBadge extends StatelessWidget {
  const LocationFreshnessBadge({
    super.key,
    required this.freshness,
    this.recordedAt,
    this.service = const LocationFreshnessService(),
  });

  final LocationFreshness freshness;
  final DateTime? recordedAt;
  final LocationFreshnessService service;

  Color _backgroundColor() {
    switch (freshness) {
      case LocationFreshness.live:
        return const Color(0xFFE6F4EA);
      case LocationFreshness.stale:
        return const Color(0xFFFEF3C7);
      case LocationFreshness.offline:
        return const Color(0xFFFEE2E2);
      case LocationFreshness.unavailable:
        return const Color(0xFFF1F5F9);
    }
  }

  Color _foregroundColor() {
    switch (freshness) {
      case LocationFreshness.live:
        return const Color(0xFF0F4C3A);
      case LocationFreshness.stale:
        return const Color(0xFF92400E);
      case LocationFreshness.offline:
        return const Color(0xFF991B1B);
      case LocationFreshness.unavailable:
        return const Color(0xFF475569);
    }
  }

  IconData _icon() {
    switch (freshness) {
      case LocationFreshness.live:
        return Icons.gps_fixed;
      case LocationFreshness.stale:
        return Icons.schedule;
      case LocationFreshness.offline:
        return Icons.wifi_off;
      case LocationFreshness.unavailable:
        return Icons.location_off;
    }
  }

  @override
  Widget build(BuildContext context) {
    final fg = _foregroundColor();
    final label = service.formatStatusLabel(freshness, recordedAt);

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: _backgroundColor(),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(_icon(), size: 15, color: fg),
          const SizedBox(width: 6),
          Text(
            label,
            style: TextStyle(
              color: fg,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
