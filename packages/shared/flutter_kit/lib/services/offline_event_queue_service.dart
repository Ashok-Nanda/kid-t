class QueuedPickupDropEvent {
  const QueuedPickupDropEvent({
    required this.journeyId,
    required this.childId,
    required this.eventType,
    required this.idempotencyKey,
    required this.recordedAt,
    this.stopId,
    this.notes,
  });

  final String journeyId;
  final String childId;
  final String eventType;
  final String idempotencyKey;
  final DateTime recordedAt;
  final String? stopId;
  final String? notes;

  Map<String, dynamic> toJson() => {
        'childId': childId,
        if (stopId != null) 'stopId': stopId,
        'eventType': eventType,
        'idempotencyKey': idempotencyKey,
        'recordedAt': recordedAt.toUtc().toIso8601String(),
        if (notes != null) 'notes': notes,
      };
}

typedef EventDispatcher = Future<void> Function(QueuedPickupDropEvent event);

/// Reusable offline-safe event queue with idempotency keys.
/// Ensures driver pickup/drop events retry cleanly on reconnect without duplication.
class OfflineEventQueueService {
  final List<QueuedPickupDropEvent> _pending = [];
  int _sequence = 0;

  List<QueuedPickupDropEvent> get pendingEvents => List.unmodifiable(_pending);
  int get pendingCount => _pending.length;

  QueuedPickupDropEvent enqueue({
    required String journeyId,
    required String childId,
    required String eventType,
    String? stopId,
    String? notes,
    DateTime? recordedAt,
  }) {
    final timestamp = (recordedAt ?? DateTime.now()).toUtc();
    _sequence += 1;
    final key =
        'kidt-$journeyId-$childId-${eventType.toLowerCase()}-${timestamp.millisecondsSinceEpoch}-$_sequence';

    final item = QueuedPickupDropEvent(
      journeyId: journeyId,
      childId: childId,
      eventType: eventType,
      idempotencyKey: key,
      recordedAt: timestamp,
      stopId: stopId,
      notes: notes,
    );
    _pending.add(item);
    return item;
  }

  /// Attempts to flush all queued events in order.
  /// Stops on first failure so ordering and remaining retries are preserved.
  Future<int> flush(EventDispatcher dispatch) async {
    var delivered = 0;
    while (_pending.isNotEmpty) {
      final current = _pending.first;
      await dispatch(current);
      _pending.removeAt(0);
      delivered += 1;
    }
    return delivered;
  }
}
