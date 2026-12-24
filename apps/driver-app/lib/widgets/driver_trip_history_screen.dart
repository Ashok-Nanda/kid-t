import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

import '../theme/driver_theme.dart';

/// Full Trip (Ride) History screen with calendar date filtering and
/// per-trip student pickup/drop table (Child, Pick Location, Drop Location,
/// Pickup Time, Drop Time, Verification Type).
class DriverTripHistoryScreen extends StatelessWidget {
  const DriverTripHistoryScreen({
    super.key,
    required this.trips,
    required this.selectedDate,
    required this.loading,
    required this.onSelectDate,
    required this.onRefresh,
  });

  final List<Map<String, dynamic>> trips;
  final DateTime? selectedDate;
  final bool loading;
  final ValueChanged<DateTime?> onSelectDate;
  final Future<void> Function() onRefresh;

  static const _months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  String _formatDateYmd(DateTime d) {
    final y = d.year.toString().padLeft(4, '0');
    final m = d.month.toString().padLeft(2, '0');
    final day = d.day.toString().padLeft(2, '0');
    return '$y-$m-$day';
  }

  String _formatReadableDate(DateTime d) {
    return '${d.day} ${_months[d.month - 1]} ${d.year}';
  }

  String _displayTripDate(Map<String, dynamic> trip) {
    final raw = (trip['tripDate'] ?? '').toString().trim();
    if (raw.isNotEmpty) {
      final parsed = DateTime.tryParse(raw);
      if (parsed != null) return _formatReadableDate(parsed);
    }
    final iso = (trip['startedAtIso'] ?? trip['startedAt'] ?? '').toString();
    final dt = DateTime.tryParse(iso)?.toLocal();
    if (dt != null) return _formatReadableDate(dt);
    return _formatReadableDate(DateTime.now());
  }

  bool _isSameCalendarDay(DateTime a, DateTime b) =>
      a.year == b.year && a.month == b.month && a.day == b.day;

  Future<void> _pickCalendarDate(BuildContext context) async {
    final now = DateTime.now();
    final initial = selectedDate ?? now;
    final picked = await showDatePicker(
      context: context,
      initialDate: initial.isAfter(now) ? now : initial,
      firstDate: DateTime(now.year - 2, 1, 1),
      lastDate: now.add(const Duration(days: 1)),
      helpText: 'Filter Trips by Date',
      builder: (ctx, child) {
        return Theme(
          data: Theme.of(ctx).copyWith(
            colorScheme: ColorScheme.light(
              primary: DriverTheme.headerStart,
              onPrimary: DriverTheme.vibrantMint,
              surface: DriverTheme.cardWhite,
              onSurface: DriverTheme.inkDark,
            ),
          ),
          child: child ?? const SizedBox.shrink(),
        );
      },
    );
    if (picked != null) {
      onSelectDate(picked);
    }
  }

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final yesterday = today.subtract(const Duration(days: 1));
    final selectedYmd =
        selectedDate != null ? _formatDateYmd(selectedDate!) : null;

    final visibleTrips = selectedYmd == null
        ? trips
        : trips.where((t) {
            final tripDate = (t['tripDate'] ?? '').toString().trim();
            if (tripDate.isNotEmpty) return tripDate == selectedYmd;
            return true;
          }).toList();

    return RefreshIndicator(
      color: DriverTheme.onPrimary,
      backgroundColor: DriverTheme.vibrantMint,
      onRefresh: onRefresh,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
        children: [
          // Calendar Filter Card
          Container(
            padding: const EdgeInsets.all(14),
            decoration: DriverTheme.cardDecoration(radius: 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: DriverTheme.headerStart,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(
                        Icons.calendar_month_rounded,
                        size: 18,
                        color: DriverTheme.vibrantMint,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Trip History Calendar',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                          Text(
                            selectedDate == null
                                ? 'Showing all completed trips (${visibleTrips.length})'
                                : 'Filtered: ${_formatReadableDate(selectedDate!)} (${visibleTrips.length} trip${visibleTrips.length == 1 ? '' : 's'})',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: DriverTheme.inkMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    FilledButton.icon(
                      key: const Key('btn_trip_calendar_picker'),
                      style: FilledButton.styleFrom(
                        backgroundColor: DriverTheme.vibrantMint,
                        foregroundColor: DriverTheme.onPrimary,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 8,
                        ),
                        shape: DriverTheme.pillShape,
                      ),
                      onPressed: () => _pickCalendarDate(context),
                      icon: const Icon(Icons.date_range_rounded, size: 16),
                      label: Text(
                        selectedDate == null ? 'Pick Date' : 'Change',
                        style: const TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      _dateFilterChip(
                        key: const Key('chip_filter_all'),
                        label: 'All Dates',
                        selected: selectedDate == null,
                        onTap: () => onSelectDate(null),
                      ),
                      const SizedBox(width: 8),
                      _dateFilterChip(
                        key: const Key('chip_filter_today'),
                        label: 'Today',
                        selected: selectedDate != null &&
                            _isSameCalendarDay(selectedDate!, today),
                        onTap: () => onSelectDate(today),
                      ),
                      const SizedBox(width: 8),
                      _dateFilterChip(
                        key: const Key('chip_filter_yesterday'),
                        label: 'Yesterday',
                        selected: selectedDate != null &&
                            _isSameCalendarDay(selectedDate!, yesterday),
                        onTap: () => onSelectDate(yesterday),
                      ),
                      if (selectedDate != null &&
                          !_isSameCalendarDay(selectedDate!, today) &&
                          !_isSameCalendarDay(selectedDate!, yesterday)) ...[
                        const SizedBox(width: 8),
                        _dateFilterChip(
                          label: _formatReadableDate(selectedDate!),
                          selected: true,
                          onTap: () => _pickCalendarDate(context),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),

          if (loading)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 28),
              child: Center(child: CircularProgressIndicator()),
            )
          else if (visibleTrips.isEmpty)
            Container(
              padding: const EdgeInsets.all(24),
              decoration: DriverTheme.cardDecoration(radius: 18),
              child: Column(
                children: [
                  CircleAvatar(
                    radius: 26,
                    backgroundColor: DriverTheme.softMint,
                    child: Icon(
                      Icons.history_rounded,
                      size: 28,
                      color: DriverTheme.onPrimary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    selectedDate == null
                        ? 'No trips completed yet'
                        : 'No trips recorded on ${_formatReadableDate(selectedDate!)}',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                      color: DriverTheme.inkDark,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    selectedDate == null
                        ? 'Start and finish a daily route from Home to view your full pickup & drop history table here.'
                        : 'Try choosing All Dates or another day from the calendar.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 12,
                      color: DriverTheme.inkMuted,
                    ),
                  ),
                  if (selectedDate != null) ...[
                    const SizedBox(height: 12),
                    OutlinedButton(
                      onPressed: () => onSelectDate(null),
                      child: const Text('Show All Dates'),
                    ),
                  ],
                ],
              ),
            )
          else
            ...visibleTrips.asMap().entries.map((entry) {
              final idx = entry.key;
              final trip = entry.value;
              final tripNo = trip['tripNumber'] ?? (visibleTrips.length - idx);
              return _buildTripCard(context, trip, tripNo);
            }),
        ],
      ),
    );
  }

  Widget _dateFilterChip({
    Key? key,
    required String label,
    required bool selected,
    required VoidCallback onTap,
  }) {
    return InkWell(
      key: key,
      onTap: onTap,
      borderRadius: BorderRadius.circular(999),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        decoration: BoxDecoration(
          color: selected ? DriverTheme.headerStart : DriverTheme.cardElevated,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(
            color: selected ? DriverTheme.headerStart : DriverTheme.cardBorder,
          ),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 11.5,
            fontWeight: FontWeight.w800,
            color: selected ? DriverTheme.vibrantMint : DriverTheme.inkDark,
          ),
        ),
      ),
    );
  }

  Widget _buildTripCard(
    BuildContext context,
    Map<String, dynamic> trip,
    dynamic tripNo,
  ) {
    final tripId = (trip['id'] ?? 'trip_$tripNo').toString();
    final routeName = (trip['routeName'] ?? 'Auto Route').toString();
    final direction = (trip['direction'] ?? 'Pickup').toString();
    final dateLabel = _displayTripDate(trip);
    final startTime = (trip['startTime'] ?? '--').toString();
    final endTime = (trip['endTime'] ?? '--').toString();
    final duration = (trip['duration'] ?? '').toString();
    final kidsCount = (trip['kids'] ?? '0/0').toString();
    final stopsCount = (trip['stops'] ?? '0/0').toString();

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: DriverTheme.cardDecoration(radius: 18),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        key: Key('trip_card_$tripId'),
        onTap: () {
          Navigator.of(context).push<void>(
            MaterialPageRoute<void>(
              builder: (_) => DriverTripDetailScreen(
                trip: trip,
                tripNumber: tripNo,
                dateLabel: dateLabel,
              ),
            ),
          );
        },
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Dark Header with Yellow Date & Trip Name/Number
            Container(
              padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [DriverTheme.headerStart, DriverTheme.headerEnd],
                ),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.vibrantMint,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      dateLabel,
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w900,
                        color: DriverTheme.onPrimary,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Trip #$tripNo · $routeName',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: DriverTheme.vibrantMint,
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.14),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      direction,
                      style: TextStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w800,
                        color: DriverTheme.vibrantMint,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Trip Summary Details + Tap to open Student Table
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 12, 12, 12),
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Icon(
                              Icons.schedule_rounded,
                              size: 14,
                              color: DriverTheme.inkMuted,
                            ),
                            const SizedBox(width: 5),
                            Text(
                              '$startTime → $endTime${duration.isNotEmpty ? ' · $duration' : ''}',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: DriverTheme.inkDark,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Wrap(
                          spacing: 8,
                          runSpacing: 6,
                          children: [
                            _summaryPill(
                              Icons.child_care_rounded,
                              '$kidsCount Kids',
                            ),
                            _summaryPill(
                              Icons.pin_drop_outlined,
                              '$stopsCount Stops',
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.softMint,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'Details',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: DriverTheme.onPrimary,
                          ),
                        ),
                        const SizedBox(width: 2),
                        Icon(
                          Icons.chevron_right_rounded,
                          size: 16,
                          color: DriverTheme.onPrimary,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _summaryPill(IconData icon, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: DriverTheme.cardElevated,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: DriverTheme.cardBorder),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: DriverTheme.inkDark),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: DriverTheme.inkDark,
            ),
          ),
        ],
      ),
    );
  }
}

/// Dedicated Trip Details screen opened when a driver taps a trip from Trip History.
/// Displays trip summary header + 3-column Student table (Child Detail, Pick-up, Drop).
/// Tapping Pick-up or Drop (Point & Time) opens the actual record-created GPS location.
class DriverTripDetailScreen extends StatelessWidget {
  const DriverTripDetailScreen({
    super.key,
    required this.trip,
    required this.tripNumber,
    required this.dateLabel,
  });

  /// Allows headless widget tests to render fallback coordinates without native PlatformViews.
  static bool disableInteractiveMapForTest = false;

  final Map<String, dynamic> trip;
  final dynamic tripNumber;
  final String dateLabel;

  String _formatTimeOnly(dynamic value) {
    if (value == null) return '--';
    final s = value.toString().trim();
    if (s.isEmpty || s == 'null') return '--';
    final parsed = DateTime.tryParse(s)?.toLocal();
    if (parsed != null) {
      final h = parsed.hour % 12 == 0 ? 12 : parsed.hour % 12;
      final m = parsed.minute.toString().padLeft(2, '0');
      final ap = parsed.hour >= 12 ? 'PM' : 'AM';
      return '$h:$m $ap';
    }
    return s;
  }

  void _showRecordedLocationDialog(
    BuildContext context, {
    required String childName,
    required String actionLabel,
    required String plannedPoint,
    required String recordedTime,
    required String onboardLabel,
    required double? recordedLat,
    required double? recordedLng,
  }) {
    final hasGps = recordedLat != null && recordedLng != null;
    final useInteractiveMap = !disableInteractiveMapForTest &&
        hasGps &&
        (kIsWeb ||
            defaultTargetPlatform == TargetPlatform.android ||
            defaultTargetPlatform == TargetPlatform.iOS);

    showDialog<void>(
      context: context,
      builder: (ctx) => Dialog(
        insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
        clipBehavior: Clip.antiAlias,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.fromLTRB(16, 14, 12, 14),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [DriverTheme.headerStart, DriverTheme.headerEnd],
                  ),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.my_location_rounded,
                      color: DriverTheme.vibrantMint,
                      size: 20,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Record Created Location ($actionLabel)',
                            style: TextStyle(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.vibrantMint,
                            ),
                          ),
                          Text(
                            '$childName · $recordedTime · $onboardLabel',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: Colors.white.withValues(alpha: 0.85),
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(ctx).pop(),
                      icon: Icon(
                        Icons.close_rounded,
                        color: DriverTheme.vibrantMint,
                      ),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (hasGps) ...[
                      ClipRRect(
                        borderRadius: BorderRadius.circular(14),
                        child: Container(
                          height: 200,
                          decoration: BoxDecoration(
                            border: Border.all(color: DriverTheme.cardBorder),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: useInteractiveMap
                              ? GoogleMap(
                                  initialCameraPosition: CameraPosition(
                                    target: LatLng(recordedLat, recordedLng),
                                    zoom: 16.5,
                                  ),
                                  markers: {
                                    Marker(
                                      markerId: const MarkerId('recorded_loc'),
                                      position: LatLng(recordedLat, recordedLng),
                                      infoWindow: InfoWindow(
                                        title:
                                            '$childName · Actual $actionLabel Record',
                                        snippet:
                                            '$recordedTime ($onboardLabel)',
                                      ),
                                    ),
                                  },
                                  circles: {
                                    Circle(
                                      circleId: const CircleId('recorded_acc'),
                                      center: LatLng(recordedLat, recordedLng),
                                      radius: 35,
                                      fillColor: DriverTheme.vibrantMint
                                          .withValues(alpha: 0.22),
                                      strokeColor: DriverTheme.headerStart,
                                      strokeWidth: 2,
                                    ),
                                  },
                                  myLocationButtonEnabled: false,
                                  zoomControlsEnabled: true,
                                  gestureRecognizers: <Factory<
                                      OneSequenceGestureRecognizer>>{
                                    Factory<OneSequenceGestureRecognizer>(
                                      () => EagerGestureRecognizer(),
                                    ),
                                  },
                                )
                              : Container(
                                  color: DriverTheme.cardElevated,
                                  padding: const EdgeInsets.all(16),
                                  child: Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Icon(
                                        Icons.location_on_rounded,
                                        size: 36,
                                        color: DriverTheme.headerStart,
                                      ),
                                      const SizedBox(height: 6),
                                      Text(
                                        'Actual Record Created GPS',
                                        style: TextStyle(
                                          fontWeight: FontWeight.w800,
                                          color: DriverTheme.inkDark,
                                        ),
                                      ),
                                      const SizedBox(height: 4),
                                      Text(
                                        '${recordedLat.toStringAsFixed(5)}, ${recordedLng.toStringAsFixed(5)}',
                                        style: TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w700,
                                          color: DriverTheme.inkDark,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: DriverTheme.softMint,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: DriverTheme.mintBorder),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Actual Record GPS: ${recordedLat.toStringAsFixed(5)}, ${recordedLng.toStringAsFixed(5)}',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w800,
                                color: DriverTheme.onPrimary,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              'Assigned $actionLabel Point: $plannedPoint · Recorded at $recordedTime',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: DriverTheme.onPrimary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ] else
                      Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: DriverTheme.cardElevated,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: DriverTheme.cardBorder),
                        ),
                        child: Column(
                          children: [
                            Icon(
                              Icons.location_off_outlined,
                              size: 30,
                              color: DriverTheme.inkMuted,
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'No record created GPS captured for $actionLabel yet',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w800,
                                color: DriverTheme.inkDark,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Assigned $actionLabel Point: $plannedPoint',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 11.5,
                                color: DriverTheme.inkMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                    const SizedBox(height: 14),
                    FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: DriverTheme.vibrantMint,
                        foregroundColor: DriverTheme.onPrimary,
                        shape: DriverTheme.pillShape,
                      ),
                      onPressed: () => Navigator.of(ctx).pop(),
                      child: const Text(
                        'Close',
                        style: TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final routeName = (trip['routeName'] ?? 'Auto Route').toString();
    final direction = (trip['direction'] ?? 'Pickup').toString();
    final startTime = (trip['startTime'] ?? '--').toString();
    final endTime = (trip['endTime'] ?? '--').toString();
    final duration = (trip['duration'] ?? '').toString();
    final kidsCount = (trip['kids'] ?? '0/0').toString();
    final stopsCount = (trip['stops'] ?? '0/0').toString();
    final rawStudents = trip['studentSummaries'];
    final students = rawStudents is List
        ? rawStudents.cast<Map<String, dynamic>>()
        : const <Map<String, dynamic>>[];

    return Scaffold(
      backgroundColor: DriverTheme.canvas,
      appBar: AppBar(
        backgroundColor: DriverTheme.headerStart,
        foregroundColor: DriverTheme.vibrantMint,
        elevation: 0,
        title: Text(
          'Trip #$tripNumber · $routeName',
          style: TextStyle(
            color: DriverTheme.vibrantMint,
            fontSize: 16.5,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
        children: [
          // Trip Summary Card
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [DriverTheme.headerStart, DriverTheme.headerEnd],
              ),
              borderRadius: BorderRadius.circular(18),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 9,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: DriverTheme.vibrantMint,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        dateLabel,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w900,
                          color: DriverTheme.onPrimary,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 9,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.14),
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        direction,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w800,
                          color: DriverTheme.vibrantMint,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  '$startTime → $endTime${duration.isNotEmpty ? ' · $duration' : ''}',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: DriverTheme.vibrantMint,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '$kidsCount kids · $stopsCount stops',
                  style: TextStyle(
                    fontSize: 12,
                    color: Colors.white.withValues(alpha: 0.85),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // 3-Column Student Pickup & Drop Table
          Text(
            'Student Pickup & Drop Details',
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: DriverTheme.inkDark,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            'Tap any Pick-up or Drop point & time to view the actual record created location.',
            style: TextStyle(
              fontSize: 11.5,
              color: DriverTheme.inkMuted,
            ),
          ),
          const SizedBox(height: 10),
          Container(
            decoration: DriverTheme.cardDecoration(radius: 16),
            clipBehavior: Clip.antiAlias,
            child: students.isEmpty
                ? Padding(
                    padding: const EdgeInsets.all(18),
                    child: Text(
                      'No student boarding records captured on this trip.',
                      style: TextStyle(
                        fontSize: 12.5,
                        color: DriverTheme.inkMuted,
                      ),
                    ),
                  )
                : Table(
                    defaultVerticalAlignment: TableCellVerticalAlignment.middle,
                    columnWidths: const {
                      0: FlexColumnWidth(1.15),
                      1: FlexColumnWidth(1.15),
                      2: FlexColumnWidth(1.15),
                    },
                    border: TableBorder(
                      horizontalInside: BorderSide(
                        color: DriverTheme.cardBorder,
                        width: 0.8,
                      ),
                      verticalInside: BorderSide(
                        color: DriverTheme.cardBorder,
                        width: 0.6,
                      ),
                    ),
                    children: [
                      TableRow(
                        decoration: BoxDecoration(
                          color: DriverTheme.softMint,
                        ),
                        children: [
                          _tableHeaderCell('Child Detail'),
                          _tableHeaderCell('Pick-up'),
                          _tableHeaderCell('Drop'),
                        ],
                      ),
                      ...students.asMap().entries.map((rowEntry) {
                        final rIdx = rowEntry.key;
                        final st = rowEntry.value;
                        final childName =
                            (st['childName'] ?? 'Child').toString();
                        final childCode = (st['childCode'] ?? '').toString();
                        final pickLoc = (st['pickupLocation'] ??
                                st['stopName'] ??
                                'Start Stop')
                            .toString();
                        final dropLoc = (st['dropLocation'] ??
                                st['stopName'] ??
                                'Drop Gate')
                            .toString();
                        final evType = (st['eventType'] ?? 'PICKUP')
                            .toString()
                            .toUpperCase();
                        final done = st['status'] == 'COMPLETED';
                        final rawPickTime = st['pickupTime'] ??
                            (evType == 'PICKUP' && done
                                ? st['timeLabel']
                                : null);
                        final rawDropTime = st['dropTime'] ??
                            (evType == 'DROP' && done
                                ? st['timeLabel']
                                : null);
                        final pickTimeStr = _formatTimeOnly(rawPickTime);
                        final dropTimeStr = _formatTimeOnly(rawDropTime);
                        final pickLat =
                            (st['pickupRecordedLat'] as num?)?.toDouble();
                        final pickLng =
                            (st['pickupRecordedLng'] as num?)?.toDouble();
                        final dropLat =
                            (st['dropRecordedLat'] as num?)?.toDouble();
                        final dropLng =
                            (st['dropRecordedLng'] as num?)?.toDouble();
                        final onboard = st['onboardType'] == 'ID_SCAN'
                            ? 'ID Scan'
                            : (st['onboardType'] == 'LIST_CHECK'
                                ? 'Confirm'
                                : 'Pending');

                        return TableRow(
                          decoration: BoxDecoration(
                            color: rIdx.isEven
                                ? DriverTheme.cardWhite
                                : DriverTheme.cardElevated,
                          ),
                          children: [
                            Padding(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 10,
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    childName,
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w800,
                                      color: DriverTheme.inkDark,
                                    ),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    childCode.isNotEmpty
                                        ? '$childCode · $onboard'
                                        : onboard,
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w600,
                                      color: DriverTheme.inkMuted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            _pointAndTimeCell(
                              key: Key('cell_pickup_$rIdx'),
                              point: pickLoc,
                              time: pickTimeStr,
                              hasGps: pickLat != null && pickLng != null,
                              onTap: () => _showRecordedLocationDialog(
                                context,
                                childName: childName,
                                actionLabel: 'Pick-up',
                                plannedPoint: pickLoc,
                                recordedTime: pickTimeStr,
                                onboardLabel: onboard,
                                recordedLat: pickLat,
                                recordedLng: pickLng,
                              ),
                            ),
                            _pointAndTimeCell(
                              key: Key('cell_drop_$rIdx'),
                              point: dropLoc,
                              time: dropTimeStr,
                              hasGps: dropLat != null && dropLng != null,
                              onTap: () => _showRecordedLocationDialog(
                                context,
                                childName: childName,
                                actionLabel: 'Drop',
                                plannedPoint: dropLoc,
                                recordedTime: dropTimeStr,
                                onboardLabel: onboard,
                                recordedLat: dropLat,
                                recordedLng: dropLng,
                              ),
                            ),
                          ],
                        );
                      }),
                    ],
                  ),
          ),
        ],
      ),
    );
  }

  Widget _tableHeaderCell(String title) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
      child: Text(
        title,
        style: TextStyle(
          fontSize: 11.5,
          fontWeight: FontWeight.w900,
          color: DriverTheme.onPrimary,
        ),
      ),
    );
  }

  Widget _pointAndTimeCell({
    Key? key,
    required String point,
    required String time,
    required bool hasGps,
    required VoidCallback onTap,
  }) {
    final hasTime = time != '--';
    return InkWell(
      key: key,
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 9),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              point,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: DriverTheme.inkDark,
              ),
            ),
            const SizedBox(height: 5),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
              decoration: BoxDecoration(
                color: hasTime
                    ? DriverTheme.headerStart
                    : DriverTheme.cardElevated,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(
                  color: hasTime
                      ? DriverTheme.headerStart
                      : DriverTheme.cardBorder,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    hasGps ? Icons.my_location_rounded : Icons.schedule_rounded,
                    size: 11,
                    color:
                        hasTime ? DriverTheme.vibrantMint : DriverTheme.inkMuted,
                  ),
                  const SizedBox(width: 3),
                  Flexible(
                    child: Text(
                      time,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        color: hasTime
                            ? DriverTheme.vibrantMint
                            : DriverTheme.inkMuted,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
