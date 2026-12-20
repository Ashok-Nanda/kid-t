import 'package:flutter/material.dart';
import '../theme/driver_theme.dart';

/// CustomPainter Navigation map canvas styled with the Navi Deep Plum (#26043A)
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

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: DriverTheme.cardDecoration(radius: 22),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            height: 270,
            child: Stack(
              children: [
                // Vector-styled map canvas
                Positioned.fill(
                  child: CustomPaint(
                    painter: _AutoNavigationMapPainter(
                      progress: progress.clamp(0.15, 0.92),
                      destinationTag: destinationTag,
                    ),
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
                          decoration: const BoxDecoration(
                            color: DriverTheme.softMint,
                            shape: BoxShape.circle,
                          ),
                          child: const Icon(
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
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w800,
                                  color: DriverTheme.inkDark,
                                ),
                              ),
                              Text(
                                turnDistance,
                                style: const TextStyle(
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
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: DriverTheme.deepPlum,
                              ),
                            ),
                            Text(
                              distanceLabel,
                              style: const TextStyle(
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

                // Destination tag pill near pin
                Positioned(
                  right: 26,
                  top: 98,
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
                      style: const TextStyle(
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
                      decoration: const BoxDecoration(
                        color: DriverTheme.softMint,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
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
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                          Text(
                            speedLabel,
                            style: const TextStyle(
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

class _AutoNavigationMapPainter extends CustomPainter {
  _AutoNavigationMapPainter({
    required this.progress,
    required this.destinationTag,
  });

  final double progress;
  final String destinationTag;

  @override
  void paint(Canvas canvas, Size size) {
    // Base map canvas
    final bgPaint = Paint()..color = const Color(0xFFF3F4F6);
    canvas.drawRect(Offset.zero & size, bgPaint);

    // Park patches in Soft Mint
    final parkPaint = Paint()..color = const Color(0xFFD9F7E6);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.05, size.height * 0.25, 76, 56),
        const Radius.circular(14),
      ),
      parkPaint,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.68, size.height * 0.52, 92, 68),
        const Radius.circular(16),
      ),
      parkPaint,
    );

    // Stylized river curve
    final riverPaint = Paint()
      ..color = const Color(0xFFE9D5FF)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 20
      ..strokeCap = StrokeCap.round;
    final riverPath = Path()
      ..moveTo(-10, size.height * 0.42)
      ..quadraticBezierTo(
        size.width * 0.35,
        size.height * 0.58,
        size.width * 0.62,
        size.height * 0.48,
      )
      ..quadraticBezierTo(
        size.width * 0.85,
        size.height * 0.40,
        size.width + 10,
        size.height * 0.56,
      );
    canvas.drawPath(riverPath, riverPaint);

    // Road grid
    final roadBorderPaint = Paint()
      ..color = const Color(0xFFD1D5DB)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 11
      ..strokeCap = StrokeCap.round;
    final roadPaint = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeWidth = 8.5
      ..strokeCap = StrokeCap.round;

    final roads = [
      [Offset(0, size.height * 0.32), Offset(size.width, size.height * 0.26)],
      [Offset(0, size.height * 0.72), Offset(size.width, size.height * 0.66)],
      [Offset(size.width * 0.24, 0), Offset(size.width * 0.18, size.height)],
      [Offset(size.width * 0.56, 0), Offset(size.width * 0.46, size.height)],
      [Offset(size.width * 0.82, 0), Offset(size.width * 0.76, size.height)],
    ];
    for (final seg in roads) {
      canvas.drawLine(seg[0], seg[1], roadBorderPaint);
      canvas.drawLine(seg[0], seg[1], roadPaint);
    }

    // Active Navi Deep Plum Route Path
    final start = Offset(size.width * 0.38, size.height * 0.88);
    final bend = Offset(size.width * 0.53, size.height * 0.36);
    final dest = Offset(size.width * 0.74, size.height * 0.34);

    final routePath = Path()
      ..moveTo(start.dx, start.dy)
      ..lineTo(bend.dx, bend.dy)
      ..lineTo(dest.dx, dest.dy);

    final routeHaloPaint = Paint()
      ..color = DriverTheme.deepPlumAccent.withValues(alpha: 0.20)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 14
      ..strokeJoin = StrokeJoin.round
      ..strokeCap = StrokeCap.round;
    final routeLinePaint = Paint()
      ..color = DriverTheme.deepPlum
      ..style = PaintingStyle.stroke
      ..strokeWidth = 6.5
      ..strokeJoin = StrokeJoin.round
      ..strokeCap = StrokeCap.round;

    canvas.drawPath(routePath, routeHaloPaint);
    canvas.drawPath(routePath, routeLinePaint);

    // Origin navigation arrow circle
    canvas.drawCircle(
      start,
      14,
      Paint()..color = DriverTheme.deepPlum.withValues(alpha: 0.20),
    );
    canvas.drawCircle(start, 9.5, Paint()..color = DriverTheme.deepPlum);
    canvas.drawCircle(
      start,
      9.5,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );

    // Destination Red Map Pin
    canvas.drawCircle(
      Offset(dest.dx, dest.dy + 2),
      6,
      Paint()..color = const Color(0x33111827),
    );
    final pinHead = Offset(dest.dx, dest.dy - 14);
    final pinPath = Path()
      ..moveTo(dest.dx, dest.dy)
      ..lineTo(pinHead.dx - 9, pinHead.dy + 4)
      ..arcToPoint(
        Offset(pinHead.dx + 9, pinHead.dy + 4),
        radius: const Radius.circular(10),
        largeArc: true,
      )
      ..close();
    canvas.drawPath(pinPath, Paint()..color = DriverTheme.alertRed);
    canvas.drawCircle(pinHead, 4.2, Paint()..color = Colors.white);

    // Auto-Rickshaw marker interpolated along route
    final markerPos = _pointAlongRoute(start, bend, dest, progress);
    final markerRect = RRect.fromRectAndRadius(
      Rect.fromCenter(center: markerPos, width: 32, height: 22),
      const Radius.circular(8),
    );
    canvas.drawRRect(
      markerRect.shift(const Offset(0, 3)),
      Paint()..color = const Color(0x33111827),
    );
    // Classic yellow-and-green Auto-Rickshaw badge
    canvas.drawRRect(markerRect, Paint()..color = const Color(0xFFFACC15));
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(
          markerPos.dx - 16,
          markerPos.dy + 2,
          32,
          9,
        ),
        const Radius.circular(4),
      ),
      Paint()..color = DriverTheme.vibrantMint,
    );
    canvas.drawRRect(
      markerRect,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );
  }

  Offset _pointAlongRoute(Offset a, Offset b, Offset c, double t) {
    if (t < 0.7) {
      final localT = t / 0.7;
      return Offset.lerp(a, b, localT)!;
    }
    final localT = (t - 0.7) / 0.3;
    return Offset.lerp(b, c, localT)!;
  }

  @override
  bool shouldRepaint(covariant _AutoNavigationMapPainter oldDelegate) {
    return oldDelegate.progress != progress ||
        oldDelegate.destinationTag != destinationTag;
  }
}
