import 'package:flutter/material.dart';

class KidTBrandHeader extends StatelessWidget {
  const KidTBrandHeader({
    super.key,
    required this.title,
    this.subtitle = 'Safe Auto Ride. Peace of Mind.',
    this.trailing,
  });

  final String title;
  final String subtitle;
  final Widget? trailing;

  static const Color brandBlue = Color(0xFF1056A3);
  static const Color brandGreen = Color(0xFF0F6A3B);
  static const Color brandTeal = Color(0xFF0D9488);
  static const Color surfaceCanvas = Color(0xFFF4F7FB);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      decoration: const BoxDecoration(
        color: brandBlue,
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(20)),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: brandGreen,
              borderRadius: BorderRadius.circular(10),
            ),
            alignment: Alignment.center,
            child: const Text(
              'T',
              style: TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: 22,
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                    fontSize: 17,
                  ),
                ),
                Text(
                  subtitle,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.85),
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
          if (trailing != null) trailing!,
        ],
      ),
    );
  }
}
