import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/config/maps_availability.dart';
import '../../core/models/parent_demo_models.dart';
import '../../core/services/current_location_service.dart';
import '../../core/theme/parent_theme.dart';
import '../../shared/widgets/parent_toast.dart';

/// Screen 7 — Driver Routes & Stops (Step 3 of 3):
/// - Full-bleed unobstructed street map at the top (matching the Trip/Track screen)
/// - Automatically fetches parent's current location and selects the nearest stop
///   on the selected driver route
/// - Overlapping rounded white bottom sheet with route switcher, Pickup & Drop
///   stop selectors, and prominent Assign Stops CTA
class AssignDriverStopsScreen extends StatefulWidget {
  const AssignDriverStopsScreen({
    super.key,
    required this.apiClient,
    required this.child,
    required this.driverName,
    required this.driverMobile,
    required this.driverRoutes,
    required this.onStopsAssigned,
    this.initialRouteId,
    this.initialPickupStopId,
    this.initialDropStopId,
  });

  final KidTApiClient apiClient;
  final ParentChildProfile child;
  final String driverName;
  final String driverMobile;
  final List<Map<String, dynamic>> driverRoutes;
  final Future<void> Function() onStopsAssigned;
  final String? initialRouteId;
  final String? initialPickupStopId;
  final String? initialDropStopId;

  @override
  State<AssignDriverStopsScreen> createState() =>
      _AssignDriverStopsScreenState();
}

class _AssignDriverStopsScreenState extends State<AssignDriverStopsScreen> {
  GoogleMapController? _mapController;
  String? _selectedRouteId;
  String? _pickupStopId;
  String? _dropStopId;
  ParentGeoPoint? _myLocation;
  double? _nearestStopDistanceMeters;
  String? _nearestStopName;
  bool _locating = false;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _initSelection();
    _detectLocationAndSelectNearestStop();
  }

  @override
  void dispose() {
    _mapController?.dispose();
    super.dispose();
  }

  void _initSelection() {
    if (widget.driverRoutes.isEmpty) return;
    final route = widget.driverRoutes.firstWhere(
      (r) => r['id']?.toString() == widget.initialRouteId,
      orElse: () => widget.driverRoutes.first,
    );
    _selectedRouteId = route['id']?.toString();
    final stops = (route['stops'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    if (stops.isNotEmpty) {
      _pickupStopId =
          widget.initialPickupStopId ?? stops.first['id']?.toString();
      _dropStopId = widget.initialDropStopId ?? stops.last['id']?.toString();
    }
  }

  Map<String, dynamic>? get _activeRoute {
    if (widget.driverRoutes.isEmpty) return null;
    return widget.driverRoutes.firstWhere(
      (r) => r['id']?.toString() == _selectedRouteId,
      orElse: () => widget.driverRoutes.first,
    );
  }

  List<Map<String, dynamic>> get _stops {
    final route = _activeRoute;
    if (route == null) return const [];
    return (route['stops'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
  }

  Future<void> _detectLocationAndSelectNearestStop({bool manual = false}) async {
    if (_locating || _stops.isEmpty) return;
    setState(() => _locating = true);
    try {
      final loc = await CurrentLocationService.getCurrentLocation();
      if (!mounted) return;
      if (loc == null) {
        setState(() => _locating = false);
        if (manual) {
          ParentToast.showWarning(
            context,
            'Location permission unavailable. Select your stop manually below.',
          );
        }
        return;
      }
      _applyNearestStopForLocation(loc);
    } finally {
      if (mounted) setState(() => _locating = false);
    }
  }

  void _applyNearestStopForLocation(ParentGeoPoint loc) {
    final stops = _stops;
    if (stops.isEmpty) return;

    Map<String, dynamic>? nearestStop;
    double bestDist = double.infinity;

    for (final s in stops) {
      final lat = (s['latitude'] as num?)?.toDouble();
      final lng = (s['longitude'] as num?)?.toDouble();
      if (lat == null || lng == null) continue;
      final d = CurrentLocationService.distanceMeters(
        loc.latitude,
        loc.longitude,
        lat,
        lng,
      );
      if (d < bestDist) {
        bestDist = d;
        nearestStop = s;
      }
    }

    if (nearestStop == null) {
      setState(() => _myLocation = loc);
      return;
    }

    final nearestId = nearestStop['id']?.toString();
    var nextDropId = _dropStopId;
    if (stops.length >= 2 && (nextDropId == null || nextDropId == nearestId)) {
      // Pick the farthest stop (typically destination/campus end) as Drop Stop
      nextDropId = stops.last['id']?.toString() == nearestId
          ? stops.first['id']?.toString()
          : stops.last['id']?.toString();
    }

    setState(() {
      _myLocation = loc;
      _pickupStopId = nearestId;
      _dropStopId = nextDropId;
      _nearestStopDistanceMeters = bestDist;
      _nearestStopName = (nearestStop!['name'] ?? 'Nearest Stop').toString();
    });

    final stopLat = (nearestStop['latitude'] as num?)?.toDouble();
    final stopLng = (nearestStop['longitude'] as num?)?.toDouble();
    if (stopLat != null && stopLng != null) {
      _mapController?.animateCamera(
        CameraUpdate.newLatLngZoom(LatLng(stopLat, stopLng), 15.0),
      );
    }
  }

  Future<void> _assignStops() async {
    if (_selectedRouteId == null ||
        _pickupStopId == null ||
        _dropStopId == null) {
      ParentToast.showWarning(
        context,
        'Please select both a pickup stop and a drop stop.',
      );
      return;
    }
    setState(() => _saving = true);
    try {
      await widget.apiClient.assignChildStops(
        childId: widget.child.id,
        routeId: _selectedRouteId!,
        pickupStopId: _pickupStopId!,
        dropStopId: _dropStopId!,
      );
      await widget.onStopsAssigned();
      if (!mounted) return;
      ParentToast.showSuccess(
        context,
        'Pickup & drop stops assigned successfully.',
      );
      Navigator.of(context).pop();
    } catch (e) {
      if (mounted) ParentToast.showError(context, e.toString());
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final stops = _stops;
    final points = <LatLng>[];
    final markers = <Marker>{};
    for (final s in stops) {
      final lat = (s['latitude'] as num?)?.toDouble();
      final lng = (s['longitude'] as num?)?.toDouble();
      if (lat == null || lng == null) continue;
      final id = (s['id'] ?? '').toString();
      final pos = LatLng(lat, lng);
      points.add(pos);
      final isPickup = id == _pickupStopId;
      final isDrop = id == _dropStopId;
      markers.add(
        Marker(
          markerId: MarkerId('route_stop_$id'),
          position: pos,
          onTap: () {
            setState(() {
              _pickupStopId = id;
              _nearestStopName = null;
            });
          },
          infoWindow: InfoWindow(
            title: '${s['sequence'] ?? ''}. ${s['name'] ?? 'Stop'}',
            snippet: isPickup
                ? 'Pickup Stop'
                : (isDrop ? 'Drop Stop' : 'Tap to set Pickup'),
          ),
          icon: BitmapDescriptor.defaultMarkerWithHue(
            isPickup
                ? BitmapDescriptor.hueViolet
                : (isDrop
                    ? BitmapDescriptor.hueGreen
                    : BitmapDescriptor.hueAzure),
          ),
        ),
      );
    }

    if (_myLocation != null) {
      markers.add(
        Marker(
          markerId: const MarkerId('parent_current_location'),
          position: LatLng(_myLocation!.latitude, _myLocation!.longitude),
          infoWindow: const InfoWindow(title: 'Your Location'),
          icon: BitmapDescriptor.defaultMarkerWithHue(
            BitmapDescriptor.hueBlue,
          ),
        ),
      );
    }

    final center = _myLocation != null
        ? LatLng(_myLocation!.latitude, _myLocation!.longitude)
        : (points.isNotEmpty ? points.first : const LatLng(12.9718, 77.5948));
    final canRenderGoogleMap = !kIsWeb || isGoogleMapsWebSdkReady;
    final mapHeight =
        (MediaQuery.of(context).size.height * 0.48).clamp(320.0, 460.0);

    if (widget.driverRoutes.isEmpty) {
      return Scaffold(
        backgroundColor: ParentTheme.canvas,
        body: SafeArea(
          child: Column(
            children: [
              EditorialHeader(
                title: 'Driver Routes & Stops',
                subtitle: '${widget.driverName} · ${widget.child.fullName}',
                leading: IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(
                    Icons.arrow_back_rounded,
                    color: ParentTheme.ink,
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(20),
                child: EmptyStateCard(
                  icon: Icons.alt_route_rounded,
                  title: 'No routes pinned yet',
                  message:
                      '${widget.driverName} is attached. Once they pin their route stops, you can assign pickup & drop stops from Home.',
                  actionLabel: 'Back to Home',
                  onAction: () => Navigator.of(context).pop(),
                ),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: Colors.white,
      body: ListView(
        padding: EdgeInsets.zero,
        children: [
          // Top: Full-bleed unobstructed Street Map (matching Trip/Track screen)
          SizedBox(
            height: mapHeight,
            child: Stack(
              children: [
                Positioned.fill(
                  child: canRenderGoogleMap
                      ? GoogleMap(
                          key: const Key('assign_stops_street_map'),
                          mapType: MapType.normal,
                          initialCameraPosition: CameraPosition(
                            target: center,
                            zoom: 14.5,
                          ),
                          onMapCreated: (ctrl) => _mapController = ctrl,
                          myLocationEnabled: false,
                          myLocationButtonEnabled: false,
                          zoomControlsEnabled: false,
                          mapToolbarEnabled: false,
                          compassEnabled: false,
                          markers: markers,
                          polylines: {
                            if (points.length >= 2)
                              Polyline(
                                polylineId:
                                    const PolylineId('driver_street_route'),
                                points: points,
                                color: ParentTheme.ink,
                                width: 4,
                              ),
                          },
                        )
                      : Container(
                          key: const Key('assign_stops_street_map'),
                          color: ParentTheme.surfaceMuted,
                          alignment: Alignment.center,
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(
                                Icons.map_outlined,
                                size: 36,
                                color: ParentTheme.ink,
                              ),
                              const SizedBox(height: 8),
                              Text(
                                'Street Map · ${stops.length} route stops',
                                style: ParentTheme.cardTitleStyle,
                              ),
                            ],
                          ),
                        ),
                ),

                // Minimal floating Back button (top-left)
                Positioned(
                  top: MediaQuery.of(context).padding.top + 12,
                  left: 14,
                  child: Material(
                    color: Colors.white,
                    shape: const CircleBorder(),
                    elevation: 3,
                    shadowColor: const Color(0x260F172A),
                    child: IconButton(
                      tooltip: 'Back',
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(
                        Icons.arrow_back_rounded,
                        color: ParentTheme.ink,
                        size: 20,
                      ),
                    ),
                  ),
                ),

                // Minimal floating Near Me / Current Location pill (top-right)
                Positioned(
                  top: MediaQuery.of(context).padding.top + 12,
                  right: 14,
                  child: Material(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(999),
                    elevation: 3,
                    shadowColor: const Color(0x260F172A),
                    child: InkWell(
                      key: const Key('btn_detect_nearest_stop'),
                      borderRadius: BorderRadius.circular(999),
                      onTap: _locating
                          ? null
                          : () => _detectLocationAndSelectNearestStop(
                                manual: true,
                              ),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 9,
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            if (_locating)
                              const SizedBox(
                                width: 15,
                                height: 15,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            else
                              const Icon(
                                Icons.my_location_rounded,
                                size: 16,
                                color: ParentTheme.deepPlum,
                              ),
                            const SizedBox(width: 6),
                            Text(
                              _locating ? 'Locating…' : 'Near Me',
                              style: const TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                                color: ParentTheme.ink,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Bottom: Overlapping Rounded White Sheet (matching Trip/Track screen)
          Transform.translate(
            offset: const Offset(0, -24),
            child: Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
                boxShadow: [
                  BoxShadow(
                    color: Color(0x160F172A),
                    blurRadius: 18,
                    offset: Offset(0, -4),
                  ),
                ],
              ),
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 32),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: ParentTheme.border,
                        borderRadius: BorderRadius.circular(999),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),

                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Driver Routes & Stops',
                              style: ParentTheme.headlineStyle,
                            ),
                            const SizedBox(height: 3),
                            Text(
                              '${widget.driverName} · ${widget.child.fullName}',
                              style: ParentTheme.subheadStyle,
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: ParentTheme.surfaceMuted,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: const Text(
                          'Step 3/3',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: ParentTheme.ink,
                          ),
                        ),
                      ),
                    ],
                  ),

                  // Auto-selected nearest stop badge
                  if (_nearestStopName != null &&
                      _nearestStopDistanceMeters != null) ...[
                    const SizedBox(height: 12),
                    Container(
                      key: const Key('badge_nearest_stop_selected'),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 9,
                      ),
                      decoration: BoxDecoration(
                        color: ParentTheme.softGreenBg,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.near_me_rounded,
                            size: 16,
                            color: ParentTheme.pillGreenText,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Nearest stop selected: $_nearestStopName (${CurrentLocationService.formatDistance(_nearestStopDistanceMeters!)})',
                              style: const TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w600,
                                color: ParentTheme.pillGreenText,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],

                  const SizedBox(height: 16),

                  if (widget.driverRoutes.length > 1) ...[
                    const Text('Route', style: ParentTheme.inputLabelStyle),
                    const SizedBox(height: 6),
                    DropdownButtonFormField<String>(
                      key: ValueKey('assign_route_$_selectedRouteId'),
                      initialValue: _selectedRouteId,
                      decoration: const InputDecoration(
                        prefixIcon: Icon(Icons.alt_route_rounded),
                      ),
                      items: widget.driverRoutes
                          .map(
                            (r) => DropdownMenuItem<String>(
                              value: r['id']?.toString(),
                              child: Text((r['name'] ?? 'Route').toString()),
                            ),
                          )
                          .toList(),
                      onChanged: (v) {
                        setState(() {
                          _selectedRouteId = v;
                          final newStops = _stops;
                          _pickupStopId = newStops.isNotEmpty
                              ? newStops.first['id']?.toString()
                              : null;
                          _dropStopId = newStops.isNotEmpty
                              ? newStops.last['id']?.toString()
                              : null;
                          _nearestStopName = null;
                        });
                        if (_myLocation != null) {
                          _applyNearestStopForLocation(_myLocation!);
                        }
                      },
                    ),
                    const SizedBox(height: 14),
                  ],

                  // Pickup Stop Selector
                  const Text('Pickup Stop', style: ParentTheme.inputLabelStyle),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
                    key: ValueKey('assign_pickup_$_pickupStopId'),
                    initialValue: _pickupStopId,
                    decoration: const InputDecoration(
                      prefixIcon: Icon(
                        Icons.trip_origin_rounded,
                        color: ParentTheme.deepPlum,
                      ),
                    ),
                    items: stops
                        .map(
                          (s) => DropdownMenuItem<String>(
                            value: s['id']?.toString(),
                            child: Text('${s['sequence']}. ${s['name']}'),
                          ),
                        )
                        .toList(),
                    onChanged: (v) => setState(() => _pickupStopId = v),
                  ),
                  const SizedBox(height: 14),

                  // Drop Stop Selector
                  const Text('Drop Stop', style: ParentTheme.inputLabelStyle),
                  const SizedBox(height: 6),
                  DropdownButtonFormField<String>(
                    key: ValueKey('assign_drop_$_dropStopId'),
                    initialValue: _dropStopId,
                    decoration: const InputDecoration(
                      prefixIcon: Icon(
                        Icons.location_on_outlined,
                        color: ParentTheme.positive,
                      ),
                    ),
                    items: stops
                        .map(
                          (s) => DropdownMenuItem<String>(
                            value: s['id']?.toString(),
                            child: Text('${s['sequence']}. ${s['name']}'),
                          ),
                        )
                        .toList(),
                    onChanged: (v) => setState(() => _dropStopId = v),
                  ),
                  const SizedBox(height: 20),

                  // Primary CTA
                  FilledButton(
                    key: const Key('btn_assign_stops_submit'),
                    onPressed: _saving ? null : _assignStops,
                    child: _saving
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: Colors.white,
                            ),
                          )
                        : const Text('Assign Stops'),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
