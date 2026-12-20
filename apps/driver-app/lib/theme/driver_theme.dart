import 'package:flutter/material.dart';

/// Kid T Auto Driver visual design tokens aligned with the Navi Theme
/// (docs/design/mock-ups/Navi-template.pdf).
class DriverTheme {
  DriverTheme._();

  // Navi Core Brand Palette
  static const Color deepPlum = Color(0xFF26043A);
  static const Color deepPlumAccent = Color(0xFF3B0764);
  static const Color softLavender = Color(0xFFF3E8FF);
  static const Color lavenderBorder = Color(0xFFE9D5FF);
  static const Color headerSubtitle = Color(0xFFE9D5FF);

  // Navi Vibrant Mint & Soft Mint Palette
  static const Color vibrantMint = Color(0xFF00C853);
  static const Color emerald = Color(0xFF10B981);
  static const Color mintDark = Color(0xFF065F46);
  static const Color softMint = Color(0xFFE6FBF0);
  static const Color mintBorder = Color(0xFFA7F3D0);

  // Semantic Alert & Demo Mode Palette
  static const Color alertRed = Color(0xFFEF4444);
  static const Color alertRedDeep = Color(0xFFDC2626);
  static const Color alertRedSurface = Color(0xFFFEE2E2);
  static const Color alertRedBorder = Color(0xFFFECACA);

  static const Color demoAmber = Color(0xFFFEF3C7);
  static const Color demoAmberBorder = Color(0xFFF59E0B);
  static const Color demoAmberText = Color(0xFF92400E);

  // Crisp White Cards & Hairline Borders
  static const Color canvas = Color(0xFFF9FAFB);
  static const Color cardWhite = Color(0xFFFFFFFF);
  static const Color cardBorder = Color(0xFFE5E7EB);
  static const Color inkDark = Color(0xFF111827);
  static const Color inkBody = Color(0xFF374151);
  static const Color inkMuted = Color(0xFF6B7280);

  // Bold Rounded-Full Pill Shape
  static const OutlinedBorder pillShape = StadiumBorder();

  static List<BoxShadow> get cardShadow => const [
        BoxShadow(
          color: Color(0x0A111827),
          blurRadius: 10,
          offset: Offset(0, 3),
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
      border: Border.all(color: borderColor, width: 1),
      boxShadow: cardShadow,
    );
  }
}
