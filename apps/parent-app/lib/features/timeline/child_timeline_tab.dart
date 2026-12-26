import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../../core/config/maps_availability.dart';
import '../../core/models/parent_demo_models.dart';
import '../../core/theme/parent_theme.dart';

/// Chronological timeline of child pickup/drop events fetched from DB:
/// - Calendar date filter to inspect any day's trip timeline & map
/// - Tap any record to inspect its exact update location on the map
class ChildTimelineTab extends StatefulWidget {
  const ChildTimelineTab({
    super.key,
    required this.children,
    required this.selectedChildId,
    required this.onSelectChild,
    required this.events,
    required this.loading,
    required this.onRefresh,
  });

  final List<ParentChildProfile> children;
  final String? selectedChildId;
  final ValueChanged<String> onSelectChild;
  final List<Map<String, dynamic>> events;
  final bool loading;
  final Future<void> Function() onRefresh;

  @override
  State<ChildTimelineTab> createState() => _ChildTimelineTabState();
}

class _ChildTimelineTabState extends State<ChildTimelineTab> {
  DateTime? _selectedDate;
  String? _selectedEventId;

  bool _isSameDay(DateTime a, DateTime b) =>
      a.year == b.year && a.month == b.month && a.day == b.day;

  String _formatDateLabel(DateTime dt) {
    final local = dt.toLocal();
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final date = DateTime(local.year, local.month, local.day);
    final diff = today.difference(date).inDays;
    if (diff == 0) return 'Today';
    if (diff == 1) return 'Yesterday';
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${months[local.month - 1]} ${local.day}';
  }

  String _formatTimeLabel(DateTime dt) {
    final local = dt.toLocal();
    final h = local.hour % 12 == 0 ? 12 : local.hour % 12;
    final m = local.minute.toString().padLeft(2, '0');
    final ap = local.hour >= 12 ? 'PM' : 'AM';
    return '$h:$m $ap';
  }

  LatLng _eventLatLng(Map<String, dynamic> ev, int index) {
    final lat = (ev['latitude'] as num?)?.toDouble();
    final lng = (ev['longitude'] as num?)?.toDouble();
    if (lat != null && lng != null) {
      return LatLng(lat, lng);
    }
    final isPickup =
        (ev['eventType'] ?? '').toString().toUpperCase() == 'PICKUP';
    final baseLat = isPickup ? 12.9718 : 12.9854;
    final baseLng = isPickup ? 77.5948 : 77.6078;
    return LatLng(baseLat + index * 0.0005, baseLng + index * 0.0005);
  }

  Future<void> _pickCalendarDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _selectedDate ?? now,
      firstDate: now.subtract(const Duration(days: 60)),
      lastDate: now,
    );
    if (picked != null && mounted) {
      setState(() {
        _selectedDate = DateTime(picked.year, picked.month, picked.day);
        _selectedEventId = null;
      });
    }
  }

  void _showRecordLocationSheet(
    BuildContext context,
    Map<String, dynamic> ev,
    LatLng pos,
    String timeText,
  ) {
    final locationLabel = (ev['locationLabel'] ?? 'Authorized Stop').toString();
    final routeName = (ev['routeName'] ?? 'Daily Auto Route').toString();
    final actionDetail = (ev['actionDetail'] ?? 'Ride Event').toString();
    final driverName = (ev['driverName'] ?? 'Auto Driver').toString();
    final canRenderGoogleMap = !kIsWeb || isGoogleMapsWebSdkReady;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: ParentTheme.cardBorder,
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Text(
              '$actionDetail · $timeText',
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: ParentTheme.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              '$locationLabel · $routeName · $driverName',
              style: const TextStyle(
                fontSize: 12.5,
                color: ParentTheme.textSecondary,
              ),
            ),
            const SizedBox(height: 12),
            ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: SizedBox(
                height: 220,
                child: canRenderGoogleMap
                    ? GoogleMap(
                        key: ValueKey('timeline_record_map_${ev['id'] ?? timeText}'),
                        initialCameraPosition: CameraPosition(
                          target: pos,
                          zoom: 16,
                        ),
                        myLocationButtonEnabled: false,
                        zoomControlsEnabled: true,
                        markers: {
                          Marker(
                            markerId: MarkerId(
                              'tl_rec_${ev['id'] ?? timeText}',
                            ),
                            position: pos,
                            infoWindow: InfoWindow(
                              title: actionDetail,
                              snippet: locationLabel,
                            ),
                          ),
                        },
                      )
                    : Container(
                        color: ParentTheme.softLavender,
                        padding: const EdgeInsets.all(16),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Icon(
                              Icons.location_on_rounded,
                              size: 36,
                              color: ParentTheme.deepPlum,
                            ),
                            const SizedBox(height: 8),
                            Text(
                              locationLabel,
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 14,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'GPS: ${pos.latitude.toStringAsFixed(4)}, ${pos.longitude.toStringAsFixed(4)}',
                              style: const TextStyle(
                                fontSize: 12,
                                color: ParentTheme.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filteredEvents = _selectedDate == null
        ? widget.events
        : widget.events.where((ev) {
            final dt = DateTime.tryParse((ev['recordedAt'] ?? '').toString());
            if (dt == null) return false;
            return _isSameDay(dt.toLocal(), _selectedDate!);
          }).toList();

    return Column(
      children: [
        // Editorial Light Header matching Home screen gutter & typography
        EditorialHeader(
          title: KidTLanguageScope.tr(context, 'last_7_days_timeline'),
          subtitle: _selectedDate == null
              ? KidTLanguageScope.tr(context, 'timeline_subtitle')
              : 'Showing trip on ${_formatDateLabel(_selectedDate!)}',
          trailing: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              IconButton(
                key: const Key('btn_timeline_calendar'),
                onPressed: _pickCalendarDate,
                icon: const Icon(
                  Icons.calendar_month_outlined,
                  color: ParentTheme.ink,
                ),
                tooltip: 'Select Date',
              ),
              IconButton(
                onPressed: widget.onRefresh,
                icon: const Icon(
                  Icons.refresh_rounded,
                  color: ParentTheme.ink,
                ),
                tooltip: KidTLanguageScope.tr(context, 'refresh'),
              ),
            ],
          ),
        ),

        // Child selector + Calendar date filter chips
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (widget.children.isNotEmpty) ...[
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: widget.children
                      .map(
                        (c) => ChoiceChip(
                          label: Text(c.fullName),
                          selected: widget.selectedChildId == c.id,
                          onSelected: (_) => widget.onSelectChild(c.id),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 8),
              ],
              Row(
                children: [
                  ActionChip(
                    avatar: const Icon(Icons.calendar_today_rounded, size: 15),
                    label: Text(
                      _selectedDate == null
                          ? 'All 7 Days'
                          : _formatDateLabel(_selectedDate!),
                    ),
                    onPressed: _pickCalendarDate,
                  ),
                  if (_selectedDate != null) ...[
                    const SizedBox(width: 8),
                    TextButton(
                      onPressed: () => setState(() {
                        _selectedDate = null;
                        _selectedEventId = null;
                      }),
                      child: const Text('Show All'),
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),

        Expanded(
          child: RefreshIndicator(
            onRefresh: widget.onRefresh,
            child: widget.loading
                ? const Center(child: CircularProgressIndicator())
                : filteredEvents.isEmpty
                    ? ListView(
                        padding: const EdgeInsets.all(20),
                        children: [
                          EmptyStateCard(
                            icon: Icons.timeline_rounded,
                            title: KidTLanguageScope.tr(
                              context,
                              'last_7_days_timeline',
                            ),
                            message: _selectedDate == null
                                ? KidTLanguageScope.tr(
                                    context,
                                    'no_timeline_events',
                                  )
                                : 'No trip events recorded on ${_formatDateLabel(_selectedDate!)}.',
                          ),
                        ],
                      )
                    : ListView(
                        padding: const EdgeInsets.fromLTRB(16, 10, 16, 28),
                        children: [
                          if (_selectedDate != null) ...[
                            _buildDateTripMapCard(filteredEvents),
                            const SizedBox(height: 14),
                          ],
                          ...filteredEvents.asMap().entries.map((entry) {
                            final idx = entry.key;
                            final ev = entry.value;
                            final isLast = idx == filteredEvents.length - 1;
                            final recordedAt = DateTime.tryParse(
                                  (ev['recordedAt'] ?? '').toString(),
                                ) ??
                                DateTime.now();
                            final isPickup = (ev['eventType'] ?? '')
                                    .toString()
                                    .toUpperCase() ==
                                'PICKUP';
                            final isIdScan =
                                (ev['onboardType'] ?? 'ID_SCAN').toString() !=
                                    'LIST_CHECK';
                            final dateText = _formatDateLabel(recordedAt);
                            final timeText = _formatTimeLabel(recordedAt);
                            final pos = _eventLatLng(ev, idx);
                            final evId = (ev['id'] ?? '$idx').toString();
                            final isSelected = _selectedEventId == evId;

                            return IntrinsicHeight(
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  SizedBox(
                                    width: 24,
                                    child: Column(
                                      children: [
                                        const SizedBox(height: 6),
                                        Container(
                                          width: 14,
                                          height: 14,
                                          decoration: BoxDecoration(
                                            shape: BoxShape.circle,
                                            color: isPickup
                                                ? ParentTheme.vibrantMint
                                                : ParentTheme.deepPlum,
                                          ),
                                          child: Icon(
                                            isPickup
                                                ? Icons.arrow_upward_rounded
                                                : Icons.arrow_downward_rounded,
                                            size: 9,
                                            color: Colors.white,
                                          ),
                                        ),
                                        if (!isLast)
                                          Expanded(
                                            child: Container(
                                              width: 2,
                                              color: const Color(0xFFE2E8F0),
                                            ),
                                          ),
                                      ],
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Padding(
                                      padding: EdgeInsets.only(
                                        bottom: isLast ? 4 : 14,
                                      ),
                                      child: ParentSurfaceCard(
                                        padding: const EdgeInsets.all(14),
                                        borderColor: isSelected
                                            ? ParentTheme.primaryBlue
                                            : ParentTheme.cardBorder,
                                        borderWidth: isSelected ? 1.8 : 1,
                                        onTap: () {
                                          setState(() => _selectedEventId = evId);
                                          _showRecordLocationSheet(
                                            context,
                                            ev,
                                            pos,
                                            '$dateText · $timeText',
                                          );
                                        },
                                        child: Column(
                                          crossAxisAlignment:
                                              CrossAxisAlignment.start,
                                          children: [
                                            Row(
                                              mainAxisAlignment:
                                                  MainAxisAlignment
                                                      .spaceBetween,
                                              children: [
                                                Text(
                                                  '$dateText · $timeText',
                                                  style: const TextStyle(
                                                    fontSize: 12,
                                                    fontWeight: FontWeight.w800,
                                                    color: ParentTheme.deepPlum,
                                                  ),
                                                ),
                                                Container(
                                                  padding: const EdgeInsets
                                                      .symmetric(
                                                    horizontal: 9,
                                                    vertical: 4,
                                                  ),
                                                  decoration: BoxDecoration(
                                                    color: isIdScan
                                                        ? ParentTheme
                                                            .mintCircleBg
                                                        : ParentTheme
                                                            .softLavender,
                                                    borderRadius:
                                                        BorderRadius.circular(
                                                            999),
                                                  ),
                                                  child: Row(
                                                    mainAxisSize:
                                                        MainAxisSize.min,
                                                    children: [
                                                      Icon(
                                                        isIdScan
                                                            ? Icons
                                                                .qr_code_scanner_rounded
                                                            : Icons
                                                                .fact_check_outlined,
                                                        size: 12,
                                                        color: isIdScan
                                                            ? ParentTheme
                                                                .pillGreenText
                                                            : ParentTheme
                                                                .deepPlum,
                                                      ),
                                                      const SizedBox(width: 4),
                                                      Text(
                                                        KidTLanguageScope.tr(
                                                          context,
                                                          isIdScan
                                                              ? 'id_card_scan'
                                                              : 'list_check',
                                                        ),
                                                        style: TextStyle(
                                                          fontSize: 10.5,
                                                          fontWeight:
                                                              FontWeight.w800,
                                                          color: isIdScan
                                                              ? ParentTheme
                                                                  .pillGreenText
                                                              : ParentTheme
                                                                  .deepPlum,
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                              ],
                                            ),
                                            const SizedBox(height: 6),
                                            Text(
                                              (ev['actionDetail'] ??
                                                      'Ride Event')
                                                  .toString(),
                                              style: const TextStyle(
                                                fontSize: 14.5,
                                                fontWeight: FontWeight.w800,
                                                color: ParentTheme.textPrimary,
                                              ),
                                            ),
                                            const SizedBox(height: 4),
                                            Row(
                                              children: [
                                                const Icon(
                                                  Icons.location_on_outlined,
                                                  size: 14,
                                                  color: ParentTheme.textMuted,
                                                ),
                                                const SizedBox(width: 4),
                                                Expanded(
                                                  child: Text(
                                                    '${ev['locationLabel'] ?? 'Stop'} · ${ev['routeName'] ?? ''}',
                                                    style: const TextStyle(
                                                      fontSize: 12,
                                                      color: ParentTheme
                                                          .textSecondary,
                                                    ),
                                                  ),
                                                ),
                                                const Icon(
                                                  Icons.map_outlined,
                                                  size: 15,
                                                  color:
                                                      ParentTheme.primaryBlue,
                                                ),
                                              ],
                                            ),
                                            const SizedBox(height: 3),
                                            Text(
                                              '${ev['driverName'] ?? 'Auto Driver'} · ID ${ev['studentIdCardCode'] ?? ''}',
                                              style: const TextStyle(
                                                fontSize: 11,
                                                color: ParentTheme.textMuted,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            );
                          }),
                        ],
                      ),
          ),
        ),
      ],
    );
  }

  Widget _buildDateTripMapCard(List<Map<String, dynamic>> dayEvents) {
    final points = <LatLng>[];
    final markers = <Marker>{};
    for (var i = 0; i < dayEvents.length; i++) {
      final ev = dayEvents[i];
      final pos = _eventLatLng(ev, i);
      points.add(pos);
      markers.add(
        Marker(
          markerId: MarkerId('day_ev_$i'),
          position: pos,
          infoWindow: InfoWindow(
            title: (ev['actionDetail'] ?? 'Ride Event').toString(),
            snippet: (ev['locationLabel'] ?? 'Stop').toString(),
          ),
        ),
      );
    }
    final canRenderGoogleMap = !kIsWeb || isGoogleMapsWebSdkReady;
    return ParentSurfaceCard(
      padding: EdgeInsets.zero,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(17),
        child: SizedBox(
          height: 220,
          child: canRenderGoogleMap
              ? GoogleMap(
                  key: const Key('timeline_day_trip_map'),
                  initialCameraPosition: CameraPosition(
                    target: points.first,
                    zoom: 14.0,
                  ),
                  myLocationButtonEnabled: false,
                  zoomControlsEnabled: true,
                  markers: markers,
                  polylines: {
                    if (points.length >= 2)
                      Polyline(
                        polylineId: const PolylineId('day_trip_polyline'),
                        points: points,
                        color: ParentTheme.primaryGreen,
                        width: 4,
                      ),
                  },
                )
              : Container(
                  color: ParentTheme.softLavender,
                  padding: const EdgeInsets.all(16),
                  child: Center(
                    child: Text(
                      'Trip map (${dayEvents.length} stop updates)',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ),
        ),
      ),
    );
  }
}
