import '../models/driver_models.dart';

enum RouteNotificationKind {
  routeStarted,
  geofenceReached,
  nextStopAlert,
  studentPickedUp,
  studentDroppedOff,
}

/// Structured notification record sent to parents during a driver route.
class RouteParentNotification {
  const RouteParentNotification({
    required this.id,
    required this.stopId,
    required this.stopName,
    required this.parentName,
    required this.childName,
    required this.message,
    required this.kind,
    required this.sentAt,
  });

  final String id;
  final String stopId;
  final String stopName;
  final String parentName;
  final String childName;
  final String message;
  final RouteNotificationKind kind;
  final DateTime sentAt;
}

/// Dedicated notification service for route start, 50m stop arrival,
/// "next stop is yours" alerts, and student pickup/drop confirmations.
class RouteNotificationService {
  final List<RouteParentNotification> _history = [];
  int _seq = 0;

  List<RouteParentNotification> get sentNotifications =>
      List.unmodifiable(_history);

  void clear() {
    _history.clear();
  }

  String _nextId() => 'notif-${++_seq}';

  /// Notifies every parent on [route] that the pickup or drop route has started
  /// along with the calculated ETA to their specific stop.
  List<RouteParentNotification> notifyRouteStarted({
    required DriverRoute route,
    required RideDirection direction,
  }) {
    final created = <RouteParentNotification>[];
    final modeLabel = direction == RideDirection.pickup ? 'Pickup' : 'Drop';
    final now = DateTime.now();

    for (final stop in route.stops) {
      for (final student in stop.students) {
        final note = RouteParentNotification(
          id: _nextId(),
          stopId: stop.id,
          stopName: stop.name,
          parentName: student.parentName,
          childName: student.childName,
          kind: RouteNotificationKind.routeStarted,
          sentAt: now,
          message:
              'Your $modeLabel route "${route.name}" has started! Driver reach time to ${stop.name}: ${stop.etaMinutes} min.',
        );
        _history.insert(0, note);
        created.add(note);
      }
    }
    return created;
  }

  /// Notifies parents assigned to [stop] when the driver enters the 50-meter radius.
  List<RouteParentNotification> notifyStopGeofenceReached({
    required DriverRouteStop stop,
    required RideDirection direction,
  }) {
    final created = <RouteParentNotification>[];
    final now = DateTime.now();
    final actionLabel =
        direction == RideDirection.pickup ? 'pickup' : 'drop-off';

    for (final student in stop.students) {
      final note = RouteParentNotification(
        id: _nextId(),
        stopId: stop.id,
        stopName: stop.name,
        parentName: student.parentName,
        childName: student.childName,
        kind: RouteNotificationKind.geofenceReached,
        sentAt: now,
        message:
            'Driver arrived within 50m of ${stop.name} for $actionLabel. Please be ready!',
      );
      _history.insert(0, note);
      created.add(note);
    }
    return created;
  }

  /// Notifies parents at [nextStop] that "Next stop is yours!" with updated ETA.
  List<RouteParentNotification> notifyNextStopParents({
    required DriverRouteStop nextStop,
    required RideDirection direction,
    required int etaMinutes,
  }) {
    final created = <RouteParentNotification>[];
    final now = DateTime.now();
    final modeLabel = direction == RideDirection.pickup ? 'pickup' : 'drop-off';

    for (final student in nextStop.students) {
      final note = RouteParentNotification(
        id: _nextId(),
        stopId: nextStop.id,
        stopName: nextStop.name,
        parentName: student.parentName,
        childName: student.childName,
        kind: RouteNotificationKind.nextStopAlert,
        sentAt: now,
        message:
            'Next stop is yours! Driver is heading to ${nextStop.name} for $modeLabel (ETA ~$etaMinutes min).',
      );
      _history.insert(0, note);
      created.add(note);
    }
    return created;
  }

  /// Sends pickup or drop-off confirmation message for a single student.
  RouteParentNotification notifyStudentUpdated({
    required RouteStudent student,
    required DriverRouteStop stop,
    required RideDirection direction,
    required String timeLabel,
  }) {
    final isPickup = direction == RideDirection.pickup;
    final note = RouteParentNotification(
      id: _nextId(),
      stopId: stop.id,
      stopName: stop.name,
      parentName: student.parentName,
      childName: student.childName,
      kind: isPickup
          ? RouteNotificationKind.studentPickedUp
          : RouteNotificationKind.studentDroppedOff,
      sentAt: DateTime.now(),
      message: isPickup
          ? '${student.childName} picked up at ${stop.name} ($timeLabel).'
          : '${student.childName} dropped off safely at ${stop.name} ($timeLabel).',
    );
    _history.insert(0, note);
    return note;
  }
}
