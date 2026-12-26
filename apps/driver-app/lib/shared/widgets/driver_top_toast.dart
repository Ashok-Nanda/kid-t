import 'dart:async';

import 'package:flutter/material.dart';

import '../../core/theme/driver_theme.dart';

class DriverTopToastController {
  OverlayEntry? _entry;
  Timer? _timer;

  void show(
    BuildContext context,
    String message, {
    bool isError = false,
  }) {
    _timer?.cancel();
    _timer = null;
    _entry?.remove();
    _entry = null;
    final overlay = Overlay.maybeOf(context);
    if (overlay == null) return;

    late final OverlayEntry entry;
    entry = OverlayEntry(
      builder: (ctx) => Positioned(
        top: MediaQuery.of(ctx).padding.top + 10,
        left: 16,
        right: 16,
        child: Material(
          color: Colors.transparent,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
            decoration: BoxDecoration(
              color:
                  isError ? const Color(0xFF991B1B) : const Color(0xFF0F172A),
              borderRadius: BorderRadius.circular(14),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x33000000),
                  blurRadius: 12,
                  offset: Offset(0, 4),
                ),
              ],
            ),
            child: Row(
              children: [
                Icon(
                  isError
                      ? Icons.error_outline_rounded
                      : Icons.check_circle_rounded,
                  color: isError
                      ? const Color(0xFFFCA5A5)
                      : DriverTheme.vibrantMint,
                  size: 18,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    message,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    _entry = entry;
    overlay.insert(entry);

    _timer = Timer(const Duration(seconds: 3), () {
      if (_entry == entry) {
        entry.remove();
        _entry = null;
      }
    });
  }

  void dispose() {
    _timer?.cancel();
    _timer = null;
    _entry?.remove();
    _entry = null;
  }
}
