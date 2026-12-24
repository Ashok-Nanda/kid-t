import 'package:flutter/material.dart';

/// Immutable semantic color palette for Kid T Auto Driver App.
/// To switch or create a new theme, add a preset below and point
/// [DriverTheme.active] to it — every screen & button updates from one place.
class DriverColorPalette {
  const DriverColorPalette({
    required this.brightness,
    required this.canvas,
    required this.surface,
    required this.surfaceElevated,
    required this.border,
    required this.headerStart,
    required this.headerEnd,
    required this.headerSubtitle,
    required this.primary,
    required this.onPrimary,
    required this.primarySoft,
    required this.primarySoftBorder,
    required this.primarySoftText,
    required this.secondary,
    required this.onSecondary,
    required this.textPrimary,
    required this.textSecondary,
    required this.textMuted,
    required this.success,
    required this.danger,
    required this.dangerDeep,
    required this.dangerSurface,
    required this.dangerBorder,
    required this.warningSurface,
    required this.warningBorder,
    required this.warningText,
  });

  final Brightness brightness;
  final Color canvas;
  final Color surface;
  final Color surfaceElevated;
  final Color border;
  final Color headerStart;
  final Color headerEnd;
  final Color headerSubtitle;
  final Color primary;
  final Color onPrimary;
  final Color primarySoft;
  final Color primarySoftBorder;
  final Color primarySoftText;
  final Color secondary;
  final Color onSecondary;
  final Color textPrimary;
  final Color textSecondary;
  final Color textMuted;
  final Color success;
  final Color danger;
  final Color dangerDeep;
  final Color dangerSurface;
  final Color dangerBorder;
  final Color warningSurface;
  final Color warningBorder;
  final Color warningText;
}

/// Centralized Kid T Auto Driver Theme.
/// Change [active] here to restyle the entire app in one line.
class DriverTheme {
  DriverTheme._();

  /// Preset 1: Auto-Rickshaw Yellow / Black / White (Active)
  /// Rules: Yellow BG -> Black text, Black BG -> Yellow text, White BG -> Black text
  static const DriverColorPalette darkYellowBlack = DriverColorPalette(
    brightness: Brightness.light,
    canvas: Color(0xFFF8F9FA),
    surface: Color(0xFFFFFFFF),
    surfaceElevated: Color(0xFFF3F4F6),
    border: Color(0xFFE5E7EB),
    headerStart: Color(0xFF111216),
    headerEnd: Color(0xFF1F2128),
    headerSubtitle: Color(0xFFFACC15),
    primary: Color(0xFFFACC15),
    onPrimary: Color(0xFF0A0A0C),
    primarySoft: Color(0xFFFEF08A),
    primarySoftBorder: Color(0xFFEAB308),
    primarySoftText: Color(0xFF0A0A0C),
    secondary: Color(0xFF111216),
    onSecondary: Color(0xFFFACC15),
    textPrimary: Color(0xFF0A0A0C),
    textSecondary: Color(0xFF1F2937),
    textMuted: Color(0xFF4B5563),
    success: Color(0xFF16A34A),
    danger: Color(0xFFEF4444),
    dangerDeep: Color(0xFFDC2626),
    dangerSurface: Color(0xFFFEE2E2),
    dangerBorder: Color(0xFFFECACA),
    warningSurface: Color(0xFFFEF08A),
    warningBorder: Color(0xFFEAB308),
    warningText: Color(0xFF0A0A0C),
  );

  /// Preset 2: Navi Deep Plum & Mint (Light)
  static const DriverColorPalette naviPlumMint = DriverColorPalette(
    brightness: Brightness.light,
    canvas: Color(0xFFF9FAFB),
    surface: Color(0xFFFFFFFF),
    surfaceElevated: Color(0xFFFAF7FD),
    border: Color(0xFFE5E7EB),
    headerStart: Color(0xFF26043A),
    headerEnd: Color(0xFF3E1461),
    headerSubtitle: Color(0xFFE9D5FF),
    primary: Color(0xFF00C853),
    onPrimary: Color(0xFFFFFFFF),
    primarySoft: Color(0xFFE6FBF0),
    primarySoftBorder: Color(0xFFA7F3D0),
    primarySoftText: Color(0xFF065F46),
    secondary: Color(0xFF26043A),
    onSecondary: Color(0xFFFFFFFF),
    textPrimary: Color(0xFF111827),
    textSecondary: Color(0xFF374151),
    textMuted: Color(0xFF6B7280),
    success: Color(0xFF00C853),
    danger: Color(0xFFEF4444),
    dangerDeep: Color(0xFFDC2626),
    dangerSurface: Color(0xFFFEE2E2),
    dangerBorder: Color(0xFFFECACA),
    warningSurface: Color(0xFFFEF3C7),
    warningBorder: Color(0xFFF59E0B),
    warningText: Color(0xFF92400E),
  );

  /// Switch this single line to change the entire Driver App theme.
  static const DriverColorPalette active = darkYellowBlack;

  // Semantic Accessors (use these in new & updated UI code)
  static Brightness get brightness => active.brightness;
  static Color get canvas => active.canvas;
  static Color get surface => active.surface;
  static Color get cardWhite => active.surface;
  static Color get cardElevated => active.surfaceElevated;
  static Color get cardBorder => active.border;
  static Color get headerStart => active.headerStart;
  static Color get headerEnd => active.headerEnd;
  static Color get headerSubtitle => active.headerSubtitle;
  static Color get primary => active.primary;
  static Color get onPrimary => active.onPrimary;
  static Color get primarySoft => active.primarySoft;
  static Color get primarySoftBorder => active.primarySoftBorder;
  static Color get primarySoftText => active.primarySoftText;
  static Color get secondary => active.secondary;
  static Color get onSecondary => active.onSecondary;
  static Color get inkDark => active.textPrimary;
  static Color get inkBody => active.textSecondary;
  static Color get inkMuted => active.textMuted;
  static Color get liveGreen => active.success;
  static Color get alertRed => active.danger;
  static Color get alertRedDeep => active.dangerDeep;
  static Color get alertRedSurface => active.dangerSurface;
  static Color get alertRedBorder => active.dangerBorder;
  static Color get demoAmber => active.warningSurface;
  static Color get demoAmberBorder => active.warningBorder;
  static Color get demoAmberText => active.warningText;

  // Backward-compatible aliases pointing to semantic tokens
  static Color get deepPlum => active.headerStart;
  static Color get deepPlumAccent => active.headerEnd;
  static Color get softLavender => active.primarySoft;
  static Color get lavenderBorder => active.primarySoftBorder;
  static Color get vibrantMint => active.primary;
  static Color get autoYellow => active.primary;
  static Color get emerald => active.secondary;
  static Color get mintDark => active.primarySoftText;
  static Color get softMint => active.primarySoft;
  static Color get mintBorder => active.primarySoftBorder;

  static const OutlinedBorder pillShape = StadiumBorder();

  static List<BoxShadow> get cardShadow => [
        BoxShadow(
          color: active.brightness == Brightness.dark
              ? const Color(0x44000000)
              : const Color(0x0A111827),
          blurRadius: 12,
          offset: const Offset(0, 4),
        ),
      ];

  static BoxDecoration cardDecoration({
    Color? color,
    Color? borderColor,
    double radius = 18,
  }) {
    return BoxDecoration(
      color: color ?? surface,
      borderRadius: BorderRadius.circular(radius),
      border: Border.all(color: borderColor ?? cardBorder, width: 1),
      boxShadow: cardShadow,
    );
  }

  /// Centralized Material 3 ThemeData built directly from [active].
  static ThemeData buildThemeData() {
    return ThemeData(
      brightness: brightness,
      colorScheme: ColorScheme.fromSeed(
        seedColor: primary,
        brightness: brightness,
        primary: primary,
        onPrimary: onPrimary,
        secondary: secondary,
        onSecondary: onSecondary,
        surface: surface,
      ),
      scaffoldBackgroundColor: canvas,
      dialogTheme: DialogThemeData(
        backgroundColor: surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(22),
          side: BorderSide(color: cardBorder),
        ),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: cardElevated,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: cardBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: cardBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: primary, width: 1.5),
        ),
      ),
      cardTheme: CardThemeData(
        color: surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: cardBorder),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: primary,
          foregroundColor: onPrimary,
          shape: pillShape,
          textStyle: const TextStyle(fontWeight: FontWeight.w800),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: inkDark,
          side: BorderSide(color: cardBorder),
          shape: pillShape,
          textStyle: const TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: surface,
        surfaceTintColor: Colors.transparent,
        elevation: 8,
        indicatorColor: primary,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 11,
            fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
            color: selected ? inkDark : inkMuted,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return IconThemeData(
            color: selected ? onPrimary : inkMuted,
          );
        }),
      ),
      useMaterial3: true,
    );
  }
}
