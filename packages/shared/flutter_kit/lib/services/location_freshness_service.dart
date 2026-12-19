import '../models/journey_models.dart';

/// Reusable service that classifies GPS freshness honestly.
/// Never implies a stale or offline coordinate is live.
class LocationFreshnessService {
  const LocationFreshnessService({
    this.staleThreshold = const Duration(seconds: 60),
  });

  final Duration staleThreshold;

  LocationFreshness classify(
    DateTime? recordedAt, {
    bool isOffline = false,
    DateTime? now,
  }) {
    if (isOffline) return LocationFreshness.offline;
    if (recordedAt == null) return LocationFreshness.unavailable;
    final reference = now ?? DateTime.now().toUtc();
    final age = reference.difference(recordedAt.toUtc());
    return age > staleThreshold
        ? LocationFreshness.stale
        : LocationFreshness.live;
  }

  String formatStatusLabel(
    LocationFreshness freshness,
    DateTime? recordedAt, {
    DateTime? now,
  }) {
    switch (freshness) {
      case LocationFreshness.offline:
        return 'Offline — waiting for connection';
      case LocationFreshness.unavailable:
        return 'Location unavailable';
      case LocationFreshness.stale:
        return 'Stale GPS (${_formatAge(recordedAt, now)})';
      case LocationFreshness.live:
        return 'Live (${_formatAge(recordedAt, now)})';
    }
  }

  String _formatAge(DateTime? recordedAt, DateTime? now) {
    if (recordedAt == null) return 'unknown time';
    final seconds = (now ?? DateTime.now().toUtc())
        .difference(recordedAt.toUtc())
        .inSeconds;
    if (seconds < 5) return 'just now';
    if (seconds < 60) return '${seconds}s ago';
    final minutes = seconds ~/ 60;
    return '${minutes}m ago';
  }
}
