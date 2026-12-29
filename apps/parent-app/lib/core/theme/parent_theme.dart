import 'package:flutter/material.dart';

/// Kid-T Parent App Design System — 90 / 9 / 1 Editorial Craft.
///
/// - 90% Warm Alabaster Canvas (#F7F7F5) & Pure White Surfaces (#FFFFFF)
///   separated by crisp 1px hairlines (#E8E8E4), never heavy drop-shadow soup.
/// - 9% Ink & Charcoal hierarchy (#111315, #5C626B, #8C939D).
/// - 1% Signature Deep Plum (#26043A) brand accent + minimal semantic dots.
class ParentTheme {
  static const String brandTagline = 'Trust. Track. Transparency.';

  // Strict 4-Color Brand Palette: Purple, Green, Black, White
  static const Color canvas = Color(0xFFF8F8FA);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color surfaceMuted = Color(0xFFF2F2F5);
  static const Color border = Color(0xFFE5E7EB);

  static const Color ink = Color(0xFF111315); // Black
  static const Color inkSecondary = Color(0xFF4B5563);
  static const Color inkMuted = Color(0xFF6B7280);

  static const Color deepPlum = Color(0xFF26043A); // Purple
  static const Color deepPlumDark = Color(0xFF1A0229);
  static const Color deepPlumSoft = Color(0xFF3E1159);
  static const Color brandTint = Color(0xFFF3ECFA);

  static const Color charcoalBlack = ink;
  static const Color autoYellow = deepPlum;
  static const Color autoYellowLight = brandTint;

  // Green accent (live, progress, confirmed) + Purple/Black semantic states
  static const Color positive = Color(0xFF16A34A); // Green
  static const Color warning = deepPlum;
  static const Color danger = Color(0xFFDC2626); // Alert red for badges/errors

  // Backwards-compatible token aliases mapped strictly to Purple / Green / Black / White
  static const Color vibrantMint = positive;
  static const Color emeraldMint = positive;
  static const Color mintCircleBg = Color(0xFFECFDF3);
  static const Color mintBorder = Color(0xFFBBF7D0);
  static const Color softLavender = brandTint;
  static const Color lavenderBorder = Color(0xFFE2D4F0);
  static const Color goldCoin = positive;
  static const Color goldCoinLight = Color(0xFFDCFCE7);
  static const Color softGoldBg = Color(0xFFECFDF3);
  static const Color goldText = Color(0xFF15803D);

  static const Color primaryBlue = deepPlum;
  static const Color primaryBlueDark = deepPlumDark;
  static const Color primaryGreen = positive;
  static const Color surfaceCanvas = canvas;
  static const Color cardBorder = border;
  static const Color textPrimary = ink;
  static const Color textSecondary = inkSecondary;
  static const Color textMuted = inkMuted;

  static const Color softBlueBg = brandTint;
  static const Color softGreenBg = Color(0xFFECFDF3);
  static const Color pillGreenText = Color(0xFF15803D);
  static const Color mintStripBg = Color(0xFFECFDF3);
  static const Color mintStripBorder = Color(0xFFBBF7D0);
  static const Color softAmberBg = brandTint;
  static const Color amberText = deepPlum;
  static const Color softRedBg = surfaceMuted;
  static const Color redText = ink;
  static const Color softIndigoBg = brandTint;
  static const Color indigoText = deepPlum;

  static const List<BoxShadow> cardShadow = [];

  static const List<BoxShadow> floatingShadow = [
    BoxShadow(
      color: Color(0x14111315),
      blurRadius: 20,
      offset: Offset(0, 6),
    ),
  ];

  static const String fontFamily = 'Plus Jakarta Sans';
  static const List<String> fontFallback = [
    'Inter',
    'SF Pro Display',
    '-apple-system',
    'Roboto',
  ];

  // Standardized Mobile Typography System (4px spatial grid, min 12px)
  static const TextStyle promoDisplayStyle = TextStyle(
    fontFamily: fontFamily,
    fontFamilyFallback: fontFallback,
    fontSize: 30,
    fontWeight: FontWeight.w800,
    letterSpacing: -0.7,
    height: 1.1,
    color: ink,
  );

  static const TextStyle displayStyle = TextStyle(
    fontFamily: fontFamily,
    fontFamilyFallback: fontFallback,
    fontSize: 24,
    fontWeight: FontWeight.w700,
    letterSpacing: -0.5,
    height: 1.2,
    color: ink,
  );

  static const TextStyle headlineStyle = TextStyle(
    fontFamily: fontFamily,
    fontFamilyFallback: fontFallback,
    fontSize: 20,
    fontWeight: FontWeight.w700,
    letterSpacing: -0.35,
    height: 1.25,
    color: ink,
  );

  static const TextStyle titleStyle = TextStyle(
    fontFamily: fontFamily,
    fontFamilyFallback: fontFallback,
    fontSize: 18,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.25,
    height: 1.25,
    color: ink,
  );

  static const TextStyle cardTitleStyle = TextStyle(
    fontFamily: fontFamily,
    fontFamilyFallback: fontFallback,
    fontSize: 16,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.15,
    height: 1.3,
    color: ink,
  );

  static const TextStyle bodyStyle = TextStyle(
    fontFamily: fontFamily,
    fontFamilyFallback: fontFallback,
    fontSize: 15,
    fontWeight: FontWeight.w500,
    letterSpacing: -0.05,
    height: 1.4,
    color: ink,
  );

  static const TextStyle inputLabelStyle = TextStyle(
    fontFamily: fontFamily,
    fontFamilyFallback: fontFallback,
    fontSize: 14,
    fontWeight: FontWeight.w500,
    height: 1.3,
    color: ink,
  );

  static const TextStyle subheadStyle = TextStyle(
    fontFamily: fontFamily,
    fontFamilyFallback: fontFallback,
    fontSize: 13.5,
    fontWeight: FontWeight.w400,
    height: 1.4,
    color: inkSecondary,
  );

  static const TextStyle captionStyle = TextStyle(
    fontFamily: fontFamily,
    fontFamilyFallback: fontFallback,
    fontSize: 12,
    fontWeight: FontWeight.w500,
    letterSpacing: 0.1,
    height: 1.3,
    color: inkMuted,
  );

  // 4px-based spacing tokens
  static const double space4 = 4;
  static const double space8 = 8;
  static const double space12 = 12;
  static const double space16 = 16;
  static const double space20 = 20;
  static const double space24 = 24;
  static const double space32 = 32;

  static const List<FontFeature> tabularFigures = [
    FontFeature.tabularFigures(),
  ];

  static BoxDecoration cardDecoration({
    Color color = surface,
    Color borderColor = border,
    double borderWidth = 1,
    double radius = 18,
  }) {
    return BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(radius),
      border: Border.all(color: borderColor, width: borderWidth),
    );
  }

  static ThemeData buildTheme() {
    return ThemeData(
      fontFamily: fontFamily,
      fontFamilyFallback: fontFallback,
      colorScheme: ColorScheme.fromSeed(
        seedColor: deepPlum,
        primary: deepPlum,
        secondary: ink,
        surface: surface,
      ),
      scaffoldBackgroundColor: canvas,
      useMaterial3: true,
      textTheme: const TextTheme(
        displaySmall: displayStyle,
        headlineSmall: headlineStyle,
        titleLarge: titleStyle,
        titleMedium: bodyStyle,
        bodyLarge: bodyStyle,
        bodyMedium: subheadStyle,
        labelMedium: captionStyle,
      ),
      dividerTheme: const DividerThemeData(
        color: border,
        thickness: 1,
        space: 1,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: canvas,
        foregroundColor: ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          color: ink,
          fontSize: 18,
          fontWeight: FontWeight.w700,
          letterSpacing: -0.3,
        ),
      ),
      cardTheme: CardThemeData(
        color: surface,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: border),
        ),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: surfaceMuted,
        selectedColor: ink,
        disabledColor: surfaceMuted,
        labelStyle: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w600,
          color: ink,
        ),
        secondaryLabelStyle: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w600,
          color: Colors.white,
        ),
        checkmarkColor: Colors.white,
        showCheckmark: false,
        shape: const StadiumBorder(),
        side: BorderSide.none,
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: surface,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        indicatorColor: Colors.transparent,
        height: 64,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 11,
            fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            color: selected ? ink : inkMuted,
            letterSpacing: -0.1,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(
            color: selected ? deepPlum : inkMuted,
            size: 22,
          );
        }),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: surface,
        hintStyle: const TextStyle(color: inkMuted, fontSize: 15),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: border),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: const BorderSide(color: ink, width: 1.5),
        ),
        contentPadding:
            const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: deepPlum,
          foregroundColor: Colors.white,
          elevation: 0,
          minimumSize: const Size(0, 50),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w800,
            fontSize: 15,
            letterSpacing: -0.1,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: ink,
          backgroundColor: surface,
          side: const BorderSide(color: border),
          minimumSize: const Size(0, 50),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: const TextStyle(
            fontWeight: FontWeight.w700,
            fontSize: 14.5,
            letterSpacing: -0.1,
          ),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: ink,
        contentTextStyle: const TextStyle(
          color: Colors.white,
          fontSize: 13.5,
          fontWeight: FontWeight.w500,
        ),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
        ),
      ),
    );
  }
}

/// Editorial top header with 20px horizontal gutter, zero background fill.
class EditorialHeader extends StatelessWidget {
  const EditorialHeader({
    super.key,
    required this.title,
    this.titleKey,
    this.subtitle,
    this.leading,
    this.trailing,
  });

  final String title;
  final Key? titleKey;
  final String? subtitle;
  final Widget? leading;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 16, 16, 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          if (leading != null) ...[
            leading!,
            const SizedBox(width: 8),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  key: titleKey,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: ParentTheme.displayStyle,
                ),
                if (subtitle != null && subtitle!.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle!,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: ParentTheme.subheadStyle,
                  ),
                ],
              ],
            ),
          ),
          if (trailing != null) trailing!,
        ],
      ),
    );
  }
}

/// High-contrast #111315 rounded hero card for primary status or renewal focus.
class HeroDarkCard extends StatelessWidget {
  const HeroDarkCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(22),
    this.onTap,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: ParentTheme.ink,
      borderRadius: BorderRadius.circular(24),
      child: onTap != null
          ? InkWell(
              onTap: onTap,
              borderRadius: BorderRadius.circular(24),
              child: Padding(padding: padding, child: child),
            )
          : Padding(padding: padding, child: child),
    );
  }
}

/// Single white rounded container with 1px #E8E8E4 hairline border and inset
/// dividers between rows — prevents card-in-card soup.
class GroupedSection extends StatelessWidget {
  const GroupedSection({
    super.key,
    required this.children,
    this.dividerIndent = 52,
  });

  final List<Widget> children;
  final double dividerIndent;

  @override
  Widget build(BuildContext context) {
    final items = <Widget>[];
    for (var i = 0; i < children.length; i++) {
      items.add(children[i]);
      if (i < children.length - 1) {
        items.add(
          Divider(
            height: 1,
            thickness: 1,
            indent: dividerIndent,
            color: ParentTheme.border,
          ),
        );
      }
    }
    return Container(
      decoration: ParentTheme.cardDecoration(radius: 18),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: items,
      ),
    );
  }
}

/// Clean monochrome row inside a GroupedSection (no rainbow icon circles).
class MinimalRow extends StatelessWidget {
  const MinimalRow({
    super.key,
    required this.title,
    this.subtitle,
    this.icon,
    this.iconColor,
    this.trailingText,
    this.trailing,
    this.onTap,
    this.destructive = false,
  });

  final String title;
  final String? subtitle;
  final IconData? icon;
  final Color? iconColor;
  final String? trailingText;
  final Widget? trailing;
  final VoidCallback? onTap;
  final bool destructive;

  @override
  Widget build(BuildContext context) {
    final titleColor = destructive ? ParentTheme.danger : ParentTheme.ink;
    final resolvedIconColor =
        iconColor ?? (destructive ? ParentTheme.danger : ParentTheme.ink);

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 56),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Row(
              children: [
                if (icon != null) ...[
                  Icon(icon, size: 20, color: resolvedIconColor),
                  const SizedBox(width: 16),
                ],
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        title,
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          color: titleColor,
                          letterSpacing: -0.1,
                        ),
                      ),
                      if (subtitle != null && subtitle!.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(
                          subtitle!,
                          style: const TextStyle(
                            fontSize: 12.5,
                            color: ParentTheme.inkSecondary,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (trailingText != null) ...[
                  const SizedBox(width: 8),
                  Text(
                    trailingText!,
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                      color: ParentTheme.inkSecondary,
                    ),
                  ),
                ],
                if (trailing != null)
                  trailing!
                else if (onTap != null) ...[
                  const SizedBox(width: 4),
                  const Icon(
                    Icons.chevron_right_rounded,
                    size: 19,
                    color: ParentTheme.inkMuted,
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// 6px semantic dot + crisp medium text — replaces noisy StatusPill overload.
class SemanticDotLabel extends StatelessWidget {
  const SemanticDotLabel({
    super.key,
    required this.label,
    required this.color,
  });

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 7,
          height: 7,
          decoration: BoxDecoration(color: color, shape: BoxShape.circle),
        ),
        const SizedBox(width: 6),
        Text(
          label,
          style: TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
            color: color,
          ),
        ),
      ],
    );
  }
}

/// Minimal Kid-T emblem mark.
class KidTEmblemBadge extends StatelessWidget {
  const KidTEmblemBadge({
    super.key,
    this.size = 40,
  });

  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        color: ParentTheme.deepPlum,
        borderRadius: BorderRadius.circular(size * 0.30),
      ),
      child: Icon(
        Icons.directions_bus_rounded,
        color: Colors.white,
        size: size * 0.54,
      ),
    );
  }
}

/// Subtle neutral rewards pill (zero gold coin bloat).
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
        color: ParentTheme.surface,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: ParentTheme.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.card_giftcard_rounded,
            color: ParentTheme.ink,
            size: compact ? 14 : 15,
          ),
          const SizedBox(width: 5),
          Text(
            '$points',
            style: TextStyle(
              color: ParentTheme.ink,
              fontSize: compact ? 12.5 : 13.5,
              fontWeight: FontWeight.w700,
              fontFeatures: ParentTheme.tabularFigures,
            ),
          ),
          if (!compact) ...[
            const SizedBox(width: 3),
            const Text(
              'pts',
              style: TextStyle(
                color: ParentTheme.inkSecondary,
                fontSize: 11,
                fontWeight: FontWeight.w600,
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

/// Legacy banner kept for compatibility on onboarding/auth screens.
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
    return Container(
      width: double.infinity,
      height: height,
      color: ParentTheme.deepPlum,
      child: child,
    );
  }
}

/// Crisp white rounded-18 surface with 1px #E8E8E4 hairline border (zero shadow).
class ParentSurfaceCard extends StatelessWidget {
  const ParentSurfaceCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.color = ParentTheme.surface,
    this.borderColor = ParentTheme.border,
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
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 7),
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
            size: 15,
            color: ParentTheme.amberText,
          ),
          const SizedBox(width: 8),
          const Expanded(
            child: Text(
              'Demo Mode — Simulated rides & GPS',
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
            style: ParentTheme.titleStyle,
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
    this.backgroundColor = ParentTheme.surfaceMuted,
    this.textColor = ParentTheme.ink,
    this.icon,
  });

  final String label;
  final Color backgroundColor;
  final Color textColor;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(999),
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
              fontWeight: FontWeight.w600,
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
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 28),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: const BoxDecoration(
              color: ParentTheme.surfaceMuted,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: ParentTheme.ink, size: 22),
          ),
          const SizedBox(height: 14),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 15.5,
              fontWeight: FontWeight.w700,
              color: ParentTheme.ink,
              letterSpacing: -0.2,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            message,
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 13,
              color: ParentTheme.inkSecondary,
              height: 1.4,
            ),
          ),
          if (actionLabel != null && onAction != null) ...[
            const SizedBox(height: 18),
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
