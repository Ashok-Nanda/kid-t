import 'package:flutter/material.dart';

/// Navi-inspired Kid T Parent Theme — Trust. Track. Transparency.
/// Deep Plum primary (#26043A), Vibrant Mint Green (#00C853 / #10B981),
/// Soft Mint icon circles (#E6FBF0), Soft Lavender referral highlights (#F3E8FF),
/// Gold Coin points accent (#F59E0B / #FACC15), and crisp white cards (#FFFFFF)
/// with #E5E7EB hairline borders and stadium/pill CTAs.
class ParentTheme {
  static const String brandTagline = 'Trust. Track. Transparency.';

  // Core Navi Theme tokens
  static const Color deepPlum = Color(0xFF26043A);
  static const Color deepPlumDark = Color(0xFF1A0229);
  static const Color deepPlumSoft = Color(0xFF3E1159);
  static const Color vibrantMint = Color(0xFF00C853);
  static const Color emeraldMint = Color(0xFF10B981);
  static const Color mintCircleBg = Color(0xFFE6FBF0);
  static const Color mintBorder = Color(0xFFBBF7D0);
  static const Color softLavender = Color(0xFFF3E8FF);
  static const Color lavenderBorder = Color(0xFFE9D5FF);
  static const Color goldCoin = Color(0xFFF59E0B);
  static const Color goldCoinLight = Color(0xFFFACC15);
  static const Color softGoldBg = Color(0xFFFEF9C3);
  static const Color goldText = Color(0xFF92400E);

  // Backwards-compatible aliases mapped to Navi tokens across all screens
  static const Color primaryBlue = deepPlum;
  static const Color primaryBlueDark = deepPlumDark;
  static const Color primaryGreen = vibrantMint;
  static const Color surfaceCanvas = Color(0xFFF8F9FB);
  static const Color cardBorder = Color(0xFFE5E7EB);
  static const Color textPrimary = Color(0xFF111827);
  static const Color textSecondary = Color(0xFF4B5563);
  static const Color textMuted = Color(0xFF6B7280);

  // Soft surface tints & pill badge tokens
  static const Color softBlueBg = softLavender;
  static const Color softGreenBg = mintCircleBg;
  static const Color pillGreenText = Color(0xFF047857);
  static const Color mintStripBg = mintCircleBg;
  static const Color mintStripBorder = mintBorder;
  static const Color softAmberBg = Color(0xFFFEF3C7);
  static const Color amberText = Color(0xFF92400E);
  static const Color softRedBg = Color(0xFFFEE2E2);
  static const Color redText = Color(0xFF991B1B);
  static const Color softIndigoBg = softLavender;
  static const Color indigoText = deepPlum;

  static const List<BoxShadow> cardShadow = [
    BoxShadow(
      color: Color(0x0D111827),
      blurRadius: 14,
      offset: Offset(0, 5),
    ),
    BoxShadow(
      color: Color(0x05111827),
      blurRadius: 3,
      offset: Offset(0, 1),
    ),
  ];

  static BoxDecoration cardDecoration({
    Color color = Colors.white,
    Color borderColor = cardBorder,
    double borderWidth = 1,
    double radius = 18,
  }) {
    return BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(radius),
      border: Border.all(color: borderColor, width: borderWidth),
      boxShadow: cardShadow,
    );
  }

  static ThemeData buildTheme() {
    return ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: deepPlum,
        primary: deepPlum,
        secondary: vibrantMint,
        surface: Colors.white,
      ),
      scaffoldBackgroundColor: surfaceCanvas,
      useMaterial3: true,
      appBarTheme: const AppBarTheme(
        backgroundColor: deepPlum,
        foregroundColor: Colors.white,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          color: Colors.white,
          fontSize: 18,
          fontWeight: FontWeight.w700,
          letterSpacing: -0.2,
        ),
      ),
      cardTheme: CardThemeData(
        color: Colors.white,
        elevation: 0.8,
        shadowColor: const Color(0x14111827),
        surfaceTintColor: Colors.transparent,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: cardBorder),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: const Color(0xFFF3F4F6),
        selectedColor: deepPlum,
        disabledColor: const Color(0xFFF3F4F6),
        labelStyle: const TextStyle(
          fontSize: 12.5,
          fontWeight: FontWeight.w600,
          color: textSecondary,
        ),
        secondaryLabelStyle: const TextStyle(
          fontSize: 12.5,
          fontWeight: FontWeight.w700,
          color: Colors.white,
        ),
        checkmarkColor: Colors.white,
        showCheckmark: false,
        shape: const StadiumBorder(),
        side: BorderSide.none,
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: Colors.white,
        elevation: 8,
        shadowColor: const Color(0x14111827),
        surfaceTintColor: Colors.transparent,
        indicatorColor: mintCircleBg,
        height: 68,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 11.5,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            color: selected ? deepPlum : textMuted,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(
            color: selected ? vibrantMint : textMuted,
            size: 23,
          );
        }),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: cardBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: cardBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: deepPlum, width: 1.6),
        ),
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: deepPlum,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          shape: const StadiumBorder(),
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: deepPlum,
          side: const BorderSide(color: cardBorder),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
          shape: const StadiumBorder(),
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
        ),
      ),
    );
  }
}

/// Kid T Vibrant Mint rounded emblem badge matching the Navi-themed header mark.
class KidTEmblemBadge extends StatelessWidget {
  const KidTEmblemBadge({
    super.key,
    this.size = 42,
  });

  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [ParentTheme.vibrantMint, ParentTheme.emeraldMint],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(size * 0.30),
        boxShadow: const [
          BoxShadow(
            color: Color(0x28000000),
            blurRadius: 8,
            offset: Offset(0, 3),
          ),
        ],
      ),
      child: Icon(
        Icons.accessibility_new_rounded,
        color: Colors.white,
        size: size * 0.64,
      ),
    );
  }
}

/// Navi-style Gold Coin points balance pill for the top bar & Refer & Earn screen.
class GoldCoinPointsPill extends StatelessWidget {
  const GoldCoinPointsPill({
    super.key,
    required this.points,
    this.onTap,
    this.compact = false,
  });

  final int points;
  final VoidCallback? onTap;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final pill = Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 10 : 12,
        vertical: compact ? 5 : 7,
      ),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(
          color: ParentTheme.goldCoinLight.withValues(alpha: 0.65),
          width: 1.2,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: compact ? 20 : 22,
            height: compact ? 20 : 22,
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [ParentTheme.goldCoinLight, ParentTheme.goldCoin],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              shape: BoxShape.circle,
            ),
            child: Icon(
              Icons.monetization_on_rounded,
              color: ParentTheme.deepPlum,
              size: compact ? 13 : 14,
            ),
          ),
          const SizedBox(width: 6),
          Text(
            '$points',
            style: TextStyle(
              color: Colors.white,
              fontSize: compact ? 13 : 14,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.2,
            ),
          ),
          if (!compact) ...[
            const SizedBox(width: 3),
            const Text(
              'pts',
              style: TextStyle(
                color: Color(0xFFFDE68A),
                fontSize: 11,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ],
      ),
    );

    if (onTap == null) return pill;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: pill,
      ),
    );
  }
}

/// Smooth downward-curving Deep Plum header surface for Home & Profile tabs.
class CurvedBlueBanner extends StatelessWidget {
  const CurvedBlueBanner({
    super.key,
    required this.height,
    this.curveDepth = 28,
    this.child,
  });

  final double height;
  final double curveDepth;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    return ClipPath(
      clipper: _BottomArcClipper(curveDepth: curveDepth),
      child: Container(
        width: double.infinity,
        height: height,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [ParentTheme.deepPlum, ParentTheme.deepPlumDark],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: child,
      ),
    );
  }
}

class _BottomArcClipper extends CustomClipper<Path> {
  const _BottomArcClipper({required this.curveDepth});

  final double curveDepth;

  @override
  Path getClip(Size size) {
    final path = Path()
      ..lineTo(0, size.height - curveDepth)
      ..quadraticBezierTo(
        size.width / 2,
        size.height + curveDepth * 0.45,
        size.width,
        size.height - curveDepth,
      )
      ..lineTo(size.width, 0)
      ..close();
    return path;
  }

  @override
  bool shouldReclip(covariant _BottomArcClipper oldClipper) {
    return oldClipper.curveDepth != curveDepth;
  }
}

/// Crisp white rounded-18 surface card with #E5E7EB hairline border.
class ParentSurfaceCard extends StatelessWidget {
  const ParentSurfaceCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.color = Colors.white,
    this.borderColor = ParentTheme.cardBorder,
    this.borderWidth = 1,
    this.onTap,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color color;
  final Color borderColor;
  final double borderWidth;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: ParentTheme.cardDecoration(
        color: color,
        borderColor: borderColor,
        borderWidth: borderWidth,
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(18),
        child: onTap != null
            ? InkWell(
                onTap: onTap,
                borderRadius: BorderRadius.circular(18),
                child: Padding(padding: padding, child: child),
              )
            : Padding(padding: padding, child: child),
      ),
    );
  }
}

/// Persistent subtle banner shown whenever Simulated Demo Mode is active.
class SimulatedDemoBanner extends StatelessWidget {
  const SimulatedDemoBanner({
    super.key,
    this.onExitDemo,
  });

  final VoidCallback? onExitDemo;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
      decoration: const BoxDecoration(
        color: ParentTheme.softAmberBg,
        border: Border(
          bottom: BorderSide(color: Color(0xFFFDE68A)),
        ),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.science_outlined,
            size: 16,
            color: ParentTheme.amberText,
          ),
          const SizedBox(width: 8),
          const Expanded(
            child: Text(
              'Simulated Demo Mode — Synthetic rides & GPS (not live)',
              style: TextStyle(
                color: ParentTheme.amberText,
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          if (onExitDemo != null)
            TextButton(
              onPressed: onExitDemo,
              style: TextButton.styleFrom(
                foregroundColor: ParentTheme.amberText,
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                minimumSize: const Size(0, 28),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              child: const Text(
                'Exit',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
              ),
            ),
        ],
      ),
    );
  }
}

class SectionHeader extends StatelessWidget {
  const SectionHeader({
    super.key,
    required this.title,
    this.trailing,
  });

  final String title;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Expanded(
          child: Text(
            title,
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w800,
              letterSpacing: -0.2,
              color: ParentTheme.textPrimary,
            ),
          ),
        ),
        if (trailing != null) trailing!,
      ],
    );
  }
}

class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.label,
    this.backgroundColor = ParentTheme.mintCircleBg,
    this.textColor = ParentTheme.pillGreenText,
    this.icon,
  });

  final String label;
  final Color backgroundColor;
  final Color textColor;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 13, color: textColor),
            const SizedBox(width: 5),
          ],
          Text(
            label,
            style: TextStyle(
              color: textColor,
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class EmptyStateCard extends StatelessWidget {
  const EmptyStateCard({
    super.key,
    required this.icon,
    required this.title,
    required this.message,
    this.actionLabel,
    this.onAction,
  });

  final IconData icon;
  final String title;
  final String message;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    return ParentSurfaceCard(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          CircleAvatar(
            radius: 28,
            backgroundColor: ParentTheme.mintCircleBg,
            child: Icon(icon, color: ParentTheme.deepPlum, size: 28),
          ),
          const SizedBox(height: 12),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              color: ParentTheme.textPrimary,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 13,
              color: ParentTheme.textMuted,
            ),
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 14),
            FilledButton(
              onPressed: onAction,
              child: Text(actionLabel!),
            ),
          ],
        ],
      ),
    );
  }
}
