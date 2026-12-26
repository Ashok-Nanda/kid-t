import '../models/driver_models.dart';

String formatYmd(DateTime d) {
  final y = d.year.toString().padLeft(4, '0');
  final m = d.month.toString().padLeft(2, '0');
  final day = d.day.toString().padLeft(2, '0');
  return '$y-$m-$day';
}

Map<String, dynamic> tripRowFromApiJson(Map<String, dynamic> raw) {
  String fmtIso(dynamic iso) {
    final dt = DateTime.tryParse((iso ?? '').toString())?.toLocal();
    if (dt == null) return '--';
    final h = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
    final m = dt.minute.toString().padLeft(2, '0');
    final ap = dt.hour >= 12 ? 'PM' : 'AM';
    return '$h:$m $ap';
  }

  final secs = (raw['durationSeconds'] as num?)?.toInt() ?? 0;
  final mins = secs ~/ 60;
  final rem = secs % 60;
  final durationLabel = '${mins}m ${rem.toString().padLeft(2, '0')}s';
  final totalKids = (raw['totalKids'] as num?)?.toInt() ?? 0;
  final handledKids = (raw['handledKids'] as num?)?.toInt() ?? 0;
  final totalStops = (raw['totalStops'] as num?)?.toInt() ?? 0;
  final completedStops = (raw['completedStops'] as num?)?.toInt() ?? 0;
  final students = (raw['studentSummaries'] as List<dynamic>? ?? const [])
      .whereType<Map>()
      .map((e) => Map<String, dynamic>.from(e))
      .toList();

  final dtStart =
      DateTime.tryParse((raw['startedAt'] ?? '').toString())?.toLocal();
  return {
    'id': (raw['id'] ?? '').toString(),
    'tripNumber': raw['tripNumber'],
    'tripDate': (raw['tripDate'] ??
            (dtStart != null ? formatYmd(dtStart) : formatYmd(DateTime.now())))
        .toString(),
    'startedAtIso': (raw['startedAt'] ?? '').toString(),
    'routeName': (raw['routeName'] ?? 'Route').toString(),
    'direction': (raw['direction'] ?? 'Pickup').toString(),
    'startTime': fmtIso(raw['startedAt']),
    'endTime': fmtIso(raw['completedAt']),
    'duration': durationLabel,
    'kids': '$handledKids/$totalKids',
    'handledKids': handledKids,
    'totalKids': totalKids,
    'stops': '$completedStops/$totalStops',
    'idScanCount': (raw['idScanCount'] as num?)?.toInt() ?? 0,
    'manualConfirmCount': (raw['manualConfirmCount'] as num?)?.toInt() ?? 0,
    'studentSummaries': students,
  };
}

DriverRoute driverRouteFromApiJson(
  Map<String, dynamic> json, [
  List<Map<String, dynamic>> rosterLinks = const [],
]) {
  final routeId = (json['id'] ?? '').toString();
  final acceptedLinks =
      rosterLinks.where((l) => l['status'] == 'ACCEPTED').toList();
  final rawStops = (json['stops'] as List<dynamic>? ?? const [])
      .cast<Map<String, dynamic>>();
  final stops = rawStops.asMap().entries.map((entry) {
    final s = entry.value;
    final stopId = (s['id'] ?? 'stop-${entry.key + 1}').toString();
    final isLast = entry.key == rawStops.length - 1;
    final stopStudents = acceptedLinks.where((l) {
      final assignedRouteId = l['routeId']?.toString();
      final assignedStop = l['pickupStopId']?.toString();
      if (assignedRouteId == routeId && assignedStop != null) {
        return assignedStop == stopId;
      }
      // If child was accepted and not yet assigned a specific stop, attach to Stop 1
      return entry.key == 0 && assignedRouteId == null;
    }).map((l) {
      final firstStopName = rawStops.isNotEmpty
          ? (rawStops.first['name'] ?? 'Start Stop').toString()
          : 'Start Stop';
      final lastStopName = rawStops.isNotEmpty
          ? (rawStops.last['name'] ?? 'Destination').toString()
          : 'Destination';
      return RouteStudent(
        id: (l['childId'] ?? '').toString(),
        childName: (l['childName'] ?? 'Child').toString(),
        childCode: (l['childCode'] ?? 'KID').toString(),
        parentName: (l['parentName'] ?? 'Parent').toString(),
        stopId: stopId,
        pickupStopName: (l['pickupStopName'] ?? firstStopName).toString(),
        dropStopName: (l['dropStopName'] ?? lastStopName).toString(),
      );
    }).toList();
    return DriverRouteStop(
      id: stopId,
      stopOrder: ((s['sequence'] ?? entry.key + 1) as num).toInt(),
      name: (s['name'] ?? 'Stop ${entry.key + 1}').toString(),
      scheduledTime: '${(s['sequence'] ?? entry.key + 1)}',
      etaMinutes: 2 * (entry.key + 1),
      latitude: ((s['latitude'] ?? 12.9716) as num).toDouble(),
      longitude: ((s['longitude'] ?? 77.5946) as num).toDouble(),
      isDropStop: isLast,
      students: stopStudents,
    );
  }).toList();
  return DriverRoute(
    id: routeId,
    name: (json['name'] ?? 'Saved Route').toString(),
    timeWindow: 'Daily Route',
    stops: stops,
  );
}
