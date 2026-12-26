import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import '../../core/config/maps_config.dart';
import '../../core/theme/driver_theme.dart';

/// Real Google Maps navigation card styled with the Navi Deep Plum (#26043A)
/// + Vibrant Mint (#00C853) + Soft Mint (#E6FBF0) palette, adapted strictly for
/// private Auto-Rickshaw child rides.
class AutoNavigationMapCard extends StatelessWidget {
  const AutoNavigationMapCard({
    super.key,
    required this.turnInstruction,
    required this.turnDistance,
    required this.etaLabel,
    required this.distanceLabel,
    required this.destinationTag,
    required this.autoRegistration,
    required this.speedLabel,
    required this.progress,
    required this.freshnessWidget,
    this.onEndTripPressed,
    this.endTripLabel = 'End Trip',
    this.originLatLng = const LatLng(12.9718, 77.5948),
    this.destinationLatLng = const LatLng(12.9854, 77.6078),
  });

  final String turnInstruction;
  final String turnDistance;
  final String etaLabel;
  final String distanceLabel;
  final String destinationTag;
  final String autoRegistration;
  final String speedLabel;
  final double progress;
  final Widget freshnessWidget;
  final VoidCallback? onEndTripPressed;
  final String endTripLabel;
  final LatLng originLatLng;
  final LatLng destinationLatLng;

  LatLng get _driverPosition {
    final t = progress.clamp(0.0, 1.0);
    return LatLng(
      originLatLng.latitude + (destinationLatLng.latitude - originLatLng.latitude) * t,
      originLatLng.longitude + (destinationLatLng.longitude - originLatLng.longitude) * t,
    );
  }

  @override
  Widget build(BuildContext context) {
    final driverPos = _driverPosition;
    final mapHeight =
        (MediaQuery.of(context).size.height * 0.48).clamp(340.0, 460.0);
    return Container(
      decoration: DriverTheme.cardDecoration(radius: 22),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            height: mapHeight,
            child: Stack(
              children: [
                // Real Interactive Google Map
                Positioned.fill(
                  child: GoogleMap(
                    initialCameraPosition: CameraPosition(
                      target: driverPos,
                      zoom: MapsConfig.defaultZoom,
                    ),
                    myLocationEnabled: true,
                    myLocationButtonEnabled: true,
                    zoomControlsEnabled: false,
                    mapToolbarEnabled: true,
                    markers: {
                      Marker(
                        markerId: const MarkerId('auto_driver'),
                        position: driverPos,
                        infoWindow: InfoWindow(
                          title: 'Auto $autoRegistration',
                          snippet: speedLabel,
                        ),
                        icon: BitmapDescriptor.defaultMarkerWithHue(
                          BitmapDescriptor.hueGreen,
                        ),
                      ),
                      Marker(
                        markerId: const MarkerId('destination'),
                        position: destinationLatLng,
                        infoWindow: InfoWindow(title: destinationTag),
                        icon: BitmapDescriptor.defaultMarkerWithHue(
                          BitmapDescriptor.hueViolet,
                        ),
                      ),
                    },
                    polylines: {
                      Polyline(
                        polylineId: const PolylineId('active_auto_route'),
                        points: [originLatLng, destinationLatLng],
                        color: DriverTheme.deepPlum,
                        width: 5,
                      ),
                    },
                  ),
                ),

                // Top floating Turn-Instruction Header Banner
                Positioned(
                  left: 12,
                  right: 12,
                  top: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.cardWhite,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: DriverTheme.cardBorder),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x1F111827),
                          blurRadius: 12,
                          offset: Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            color: DriverTheme.softMint,
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            Icons.turn_right_rounded,
                            color: DriverTheme.deepPlum,
                            size: 24,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                turnInstruction,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w800,
                                  color: DriverTheme.inkDark,
                                ),
                              ),
                              Text(
                                turnDistance,
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  color: DriverTheme.inkMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          width: 1,
                          height: 30,
                          color: DriverTheme.cardBorder,
                        ),
                        const SizedBox(width: 12),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              etaLabel,
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: DriverTheme.deepPlum,
                              ),
                            ),
                            Text(
                              distanceLabel,
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: DriverTheme.inkMuted,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),

                // Destination tag pill
                Positioned(
                  left: 12,
                  bottom: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.softLavender.withValues(alpha: 0.96),
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: DriverTheme.lavenderBorder),
                    ),
                    child: Text(
                      destinationTag,
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                        color: DriverTheme.deepPlum,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Speed, Auto Info & Freshness Bar
          Container(
            color: DriverTheme.cardWhite,
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        color: DriverTheme.softMint,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        Icons.electric_rickshaw_rounded,
                        color: DriverTheme.deepPlum,
                        size: 22,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Auto $autoRegistration',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                          Text(
                            speedLabel,
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: DriverTheme.inkMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    _buildSignalBars(),
                  ],
                ),
                const SizedBox(height: 10),
                freshnessWidget,
                if (onEndTripPressed != null) ...[
                  const SizedBox(height: 12),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: DriverTheme.alertRedDeep,
                      foregroundColor: Colors.white,
                      minimumSize: const Size.fromHeight(50),
                      shape: DriverTheme.pillShape,
                    ),
                    onPressed: onEndTripPressed,
                    icon: const Icon(Icons.stop_rounded, size: 22),
                    label: Text(
                      endTripLabel,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSignalBars() {
    const heights = [7.0, 11.0, 15.0, 19.0];
    return Row(
      crossAxisAlignment: CrossAxisAlignment.end,
      children: heights
          .map(
            (h) => Container(
              width: 4,
              height: h,
              margin: const EdgeInsets.only(left: 3),
              decoration: BoxDecoration(
                color: DriverTheme.vibrantMint,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          )
          .toList(),
    );
  }
}
