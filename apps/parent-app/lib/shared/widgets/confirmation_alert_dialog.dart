import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

import '../../core/config/maps_availability.dart';
import '../../core/services/attention_sound_service.dart';
import '../../core/theme/parent_theme.dart';

/// Displays an urgent Parent confirmation dialog with an embedded Google Map
/// showing the driver's exact pickup/drop request location and attention sound controls.
Future<void> showManualConfirmationDialog({
  required BuildContext context,
  required Map<String, dynamic> request,
  required Future<void> Function(String requestId, String status) onRespond,
}) async {
  return showDialog<void>(
    context: context,
    barrierDismissible: false,
    builder: (ctx) => ManualConfirmationAlertDialog(
      request: request,
      onRespond: (status) async {
        await AttentionSoundService.stopAttentionAlert();
        await onRespond((request['id'] ?? '').toString(), status);
        if (ctx.mounted) Navigator.of(ctx).pop();
      },
      onDismissLater: () {
        AttentionSoundService.stopAttentionAlert();
        Navigator.of(ctx).pop();
      },
    ),
  );
}

class ManualConfirmationAlertDialog extends StatefulWidget {
  const ManualConfirmationAlertDialog({
    super.key,
    required this.request,
    required this.onRespond,
    required this.onDismissLater,
  });

  /// Allows headless widget tests to render fallback coordinate map preview without native PlatformViews.
  static bool disableInteractiveMapForTest = false;

  final Map<String, dynamic> request;
  final Future<void> Function(String status) onRespond;
  final VoidCallback onDismissLater;

  @override
  State<ManualConfirmationAlertDialog> createState() =>
      _ManualConfirmationAlertDialogState();
}

class _ManualConfirmationAlertDialogState
    extends State<ManualConfirmationAlertDialog> {
  bool _submitting = false;

  Future<void> _submit(String status) async {
    if (_submitting) return;
    setState(() => _submitting = true);
    try {
      await widget.onRespond(status);
    } catch (e) {
      if (!mounted) return;
      setState(() => _submitting = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not send confirmation: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final childName = (widget.request['childName'] ?? 'Child').toString();
    final driverName =
        (widget.request['driverName'] ?? 'Auto Driver').toString();
    final stopName =
        (widget.request['stopName'] ?? 'Requested Stop').toString();
    final eventType =
        (widget.request['eventType'] ?? 'PICKUP').toString().toUpperCase();
    final isDrop = eventType == 'DROP';
    final actionWord = isDrop ? 'drop' : 'pickup';
    final actionTitle = isDrop ? 'Drop' : 'Pickup';

    final lat = (widget.request['latitude'] as num?)?.toDouble() ?? 12.9716;
    final lng = (widget.request['longitude'] as num?)?.toDouble() ?? 77.5946;
    final reqPos = LatLng(lat, lng);

    final useInteractiveMap = !ManualConfirmationAlertDialog.disableInteractiveMapForTest &&
        isGoogleMapsWebSdkReady &&
        (kIsWeb ||
            defaultTargetPlatform == TargetPlatform.android ||
            defaultTargetPlatform == TargetPlatform.iOS);

    return Dialog(
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 24),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      clipBehavior: Clip.antiAlias,
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Urgent Red/Amber Attention Header
            Container(
              padding: const EdgeInsets.fromLTRB(16, 14, 10, 14),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFF991B1B), Color(0xFFB45309)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.18),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.notifications_active_rounded,
                      color: Colors.white,
                      size: 22,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'NEEDS ATTENTION · CONFIRM NOW',
                          style: TextStyle(
                            color: Color(0xFFFEF08A),
                            fontSize: 10.5,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.7,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Confirm Child $actionTitle',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    tooltip: 'Replay Alert Sound',
                    onPressed: AttentionSoundService.playAttentionAlert,
                    icon: const Icon(
                      Icons.volume_up_rounded,
                      color: Colors.white,
                    ),
                  ),
                ],
              ),
            ),

            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    'Your child ($childName) $actionWord — can you confirm?',
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                      color: ParentTheme.textPrimary,
                      height: 1.3,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Auto Driver ($driverName) clicked $childName from the student list without an ID card scan at $stopName.',
                    style: const TextStyle(
                      fontSize: 12.5,
                      color: ParentTheme.textSecondary,
                      height: 1.35,
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Request Location in Map
                  ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: Container(
                      height: 190,
                      decoration: BoxDecoration(
                        border: Border.all(color: ParentTheme.cardBorder),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: useInteractiveMap
                          ? GoogleMap(
                              initialCameraPosition: CameraPosition(
                                target: reqPos,
                                zoom: 16.0,
                              ),
                              markers: {
                                Marker(
                                  markerId: MarkerId(
                                    'req_${widget.request['id'] ?? 'pin'}',
                                  ),
                                  position: reqPos,
                                  infoWindow: InfoWindow(
                                    title: '$childName · $actionTitle Request',
                                    snippet: stopName,
                                  ),
                                ),
                              },
                              circles: {
                                Circle(
                                  circleId: const CircleId('confirm_radius'),
                                  center: reqPos,
                                  radius: 50,
                                  fillColor:
                                      const Color(0xFFDC2626).withValues(alpha: 0.14),
                                  strokeColor: const Color(0xFFDC2626),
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
                              color: ParentTheme.softLavender,
                              padding: const EdgeInsets.all(14),
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  const Icon(
                                    Icons.location_on_rounded,
                                    color: Color(0xFFDC2626),
                                    size: 36,
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    stopName,
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 14,
                                      color: ParentTheme.textPrimary,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    'GPS: ${lat.toStringAsFixed(5)}, ${lng.toStringAsFixed(5)}',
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
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      const Icon(
                        Icons.pin_drop_outlined,
                        size: 15,
                        color: ParentTheme.textMuted,
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          '$stopName · (${lat.toStringAsFixed(4)}, ${lng.toStringAsFixed(4)})',
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w600,
                            color: ParentTheme.textMuted,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          key: const Key('btn_decline_manual_confirm'),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: ParentTheme.redText,
                            side: const BorderSide(color: Color(0xFFFCA5A5)),
                            padding: const EdgeInsets.symmetric(vertical: 13),
                            shape: const StadiumBorder(),
                          ),
                          onPressed:
                              _submitting ? null : () => _submit('DECLINED'),
                          child: const Text(
                            'Decline',
                            style: TextStyle(fontWeight: FontWeight.w800),
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        flex: 2,
                        child: FilledButton.icon(
                          key: const Key('btn_accept_manual_confirm'),
                          style: FilledButton.styleFrom(
                            backgroundColor: ParentTheme.vibrantMint,
                            foregroundColor: const Color(0xFF052E16),
                            padding: const EdgeInsets.symmetric(vertical: 13),
                            shape: const StadiumBorder(),
                          ),
                          onPressed:
                              _submitting ? null : () => _submit('CONFIRMED'),
                          icon: _submitting
                              ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                  ),
                                )
                              : const Icon(Icons.check_circle_rounded, size: 18),
                          label: Text(
                            'Confirm $actionTitle',
                            style: const TextStyle(fontWeight: FontWeight.w900),
                          ),
                        ),
                      ),
                    ],
                  ),
                  TextButton(
                    onPressed: _submitting ? null : widget.onDismissLater,
                    child: const Text('Review Later'),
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
