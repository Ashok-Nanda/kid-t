import 'package:flutter/material.dart';

/// Kid T Auto Driver visual design tokens aligned with driver.png mockup.
class DriverTheme {
  DriverTheme._();

  static const Color cobaltBlue = Color(0xFF1056A3);
  static const Color cobaltDeep = Color(0xFF0A3E7A);
  static const Color cobaltSoft = Color(0xFFEBF4FF);
  static const Color cobaltBorder = Color(0xFFBFDBFE);

  static const Color emerald = Color(0xFF10B981);
  static const Color verifiedGreen = Color(0xFF16A34A);
  static const Color mintSurface = Color(0xFFDCFCE7);
  static const Color mintBorder = Color(0xFF86EFAC);

  static const Color alertRed = Color(0xFFEF4444);
  static const Color alertRedDeep = Color(0xFFDC2626);
  static const Color alertRedSurface = Color(0xFFFEE2E2);

  static const Color demoAmber = Color(0xFFFEF3C7);
  static const Color demoAmberBorder = Color(0xFFF59E0B);
  static const Color demoAmberText = Color(0xFF92400E);

  static const Color canvas = Color(0xFFF4F7FB);
  static const Color cardWhite = Colors.white;
  static const Color cardBorder = Color(0xFFE2E8F0);
  static const Color inkDark = Color(0xFF0F172A);
  static const Color inkBody = Color(0xFF334155);
  static const Color inkMuted = Color(0xFF64748B);

  static List<BoxShadow> get cardShadow => const [
        BoxShadow(
          color: Color(0x0D0F172A),
          blurRadius: 12,
          offset: Offset(0, 4),
        ),
      ];

  static BoxDecoration cardDecoration({
    Color color = cardWhite,
    Color borderColor = cardBorder,
    double radius = 18,
  }) {
    return BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(radius),
      border: Border.all(color: borderColor),
      boxShadow: cardShadow,
    );
  }
}
