import 'dart:async';

import 'package:flutter/material.dart';

import '../../../core/theme/parent_theme.dart';

/// 2-Minute Stop Arrival Countdown banner shown on both Home and Track screens
/// when the fixed daily auto driver is arriving within 2 minutes.
class StopArrivalCountdownCard extends StatefulWidget {
  const StopArrivalCountdownCard({
    super.key,
    required this.pickupLabel,
    required this.speedKmh,
    required this.isDemoMode,
    this.initialSeconds = 118,
    this.onTap,
  });

  final String pickupLabel;
  final int speedKmh;
  final bool isDemoMode;
  final int initialSeconds;
  final VoidCallback? onTap;

  @override
  State<StopArrivalCountdownCard> createState() =>
      _StopArrivalCountdownCardState();
}

class _StopArrivalCountdownCardState extends State<StopArrivalCountdownCard> {
  late int _remainingSeconds;
  Timer? _timer;

  int _normalizeSeconds(int raw) => raw.clamp(1, 120);

  @override
  void initState() {
    super.initState();
    _remainingSeconds = _normalizeSeconds(widget.initialSeconds);
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      if (_remainingSeconds <= 0) {
        timer.cancel();
        return;
      }
      setState(() => _remainingSeconds -= 1);
    });
  }

  @override
  void didUpdateWidget(covariant StopArrivalCountdownCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialSeconds != widget.initialSeconds) {
      final incoming = _normalizeSeconds(widget.initialSeconds);
      if ((incoming - _remainingSeconds).abs() > 10) {
        _remainingSeconds = incoming;
      }
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  String get _formattedCountdown {
    final mins = (_remainingSeconds ~/ 60).toString().padLeft(2, '0');
    final secs = (_remainingSeconds % 60).toString().padLeft(2, '0');
    return '$mins:$secs';
  }

  @override
  Widget build(BuildContext context) {
    final card = Container(
      key: const Key('card_two_min_countdown'),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [ParentTheme.deepPlum, ParentTheme.deepPlumSoft],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(18),
        boxShadow: ParentTheme.cardShadow,
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: ParentTheme.mintCircleBg,
              borderRadius: BorderRadius.circular(14),
            ),
            child: const Icon(
              Icons.timer_rounded,
              color: ParentTheme.vibrantMint,
              size: 26,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Auto arriving at your stop in ~$_formattedCountdown — Be ready!',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 13.5,
                    fontWeight: FontWeight.w800,
                    height: 1.25,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  widget.isDemoMode
                      ? 'Pickup stop: ${widget.pickupLabel} · Driving Speed: ${widget.speedKmh} km/h (Simulated)'
                      : 'Pickup stop: ${widget.pickupLabel} · Driving Speed: ${widget.speedKmh} km/h',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Color(0xFFE9D5FF),
                    fontSize: 11.5,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: ParentTheme.vibrantMint,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Text(
              _formattedCountdown,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 13,
                fontWeight: FontWeight.w900,
                fontFeatures: [FontFeature.tabularFigures()],
              ),
            ),
          ),
        ],
      ),
    );

    if (widget.onTap == null) return card;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: widget.onTap,
        borderRadius: BorderRadius.circular(18),
        child: card,
      ),
    );
  }
}
