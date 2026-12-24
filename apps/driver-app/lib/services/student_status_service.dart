import '../models/driver_models.dart';
import 'route_location_service.dart';
import 'route_notification_service.dart';

/// Result returned after updating a student's pickup or drop status.
class StudentUpdateResult {
  const StudentUpdateResult({
    required this.updatedRoute,
    required this.updatedStudent,
    required this.updatedStop,
    required this.isNowCompleted,
    required this.notificationsSent,
    this.nextStopNotified,
  });

  final DriverRoute updatedRoute;
  final RouteStudent updatedStudent;
  final DriverRouteStop updatedStop;
  final bool isNowCompleted;
  final List<RouteParentNotification> notificationsSent;
  final DriverRouteStop? nextStopNotified;
}

/// Separate student pickup/drop update functions for smooth flow and clear code.
class StudentStatusService {
  const StudentStatusService._();

  /// Updates a single student's pickup (when [direction] is pickup) or drop
  /// (when [direction] is drop), notifies that student's parent, AND if a
  /// student is marked done at the stop, notifies the next stop's parents
  /// ("Next stop is yours!").
  static StudentUpdateResult updateStudentPickupOrDrop({
    required DriverRoute route,
    required String stopId,
    required String studentId,
    required RideDirection direction,
    required String timeLabel,
    required RouteNotificationService notificationService,
    String onboardType = 'ID_SCAN',
    double? recordedLatitude,
    double? recordedLongitude,
  }) {
    final notifications = <RouteParentNotification>[];
    DriverRouteStop? targetStop;
    RouteStudent? targetStudent;
    var isNowCompleted = false;

    final updatedStops = route.stops.map((stop) {
      if (stop.id != stopId) return stop;

      final updatedStudents = stop.students.map((student) {
        if (student.id != studentId) return student;

        final currentlyDone =
            direction == RideDirection.pickup ? student.pickedUp : student.droppedOff;
        isNowCompleted = !currentlyDone;

        final nextStudent = student.copyWith(
          pickedUp: direction == RideDirection.pickup
              ? isNowCompleted
              : student.pickedUp,
          droppedOff: direction == RideDirection.drop
              ? isNowCompleted
              : student.droppedOff,
          parentNotified: true,
          statusTimeLabel: isNowCompleted ? timeLabel : null,
          pickupTimeLabel: direction == RideDirection.pickup && isNowCompleted
              ? timeLabel
              : student.pickupTimeLabel,
          dropTimeLabel: direction == RideDirection.drop && isNowCompleted
              ? timeLabel
              : student.dropTimeLabel,
          pickupRecordedLat:
              direction == RideDirection.pickup && isNowCompleted
                  ? recordedLatitude
                  : student.pickupRecordedLat,
          pickupRecordedLng:
              direction == RideDirection.pickup && isNowCompleted
                  ? recordedLongitude
                  : student.pickupRecordedLng,
          dropRecordedLat: direction == RideDirection.drop && isNowCompleted
              ? recordedLatitude
              : student.dropRecordedLat,
          dropRecordedLng: direction == RideDirection.drop && isNowCompleted
              ? recordedLongitude
              : student.dropRecordedLng,
          onboardType: isNowCompleted ? onboardType : null,
        );
        targetStudent = nextStudent;
        return nextStudent;
      }).toList();

      final nextStopState = stop.copyWith(students: updatedStudents);
      targetStop = nextStopState;
      return nextStopState;
    }).toList();

    var updatedRoute = route.copyWith(stops: updatedStops);
    DriverRouteStop? nextStopNotified;

    if (targetStop != null && targetStudent != null && isNowCompleted) {
      // 1. Send pickup/drop confirmation to this student's parent.
      final studentNote = notificationService.notifyStudentUpdated(
        student: targetStudent!,
        stop: targetStop!,
        direction: direction,
        timeLabel: timeLabel,
      );
      notifications.add(studentNote);

      // 2. Immediately notify the NEXT stop's parents ("Next stop is yours!").
      final nextStop = RouteLocationService.findNextStop(
        stops: updatedStops,
        currentStopId: stopId,
      );
      if (nextStop != null && nextStop.students.isNotEmpty) {
        final nextNotes = notificationService.notifyNextStopParents(
          nextStop: nextStop,
          direction: direction,
          etaMinutes: nextStop.etaMinutes,
        );
        notifications.addAll(nextNotes);
        nextStopNotified = nextStop;
      }
    }

    return StudentUpdateResult(
      updatedRoute: updatedRoute,
      updatedStudent: targetStudent!,
      updatedStop: targetStop!,
      isNowCompleted: isNowCompleted,
      notificationsSent: notifications,
      nextStopNotified: nextStopNotified,
    );
  }
}
