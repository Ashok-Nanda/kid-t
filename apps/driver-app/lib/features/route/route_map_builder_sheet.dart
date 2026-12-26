import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import '../../core/config/maps_config.dart';
import '../../core/models/driver_models.dart';
import '../../core/services/route_location_service.dart';
import '../../core/theme/driver_theme.dart';

/// Full-screen dedicated Google Maps Route & Stop Pinning Screen:
/// - No bottom-sheet drawer -> buttery-smooth unrestricted map pan/zoom/rotate/tilt
/// - Supports BOTH creating a new route AND editing an existing route (including inserting a stop between 2 stops!)
/// - Automatically fetches & tracks the driver's real current GPS location via Geolocator
/// - Renders real Marker pins, 50m geofence Circle overlays, and a connected Polyline route
class RouteMapBuilderScreen extends StatefulWidget {
  const RouteMapBuilderScreen({
    super.key,
    required this.onSaveRoute,
    this.existingRoute,
    this.onDriverLocationUpdated,
    this.initialRouteName = 'My Custom Route',
  });

  final ValueChanged<DriverRoute> onSaveRoute;
  final DriverRoute? existingRoute;
  final ValueChanged<GeoPoint>? onDriverLocationUpdated;
  final String initialRouteName;

  @override
  State<RouteMapBuilderScreen> createState() => _RouteMapBuilderScreenState();
}

class _RouteMapBuilderScreenState extends State<RouteMapBuilderScreen> {
  late final TextEditingController _routeNameCtrl;
  final List<_PinnedStop> _pins = [];
  int? _insertAtIndex; // When non-null, next map tap inserts right between 2 stops!
  GoogleMapController? _mapController;
  StreamSubscription<Position>? _positionSub;

  LatLng? _currentDriverLatLng;
  double? _accuracyMeters;
  String _gpsStatus = 'Finding current GPS location...';
  bool _hasCenteredOnDriver = false;

  @override
  void initState() {
    super.initState();
    final existing = widget.existingRoute;
    _routeNameCtrl = TextEditingController(
      text: existing?.name ?? widget.initialRouteName,
    );
    if (existing != null) {
      for (var i = 0; i < existing.stops.length; i++) {
        final s = existing.stops[i];
        _pins.add(
          _PinnedStop(
            id: s.id,
            order: i + 1,
            name: s.name,
            latitude: s.latitude,
            longitude: s.longitude,
            scheduledTime: s.scheduledTime,
            students: s.students,
          ),
        );
      }
      if (_pins.isNotEmpty) {
        _currentDriverLatLng = LatLng(_pins.first.latitude, _pins.first.longitude);
        _hasCenteredOnDriver = true;
      }
    }
    _initDriverGpsTracking();
  }

  @override
  void dispose() {
    _positionSub?.cancel();
    _mapController?.dispose();
    _routeNameCtrl.dispose();
    super.dispose();
  }

  Future<void> _initDriverGpsTracking() async {
    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        if (mounted) {
          setState(() => _gpsStatus = 'Enable GPS to center on your location');
        }
        return;
      }

      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        if (mounted) {
          setState(() => _gpsStatus = 'Location permission denied');
        }
        return;
      }

      // Fast initial fix
      final current = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
        ),
      );
      _applyDriverPosition(current, forceCenter: true);

      // Continuous live tracking stream
      _positionSub?.cancel();
      _positionSub = Geolocator.getPositionStream(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          distanceFilter: 10,
        ),
      ).listen(
        (pos) => _applyDriverPosition(pos),
        onError: (_) {},
      );
    } catch (_) {
      if (mounted) {
        setState(() => _gpsStatus = 'GPS unavailable — tap map to pin stops');
      }
    }
  }

  void _applyDriverPosition(Position pos, {bool forceCenter = false}) {
    final nextLatLng = LatLng(pos.latitude, pos.longitude);
    widget.onDriverLocationUpdated?.call(
      GeoPoint(latitude: pos.latitude, longitude: pos.longitude),
    );
    if (!mounted) return;
    setState(() {
      _currentDriverLatLng = nextLatLng;
      _accuracyMeters = pos.accuracy;
      _gpsStatus =
          'GPS Live · ${pos.latitude.toStringAsFixed(4)}, ${pos.longitude.toStringAsFixed(4)}';
    });

    if ((forceCenter || !_hasCenteredOnDriver) && _mapController != null) {
      _hasCenteredOnDriver = true;
      _mapController!.animateCamera(
        CameraUpdate.newCameraPosition(
          CameraPosition(target: nextLatLng, zoom: 16.0),
        ),
      );
    }
  }

  Future<void> _recenterOnDriver() async {
    if (_currentDriverLatLng != null && _mapController != null) {
      await _mapController!.animateCamera(
        CameraUpdate.newCameraPosition(
          CameraPosition(target: _currentDriverLatLng!, zoom: 16.0),
        ),
      );
      return;
    }
    await _initDriverGpsTracking();
  }

  Future<void> _onGoogleMapTap(LatLng latLng) async {
    final insertIdx = _insertAtIndex;
    final stopNumber = insertIdx != null ? insertIdx + 1 : _pins.length + 1;
    final stopName = await showDialog<String>(
      context: context,
      builder: (_) => _StopNameDialog(
        stopNumber: stopNumber,
        latLng: latLng,
        insertBetweenLabel: insertIdx != null && insertIdx > 0 && insertIdx < _pins.length
            ? 'Between "${_pins[insertIdx - 1].name}" & "${_pins[insertIdx].name}"'
            : null,
      ),
    );

    if (stopName != null && mounted) {
      setState(() {
        final newStop = _PinnedStop(
          order: stopNumber,
          name: stopName,
          latitude: latLng.latitude,
          longitude: latLng.longitude,
          scheduledTime: '07:${(40 + (stopNumber - 1) * 5).toString().padLeft(2, '0')} AM',
        );
        if (insertIdx != null && insertIdx >= 0 && insertIdx <= _pins.length) {
          _pins.insert(insertIdx, newStop);
          _insertAtIndex = null;
        } else {
          _pins.add(newStop);
        }
      });
    }
  }

  Set<Marker> _buildGoogleMarkers() {
    final markers = <Marker>{};

    // Driver current live position marker
    if (_currentDriverLatLng != null) {
      markers.add(
        Marker(
          markerId: const MarkerId('driver_current_location'),
          position: _currentDriverLatLng!,
          infoWindow: InfoWindow(
            title: 'Your Current Location',
            snippet: _accuracyMeters != null
                ? 'Accuracy ±${_accuracyMeters!.round()}m'
                : 'Tracking active',
          ),
          icon: BitmapDescriptor.defaultMarkerWithHue(
            BitmapDescriptor.hueAzure,
          ),
        ),
      );
    }

    // Pinned route stops
    for (var i = 0; i < _pins.length; i++) {
      final p = _pins[i];
      markers.add(
        Marker(
          markerId: MarkerId('stop_${i + 1}'),
          position: LatLng(p.latitude, p.longitude),
          infoWindow: InfoWindow(
            title: 'Stop ${i + 1}: ${p.name}',
            snippet: '50m arrival geofence',
          ),
          icon: BitmapDescriptor.defaultMarkerWithHue(
            i == 0 ? BitmapDescriptor.hueGreen : BitmapDescriptor.hueViolet,
          ),
        ),
      );
    }

    return markers;
  }

  Set<Circle> _buildGoogleGeofences() {
    return _pins
        .asMap()
        .entries
        .map(
          (entry) => Circle(
            circleId: CircleId('geofence_${entry.key + 1}'),
            center: LatLng(entry.value.latitude, entry.value.longitude),
            radius: kStopGeofenceRadiusMeters,
            fillColor: DriverTheme.vibrantMint.withValues(alpha: 0.16),
            strokeColor: DriverTheme.vibrantMint,
            strokeWidth: 2,
          ),
        )
        .toSet();
  }

  Set<Polyline> _buildGooglePolylines() {
    if (_pins.length < 2) return const {};
    return {
      Polyline(
        polylineId: const PolylineId('driver_route'),
        points: _pins.map((p) => LatLng(p.latitude, p.longitude)).toList(),
        color: DriverTheme.vibrantMint,
        width: 5,
      ),
    };
  }

  void _saveRoute() {
    if (_pins.isEmpty) return;
    final routeName = _routeNameCtrl.text.trim().isEmpty
        ? 'Custom Route'
        : _routeNameCtrl.text.trim();
    final existing = widget.existingRoute;

    final stops = _pins
        .asMap()
        .entries
        .map(
          (entry) => DriverRouteStop(
            id: entry.value.id ??
                'custom-stop-${DateTime.now().millisecondsSinceEpoch}-${entry.key}',
            stopOrder: entry.key + 1,
            name: entry.value.name,
            scheduledTime: entry.value.scheduledTime ??
                '07:${(40 + entry.key * 7).toString().padLeft(2, '0')} AM',
            etaMinutes: (entry.key + 1) * 5,
            isDropStop: false,
            latitude: entry.value.latitude,
            longitude: entry.value.longitude,
            students: entry.value.students,
          ),
        )
        .toList();

    widget.onSaveRoute(
      DriverRoute(
        id: existing?.id ?? 'route-${DateTime.now().millisecondsSinceEpoch}',
        name: routeName,
        timeWindow: existing?.timeWindow ?? 'Daily Recurring',
        stops: stops,
      ),
    );
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final nextStopNum = _pins.length + 1;

    return Scaffold(
      appBar: AppBar(
        backgroundColor: DriverTheme.deepPlum,
        foregroundColor: Colors.white,
        title: Text(
          widget.existingRoute != null ? 'Update Route Stops' : 'Pin Route Stops',
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        actions: [
          if (_pins.isNotEmpty)
            TextButton(
              onPressed: () => setState(() => _pins.clear()),
              child: const Text(
                'Clear',
                style: TextStyle(
                  color: Color(0xFFFDE047),
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
        ],
      ),
      body: Column(
        children: [
          // Compact Top Controls: Route Name + Live GPS Status
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
            child: Column(
              children: [
                TextField(
                  controller: _routeNameCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Route Name',
                    isDense: true,
                    prefixIcon: Icon(Icons.alt_route_rounded),
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: _currentDriverLatLng != null
                            ? DriverTheme.softMint
                            : DriverTheme.softLavender,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            _currentDriverLatLng != null
                                ? Icons.gps_fixed_rounded
                                : Icons.gps_not_fixed_rounded,
                            size: 13,
                            color: _currentDriverLatLng != null
                                ? DriverTheme.mintDark
                                : DriverTheme.deepPlum,
                          ),
                          const SizedBox(width: 5),
                          Text(
                            _gpsStatus,
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: _currentDriverLatLng != null
                                  ? DriverTheme.mintDark
                                  : DriverTheme.deepPlum,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Spacer(),
                    Text(
                      _insertAtIndex != null
                          ? 'Insert at #${_insertAtIndex! + 1}'
                          : 'Next: Stop $nextStopNum',
                      style: TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                        color: _insertAtIndex != null
                            ? DriverTheme.mintDark
                            : DriverTheme.deepPlum,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Full-Bleed Smooth Interactive Google Map (zero drawer gesture conflict!)
          Expanded(
            child: Stack(
              children: [
                GoogleMap(
                  key: const Key('google_route_map'),
                  initialCameraPosition: CameraPosition(
                    target: _currentDriverLatLng ?? MapsConfig.defaultCenter,
                    zoom: 15.5,
                  ),
                  onMapCreated: (ctrl) {
                    _mapController = ctrl;
                    if (_currentDriverLatLng != null && !_hasCenteredOnDriver) {
                      _hasCenteredOnDriver = true;
                      ctrl.animateCamera(
                        CameraUpdate.newCameraPosition(
                          CameraPosition(
                            target: _currentDriverLatLng!,
                            zoom: 16.0,
                          ),
                        ),
                      );
                    }
                  },
                  myLocationEnabled: true,
                  myLocationButtonEnabled: false,
                  scrollGesturesEnabled: true,
                  zoomGesturesEnabled: true,
                  rotateGesturesEnabled: true,
                  tiltGesturesEnabled: true,
                  zoomControlsEnabled: true,
                  compassEnabled: true,
                  mapToolbarEnabled: true,
                  gestureRecognizers: <Factory<OneSequenceGestureRecognizer>>{
                    Factory<OneSequenceGestureRecognizer>(
                      () => EagerGestureRecognizer(),
                    ),
                  },
                  markers: _buildGoogleMarkers(),
                  circles: _buildGoogleGeofences(),
                  polylines: _buildGooglePolylines(),
                  onTap: _onGoogleMapTap,
                ),

                // Top floating tap instruction pill
                Positioned(
                  top: 12,
                  left: 12,
                  right: 64,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.deepPlum.withValues(alpha: 0.9),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      _insertAtIndex != null &&
                              _insertAtIndex! > 0 &&
                              _insertAtIndex! < _pins.length
                          ? 'Tap map to insert between "${_pins[_insertAtIndex! - 1].name}" & "${_pins[_insertAtIndex!].name}"'
                          : nextStopNum == 1
                              ? 'Move map freely & tap to pin Stop 1 (50m radius)'
                              : 'Tap map to pin Stop $nextStopNum (or tap + between stops)',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),

                // Re-center on Driver's Current GPS Location button
                Positioned(
                  top: 12,
                  right: 12,
                  child: FloatingActionButton.small(
                    heroTag: 'btn_recenter_driver_gps',
                    backgroundColor: Colors.white,
                    foregroundColor: DriverTheme.deepPlum,
                    onPressed: _recenterOnDriver,
                    tooltip: 'Center on my current location',
                    child: const Icon(Icons.my_location_rounded),
                  ),
                ),
              ],
            ),
          ),

          // Bottom Strip: Ordered Stop Chips with "+" Insert-Between Buttons + Save Button
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(14, 8, 14, 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (_pins.isNotEmpty)
                  SizedBox(
                    height: 46,
                    child: ListView.builder(
                      scrollDirection: Axis.horizontal,
                      itemCount: _pins.length,
                      itemBuilder: (_, idx) {
                        final pin = _pins[idx];
                        final showInsertAfter = idx < _pins.length - 1;
                        final isInsertingHere = _insertAtIndex == idx + 1;
                        return Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Chip(
                              backgroundColor: DriverTheme.softLavender,
                              label: Text(
                                '${idx + 1}. ${pin.name}',
                                style: TextStyle(
                                  fontSize: 11.5,
                                  fontWeight: FontWeight.w700,
                                  color: DriverTheme.deepPlum,
                                ),
                              ),
                              onDeleted: () => setState(() {
                                _pins.removeAt(idx);
                                if (_insertAtIndex != null &&
                                    _insertAtIndex! > _pins.length) {
                                  _insertAtIndex = null;
                                }
                              }),
                            ),
                            if (showInsertAfter)
                              Padding(
                                padding: const EdgeInsets.symmetric(horizontal: 4),
                                child: InkWell(
                                  key: Key('btn_insert_between_${idx + 1}_${idx + 2}'),
                                  borderRadius: BorderRadius.circular(999),
                                  onTap: () => setState(() {
                                    _insertAtIndex =
                                        isInsertingHere ? null : idx + 1;
                                  }),
                                  child: Container(
                                    width: 28,
                                    height: 28,
                                    decoration: BoxDecoration(
                                      color: isInsertingHere
                                          ? DriverTheme.vibrantMint
                                          : DriverTheme.softMint,
                                      shape: BoxShape.circle,
                                      border: Border.all(
                                        color: DriverTheme.vibrantMint,
                                      ),
                                    ),
                                    child: Icon(
                                      Icons.add_rounded,
                                      size: 16,
                                      color: isInsertingHere
                                          ? Colors.white
                                          : DriverTheme.mintDark,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        );
                      },
                    ),
                  ),
                if (_pins.isNotEmpty) const SizedBox(height: 8),
                FilledButton.icon(
                  key: const Key('btn_save_pinned_route'),
                  style: FilledButton.styleFrom(
                    backgroundColor: DriverTheme.vibrantMint,
                    minimumSize: const Size.fromHeight(50),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: _pins.isEmpty ? null : _saveRoute,
                  icon: const Icon(Icons.check_circle_outline_rounded),
                  label: Text(
                    _pins.isEmpty
                        ? 'Tap Map to Pin Stop 1'
                        : widget.existingRoute != null
                            ? 'Update Route (${_pins.length} Stops)'
                            : 'Save Route (${_pins.length} Stops)',
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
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

class _StopNameDialog extends StatefulWidget {
  const _StopNameDialog({
    required this.stopNumber,
    required this.latLng,
    this.insertBetweenLabel,
  });

  final int stopNumber;
  final LatLng latLng;
  final String? insertBetweenLabel;

  @override
  State<_StopNameDialog> createState() => _StopNameDialogState();
}

class _StopNameDialogState extends State<_StopNameDialog> {
  final TextEditingController _nameCtrl = TextEditingController();

  @override
  void dispose() {
    _nameCtrl.dispose();
    super.dispose();
  }

  void _submit() {
    final text = _nameCtrl.text.trim();
    if (text.isEmpty) return;
    Navigator.of(context).pop(text);
  }

  @override
  Widget build(BuildContext context) {
    final stopNumber = widget.stopNumber;
    return AlertDialog(
      title: Text('Stop $stopNumber Name'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (widget.insertBetweenLabel != null) ...[
            Text(
              widget.insertBetweenLabel!,
              style: TextStyle(
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
                color: DriverTheme.mintDark,
              ),
            ),
            const SizedBox(height: 4),
          ],
          Text(
            'Pinned at ${widget.latLng.latitude.toStringAsFixed(5)}, ${widget.latLng.longitude.toStringAsFixed(5)} (50m radius)',
            style: TextStyle(fontSize: 11, color: DriverTheme.inkMuted),
          ),
          const SizedBox(height: 10),
          TextField(
            key: const Key('input_pinned_stop_name'),
            controller: _nameCtrl,
            autofocus: true,
            textInputAction: TextInputAction.done,
            decoration: InputDecoration(
              labelText: 'Enter Stop $stopNumber Name',
              hintText: stopNumber == 1
                  ? 'e.g., Maple Residency Gate'
                  : 'e.g., Parkview Corner',
              prefixIcon: const Icon(Icons.location_on_outlined),
            ),
            onSubmitted: (_) => _submit(),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('Cancel'),
        ),
        FilledButton(
          key: const Key('btn_confirm_pinned_stop'),
          style: FilledButton.styleFrom(
            backgroundColor: DriverTheme.vibrantMint,
          ),
          onPressed: _submit,
          child: Text('Add Stop $stopNumber'),
        ),
      ],
    );
  }
}

class _PinnedStop {
  const _PinnedStop({
    this.id,
    required this.order,
    required this.name,
    required this.latitude,
    required this.longitude,
    this.scheduledTime,
    this.students = const [],
  });

  final String? id;
  final int order;
  final String name;
  final double latitude;
  final double longitude;
  final String? scheduledTime;
  final List<RouteStudent> students;
}
