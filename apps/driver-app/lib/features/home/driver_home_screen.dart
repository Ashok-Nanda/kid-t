import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'package:mobile_scanner/mobile_scanner.dart' hide GeoPoint;
import '../../core/models/driver_models.dart';
import '../../core/services/route_location_service.dart';
import '../../core/theme/driver_theme.dart';
import 'driver_children_list_screen.dart';

/// Clean, route-first Home Screen for Kid T Auto Drivers:
/// - Pinned top header (Driver Avatar, Name, Auto No, Bell, On/Off Duty) stays fixed on scroll
/// - Minimal inline dark scanner collapses smoothly as you scroll up (no torch, zoom, upload, or referral overlay)
/// - Single compact summary row: Total Routes · Total Kids · Referrals
/// - Smart "Start Ride" button:
///   - If driver has only 1 route -> starts directly
///   - If driver has multiple routes -> prompts route selection sheet
/// - Once started -> shows stop-by-stop student list & sends parent route-started + ETA notifications
class DriverHomeTab extends StatefulWidget {
  const DriverHomeTab({
    super.key,
    required this.driverName,
    required this.autoRegistration,
    required this.notificationCount,
    required this.onDuty,
    required this.onToggleDuty,
    required this.onOpenAlerts,
    required this.onOpenProfile,
    required this.onOpenReferrals,
    this.onOpenRideHistory,
    this.promotions = const [],
    required this.demoMode,
    required this.routes,
    required this.activeRouteId,
    required this.activeDirection,
    required this.onStartRoute,
    required this.onEndRoute,
    required this.onToggleStudentStatus,
    this.onAddRoute,
    this.onDriverLocationUpdated,
    this.onSimulateEnterStopGeofence,
    this.onStudentIdScanned,
    this.newChildRequests = const [],
    this.onAcceptChildRequest,
    this.pendingConfirmationStudentIds = const {},
    this.todayTrips = const [],
    this.statusBanner,
    this.demoBanner,
    this.setupGuideBanner,
  });

  final String driverName;
  final String autoRegistration;
  final int notificationCount;
  final bool onDuty;
  final ValueChanged<bool> onToggleDuty;
  final VoidCallback onOpenAlerts;
  final VoidCallback onOpenProfile;
  final VoidCallback onOpenReferrals;
  final VoidCallback? onOpenRideHistory;
  final List<Map<String, dynamic>> promotions;
  final bool demoMode;
  final List<DriverRoute> routes;
  final String? activeRouteId;
  final RideDirection activeDirection;
  final void Function(DriverRoute route, RideDirection direction) onStartRoute;
  final VoidCallback onEndRoute;
  final void Function(String routeId, String stopId, String studentId)
      onToggleStudentStatus;
  final ValueChanged<DriverRoute>? onAddRoute;
  final ValueChanged<GeoPoint>? onDriverLocationUpdated;
  final void Function(DriverRouteStop stop)? onSimulateEnterStopGeofence;
  final ValueChanged<String>? onStudentIdScanned;
  final List<Map<String, String>> newChildRequests;
  final ValueChanged<String>? onAcceptChildRequest;
  final Set<String> pendingConfirmationStudentIds;
  final List<Map<String, dynamic>> todayTrips;
  final Widget? statusBanner;
  final Widget? demoBanner;
  final Widget? setupGuideBanner;

  @override
  State<DriverHomeTab> createState() => _DriverHomeTabState();
}

class _DriverHomeTabState extends State<DriverHomeTab> {
  final ScrollController _scrollController = ScrollController();
  double _collapseRatio =
      0.0; // 0 = hero expanded, 1 = hero hidden, header pinned
  MobileScannerController? _scannerCtrl;
  String? _lastScannedCode;
  DateTime? _lastScannedAt;

  static const double _toolbarHeight = 68.0;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_handleScroll);
    _syncScannerLifecycle();
  }

  @override
  void didUpdateWidget(covariant DriverHomeTab oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.activeRouteId != widget.activeRouteId) {
      _syncScannerLifecycle();
    }
  }

  void _syncScannerLifecycle() {
    final isMobile = !kIsWeb &&
        (defaultTargetPlatform == TargetPlatform.android ||
            defaultTargetPlatform == TargetPlatform.iOS);
    final shouldRun = widget.activeRouteId != null && isMobile;

    if (shouldRun && _scannerCtrl == null) {
      _scannerCtrl = MobileScannerController(
        detectionSpeed: DetectionSpeed.noDuplicates,
        facing: CameraFacing.back,
      );
    } else if (!shouldRun && _scannerCtrl != null) {
      _scannerCtrl!.dispose();
      _scannerCtrl = null;
    }
  }

  void _onBarcodeDetected(BarcodeCapture capture) {
    final raw = capture.barcodes.isNotEmpty
        ? capture.barcodes.first.rawValue?.trim()
        : null;
    if (raw == null || raw.isEmpty) return;

    final now = DateTime.now();
    if (_lastScannedCode == raw &&
        _lastScannedAt != null &&
        now.difference(_lastScannedAt!) < const Duration(seconds: 3)) {
      return;
    }
    _lastScannedCode = raw;
    _lastScannedAt = now;
    widget.onStudentIdScanned?.call(raw);
  }

  void _handleScroll() {
    final activeTrip = widget.activeRouteId != null;
    if (!activeTrip) {
      if (_collapseRatio != 0.0) setState(() => _collapseRatio = 0.0);
      return;
    }
    final dynamicHeight =
        (MediaQuery.of(context).size.height * 0.44).clamp(260.0, 440.0);
    final next = (_scrollController.offset / dynamicHeight).clamp(0.0, 1.0);
    if ((next - _collapseRatio).abs() > 0.02) {
      setState(() => _collapseRatio = next);
    }
  }

  @override
  void dispose() {
    _scannerCtrl?.dispose();
    _scrollController.removeListener(_handleScroll);
    _scrollController.dispose();
    super.dispose();
  }

  DriverRoute? get _activeRoute {
    final id = widget.activeRouteId;
    if (id == null) return null;
    for (final route in widget.routes) {
      if (route.id == id) return route;
    }
    return null;
  }

  int get _totalUniqueStudents {
    final seen = <String>{};
    for (final route in widget.routes) {
      for (final stop in route.stops) {
        for (final st in stop.students) {
          seen.add(st.childCode);
        }
      }
    }
    return seen.length;
  }

  RideDirection _selectedDirection = RideDirection.pickup;

  Future<void> _handleStartRideTap() async {
    if (widget.routes.isEmpty) {
      return;
    }

    // Step 1: Ask Pickup or Drop
    final direction = await showModalBottomSheet<RideDirection>(
      context: context,
      backgroundColor: DriverTheme.cardWhite,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 26),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: DriverTheme.cardBorder,
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              KidTLanguageScope.tr(context, 'start_ride'),
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w800,
                color: DriverTheme.inkDark,
              ),
            ),
            const SizedBox(height: 14),
            FilledButton.icon(
              key: const Key('sheet_pick_direction_pickup'),
              style: FilledButton.styleFrom(
                backgroundColor: DriverTheme.vibrantMint,
                foregroundColor: DriverTheme.onPrimary,
                minimumSize: const Size.fromHeight(50),
                shape: DriverTheme.pillShape,
              ),
              onPressed: () => Navigator.of(ctx).pop(RideDirection.pickup),
              icon: const Icon(Icons.arrow_upward_rounded),
              label: Text(
                KidTLanguageScope.tr(context, 'pickup'),
                style:
                    const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
              ),
            ),
            const SizedBox(height: 10),
            FilledButton.icon(
              key: const Key('sheet_pick_direction_drop'),
              style: FilledButton.styleFrom(
                backgroundColor: DriverTheme.secondary,
                foregroundColor: DriverTheme.onSecondary,
                minimumSize: const Size.fromHeight(50),
                shape: DriverTheme.pillShape,
              ),
              onPressed: () => Navigator.of(ctx).pop(RideDirection.drop),
              icon: const Icon(Icons.arrow_downward_rounded),
              label: Text(
                KidTLanguageScope.tr(context, 'drop'),
                style:
                    const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
              ),
            ),
          ],
        ),
      ),
    );
    if (direction == null || !mounted) return;
    setState(() => _selectedDirection = direction);

    // Only 1 route -> start directly without asking
    if (widget.routes.length == 1) {
      widget.onStartRoute(widget.routes.first, direction);
      return;
    }

    // Multiple routes -> ask which route to start (in Pickup or Drop reversed order)
    final isDrop = direction == RideDirection.drop;
    final selected = await showModalBottomSheet<DriverRoute>(
      context: context,
      backgroundColor: DriverTheme.cardWhite,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 26),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 42,
                height: 4,
                decoration: BoxDecoration(
                  color: DriverTheme.cardBorder,
                  borderRadius: BorderRadius.circular(999),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              isDrop
                  ? 'Select Drop Route (Reversed Stops)'
                  : 'Select Route to Start',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: DriverTheme.inkDark,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              isDrop
                  ? 'Stops will be reversed automatically. Parents get notified with ETA (50m radius).'
                  : 'ETA is calculated from your live location to the first stop (50m radius).',
              style: TextStyle(
                fontSize: 12,
                color: DriverTheme.inkMuted,
              ),
            ),
            const SizedBox(height: 16),
            ...widget.routes.map(
              (route) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: InkWell(
                  key: Key('select_route_${route.id}'),
                  borderRadius: BorderRadius.circular(18),
                  onTap: () => Navigator.of(ctx).pop(route),
                  child: Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: DriverTheme.cardElevated,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(
                        color: DriverTheme.vibrantMint.withValues(alpha: 0.25),
                      ),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 44,
                          height: 44,
                          decoration: BoxDecoration(
                            color: DriverTheme.softMint,
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            Icons.alt_route_rounded,
                            color: DriverTheme.inkDark,
                            size: 22,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                route.name,
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                  color: DriverTheme.inkDark,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${route.timeWindow} · ${route.stops.length} stops · ${route.totalStudents} kids',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: DriverTheme.inkMuted,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Icon(
                          Icons.play_circle_fill_rounded,
                          color: DriverTheme.vibrantMint,
                          size: 30,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );

    if (selected != null) {
      widget.onStartRoute(selected, _selectedDirection);
    }
  }

  String _initialsFor(String name) {
    final parts =
        name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return 'AD';
    if (parts.length == 1) return parts.first.substring(0, 1).toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final activeRoute = _activeRoute;
    final tripActive = activeRoute != null;
    final headerBgColor = tripActive
        ? Color.lerp(Colors.black26, DriverTheme.secondary, _collapseRatio)!
        : DriverTheme.headerStart;
    final scannerAreaHeight = tripActive
        ? (MediaQuery.of(context).size.height * 0.44).clamp(260.0, 440.0)
        : 0.0;
    final expandedHeight = _toolbarHeight + scannerAreaHeight;

    return CustomScrollView(
      controller: _scrollController,
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverAppBar(
          pinned: true,
          automaticallyImplyLeading: false,
          elevation: _collapseRatio > 0.85 ? 2 : 0,
          scrolledUnderElevation: 2,
          backgroundColor: headerBgColor,
          surfaceTintColor: Colors.transparent,
          toolbarHeight: _toolbarHeight,
          collapsedHeight: _toolbarHeight,
          expandedHeight: expandedHeight,
          shape: null,
          titleSpacing: 0,
          title: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: _buildFixedTopBar(tripActive: tripActive),
          ),
          flexibleSpace: tripActive
              ? FlexibleSpaceBar(
                  collapseMode: CollapseMode.pin,
                  background: _buildFullBleedCameraScanner(),
                )
              : null,
        ),
        if (widget.demoBanner != null)
          SliverToBoxAdapter(child: widget.demoBanner!),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
          sliver: SliverList(
            delegate: SliverChildListDelegate([
              if (activeRoute == null) ...[
                // 1. Primary Above-the-Fold Route-First Start Ride Hero Card
                _buildRouteFirstStartCard(),
                const SizedBox(height: 14),

                // 2. Compact Quick Actions (no Start Ride duplicate)
                _buildQuickActionRow(),
                const SizedBox(height: 16),

                // 3. New Child Requests (prioritized when pending)
                if (widget.newChildRequests.isNotEmpty) ...[
                  _buildNewChildRequestsSection(),
                  const SizedBox(height: 16),
                ],

                // 4. Today's Trips Timeline
                _buildTodayTripsSection(),
                const SizedBox(height: 16),

                // 5. Static Driver Promotion Card (below Today's Trips — zero auto-slide)
                _buildStaticPromotionCard(),
                const SizedBox(height: 16),

                if (widget.newChildRequests.isEmpty) ...[
                  _buildNewChildRequestsSection(),
                  const SizedBox(height: 16),
                ],

                if (widget.setupGuideBanner != null) ...[
                  widget.setupGuideBanner!,
                  const SizedBox(height: 14),
                ],

                // 6. Calm Hairline Safety Row
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 14,
                  ),
                  decoration: DriverTheme.cardDecoration(radius: 18),
                  child: Row(
                    children: [
                      Icon(
                        Icons.verified_user_outlined,
                        size: 20,
                        color: DriverTheme.inkDark,
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Safety First',
                              style: TextStyle(
                                fontSize: 14.5,
                                color: DriverTheme.inkDark,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              KidTLanguageScope.tr(
                                  context, 'drive_safely_note'),
                              style: TextStyle(
                                fontSize: 12.5,
                                color: DriverTheme.inkMuted,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ] else ...[
                // Active trip mode: hide everything else — ONLY route card + safety cue + stops
                _buildActiveRouteSection(activeRoute),
              ],
            ]),
          ),
        ),
      ],
    );
  }

  Widget _buildFixedTopBar({bool tripActive = false}) {
    final initials = _initialsFor(widget.driverName);
    final fgPrimary = tripActive ? Colors.white : DriverTheme.inkDark;
    final fgSecondary =
        tripActive ? const Color(0xFFD1D5DB) : DriverTheme.headerSubtitle;

    return Row(
      children: [
        Expanded(
          child: InkWell(
            borderRadius: BorderRadius.circular(999),
            onTap: widget.onOpenProfile,
            child: Row(
              children: [
                CircleAvatar(
                  radius: 22,
                  backgroundColor: DriverTheme.secondary,
                  child: Text(
                    initials,
                    style: TextStyle(
                      color: DriverTheme.onSecondary,
                      fontWeight: FontWeight.w800,
                      fontSize: 15.5,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        widget.driverName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: fgPrimary,
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.3,
                        ),
                      ),
                      const SizedBox(height: 1),
                      Text(
                        'Auto: ${widget.autoRegistration}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: fgSecondary,
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(width: 8),
        Semantics(
          button: true,
          label: widget.notificationCount > 0
              ? 'Alerts, ${widget.notificationCount} unread'
              : 'Alerts',
          child: InkWell(
            borderRadius: BorderRadius.circular(999),
            onTap: widget.onOpenAlerts,
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: tripActive
                        ? Colors.white.withValues(alpha: 0.14)
                        : Colors.black.withValues(alpha: 0.08),
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.notifications_none_rounded,
                    color: fgPrimary,
                    size: 22,
                  ),
                ),
                if (widget.notificationCount > 0)
                  Positioned(
                    right: 3,
                    top: 3,
                    child: Container(
                      width: 10,
                      height: 10,
                      decoration: BoxDecoration(
                        color: const Color(0xFFEF4444),
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: tripActive
                              ? DriverTheme.secondary
                              : DriverTheme.headerStart,
                          width: 1.5,
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
        if (widget.activeRouteId != null) ...[
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
            decoration: BoxDecoration(
              color: DriverTheme.primary,
              borderRadius: BorderRadius.circular(999),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.speed_rounded,
                    color: DriverTheme.onPrimary, size: 13),
                const SizedBox(width: 4),
                Text(
                  KidTLanguageScope.tr(context, 'trip_live'),
                  style: TextStyle(
                    color: DriverTheme.onPrimary,
                    fontSize: 10.5,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  /// Full-bleed edge-to-edge live camera preview during an active trip.
  /// Zero purple border, zero inner card box.
  Widget _buildFullBleedCameraScanner() {
    final scannerCtrl = _scannerCtrl;
    return Stack(
      key: Key('inline_scanner_viewfinder'),
      fit: StackFit.expand,
      children: [
        if (scannerCtrl != null)
          MobileScanner(
            controller: scannerCtrl,
            onDetect: _onBarcodeDetected,
          )
        else
          Container(color: Color(0xFF0F172A)),
        // Subtle top gradient only so white header text stays legible over camera
        DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0x88000000), Colors.transparent],
              begin: Alignment.topCenter,
              end: Alignment(0, -0.2),
            ),
          ),
        ),
        SafeArea(
          bottom: false,
          child: Padding(
            padding: EdgeInsets.only(top: _toolbarHeight),
            child: Center(
              child: SizedBox(
                width: 210,
                height: 210,
                child: CustomPaint(
                  painter: _MinimalReticlePainter(
                    color: DriverTheme.vibrantMint,
                  ),
                  child: Align(
                    alignment: Alignment.bottomCenter,
                    child: Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: DriverTheme.vibrantMint,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          KidTLanguageScope.tr(
                            context,
                            'camera_scanning_active',
                          ),
                          style: TextStyle(
                            color: DriverTheme.onPrimary,
                            fontSize: 10.5,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildTodayTripsSection() {
    final totalKidsToday = widget.todayTrips.fold<int>(0, (sum, t) {
      final raw = t['handledKids'];
      if (raw is int) return sum + raw;
      final parts = (t['kids'] ?? '').toString().split('/');
      return sum + (int.tryParse(parts.first.trim()) ?? 0);
    });

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: DriverTheme.cardDecoration(radius: 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.timeline_rounded,
                size: 22,
                color: DriverTheme.inkDark,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  KidTLanguageScope.tr(context, 'todays_trips'),
                  style: TextStyle(
                    fontSize: 15.5,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
              ),
              if (widget.todayTrips.isNotEmpty) ...[
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: DriverTheme.secondary,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    '${widget.todayTrips.length} trips · $totalKidsToday kids',
                    style: TextStyle(
                      fontSize: 10.5,
                      fontWeight: FontWeight.w800,
                      color: DriverTheme.primary,
                    ),
                  ),
                ),
              ] else
                Text(
                  '0',
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
            ],
          ),
          const SizedBox(height: 10),
          if (widget.todayTrips.isEmpty)
            Text(
              KidTLanguageScope.tr(context, 'no_trips_today'),
              style: TextStyle(fontSize: 11.5, color: DriverTheme.inkMuted),
            )
          else
            ...widget.todayTrips.asMap().entries.map((entry) {
              final idx = entry.key;
              final trip = entry.value;
              final isLast = idx == widget.todayTrips.length - 1;
              final rawStudents = trip['studentSummaries'];
              final studentList = rawStudents is List
                  ? rawStudents.cast<Map<String, dynamic>>()
                  : const <Map<String, dynamic>>[];
              final idScanCount = (trip['idScanCount'] as num?)?.toInt() ??
                  studentList
                      .where((s) =>
                          s['status'] == 'COMPLETED' &&
                          s['onboardType'] == 'ID_SCAN')
                      .length;
              final confirmCount =
                  (trip['manualConfirmCount'] as num?)?.toInt() ??
                      studentList
                          .where((s) =>
                              s['status'] == 'COMPLETED' &&
                              s['onboardType'] == 'LIST_CHECK')
                          .length;

              return IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    SizedBox(
                      width: 18,
                      child: Column(
                        children: [
                          const SizedBox(height: 4),
                          Container(
                            width: 10,
                            height: 10,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: DriverTheme.vibrantMint,
                            ),
                          ),
                          if (!isLast)
                            Expanded(
                              child: Container(
                                width: 2,
                                color: DriverTheme.vibrantMint
                                    .withValues(alpha: 0.45),
                              ),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(bottom: isLast ? 0 : 14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    (trip['routeName'] ?? 'Route').toString(),
                                    style: TextStyle(
                                      fontSize: 12.5,
                                      fontWeight: FontWeight.w800,
                                      color: DriverTheme.inkDark,
                                    ),
                                  ),
                                ),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 7,
                                    vertical: 2,
                                  ),
                                  decoration: BoxDecoration(
                                    color: DriverTheme.softMint,
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    (trip['direction'] ?? 'Pickup').toString(),
                                    style: TextStyle(
                                      fontSize: 10,
                                      fontWeight: FontWeight.w800,
                                      color: DriverTheme.inkDark,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '${trip['startTime']} → ${trip['endTime']} · ${trip['duration']} · ${trip['stops'] ?? ''} stops',
                              style: TextStyle(
                                fontSize: 11,
                                color: DriverTheme.inkMuted,
                              ),
                            ),
                            const SizedBox(height: 6),
                            // Student Summary Metrics Strip
                            Wrap(
                              spacing: 6,
                              runSpacing: 4,
                              children: [
                                _tripSummaryPill(
                                  'Kids: ${trip['kids'] ?? '${studentList.length}/${studentList.length}'}',
                                  DriverTheme.softMint,
                                  DriverTheme.inkDark,
                                ),
                                _tripSummaryPill(
                                  'ID Scan: $idScanCount',
                                  DriverTheme.cardElevated,
                                  DriverTheme.inkDark,
                                ),
                                if (confirmCount > 0)
                                  _tripSummaryPill(
                                    'Parent Confirm: $confirmCount',
                                    DriverTheme.cardElevated,
                                    DriverTheme.inkDark,
                                  ),
                              ],
                            ),
                            if (studentList.isNotEmpty) ...[
                              const SizedBox(height: 8),
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: DriverTheme.cardElevated,
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(
                                    color: DriverTheme.cardBorder,
                                  ),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: studentList.map((st) {
                                    final name =
                                        (st['childName'] ?? 'Child').toString();
                                    final stop =
                                        (st['stopName'] ?? 'Stop').toString();
                                    final done = st['status'] == 'COMPLETED';
                                    final onboard =
                                        st['onboardType'] == 'ID_SCAN'
                                            ? 'ID Scan'
                                            : (st['onboardType'] == 'LIST_CHECK'
                                                ? 'Parent Confirm'
                                                : 'Pending');
                                    final time =
                                        (st['timeLabel'] ?? '').toString();
                                    return Padding(
                                      padding: const EdgeInsets.symmetric(
                                        vertical: 3,
                                      ),
                                      child: Row(
                                        children: [
                                          Icon(
                                            done
                                                ? Icons.check_circle_rounded
                                                : Icons.radio_button_unchecked,
                                            size: 14,
                                            color: done
                                                ? DriverTheme.active.success
                                                : DriverTheme.inkMuted,
                                          ),
                                          const SizedBox(width: 6),
                                          Expanded(
                                            child: Text(
                                              '$name · $stop',
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: TextStyle(
                                                fontSize: 11,
                                                fontWeight: FontWeight.w700,
                                                color: DriverTheme.inkDark,
                                              ),
                                            ),
                                          ),
                                          const SizedBox(width: 6),
                                          Text(
                                            time.isNotEmpty
                                                ? '$onboard ($time)'
                                                : onboard,
                                            style: TextStyle(
                                              fontSize: 10,
                                              fontWeight: FontWeight.w600,
                                              color: DriverTheme.inkMuted,
                                            ),
                                          ),
                                        ],
                                      ),
                                    );
                                  }).toList(),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _tripSummaryPill(String text, Color bg, Color fg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 10,
          fontWeight: FontWeight.w700,
          color: fg,
        ),
      ),
    );
  }

  Widget _buildNewChildRequestsSection() {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: DriverTheme.cardDecoration(radius: 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                Icons.person_add_alt_1_rounded,
                size: 22,
                color: DriverTheme.inkDark,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  KidTLanguageScope.tr(context, 'new_child_requests'),
                  style: TextStyle(
                    fontSize: 15.5,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: widget.newChildRequests.isEmpty
                      ? DriverTheme.cardElevated
                      : DriverTheme.softMint,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  '${widget.newChildRequests.length}',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: widget.newChildRequests.isEmpty
                        ? DriverTheme.inkMuted
                        : DriverTheme.onPrimary,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          if (widget.newChildRequests.isEmpty)
            Text(
              KidTLanguageScope.tr(context, 'no_pending_requests'),
              style: TextStyle(fontSize: 11.5, color: DriverTheme.inkMuted),
            )
          else
            ...widget.newChildRequests.map(
              (req) => Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 16,
                      backgroundColor: DriverTheme.softMint,
                      child: Text(
                        _initialsFor(req['childName'] ?? 'K'),
                        style: TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                          color: DriverTheme.inkDark,
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${req['childName'] ?? 'Child'} (${req['childCode'] ?? ''})',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                          Text(
                            req['parentName'] ?? 'Parent',
                            style: TextStyle(
                              fontSize: 11,
                              color: DriverTheme.inkMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (widget.onAcceptChildRequest != null &&
                        (req['id'] ?? '').isNotEmpty)
                      FilledButton(
                        key: Key('btn_accept_child_${req['id']}'),
                        style: FilledButton.styleFrom(
                          backgroundColor: DriverTheme.vibrantMint,
                          foregroundColor: DriverTheme.onPrimary,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 6,
                          ),
                          minimumSize: Size.zero,
                          tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                          shape: DriverTheme.pillShape,
                        ),
                        onPressed: () =>
                            widget.onAcceptChildRequest!(req['id']!),
                        child: Text(
                          KidTLanguageScope.tr(context, 'accept'),
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  List<Map<String, dynamic>> get _effectivePromotions {
    if (widget.promotions.isNotEmpty) return widget.promotions;
    return [
      {
        'id': 'promo-trips-today',
        'category': 'TRIPS',
        'badge': widget.onDuty ? 'On Duty' : 'Off Duty',
        'title': "Today's Ride Status",
        'metricValue': '${widget.todayTrips.length}',
        'metricLabel': _totalUniqueStudents > 0
            ? 'Trips Today · $_totalUniqueStudents Kids'
            : 'Trips Today',
        'ctaLabel': KidTLanguageScope.tr(context, 'start_ride'),
        'actionTarget': 'home_start',
      },
      {
        'id': 'promo-referral-campaign',
        'category': 'REFERRAL',
        'badge': KidTLanguageScope.tr(context, 'refer_earn'),
        'title': KidTLanguageScope.tr(context, 'invite_drivers_title'),
        'metricValue': '₹11',
        'metricLabel': 'Per Child/Day · Refer & Earn Bonus',
        'ctaLabel': KidTLanguageScope.tr(context, 'invite_now'),
        'actionTarget': 'referral',
      },
      {
        'id': 'promo-new-feature',
        'category': 'NEW_FEATURE',
        'badge': 'New Feature',
        'title': 'Instant Student ID Scan',
        'metricValue': '50m',
        'metricLabel': 'Auto-notify parents before stop arrival',
        'ctaLabel': 'View Trips',
        'actionTarget': 'ride',
      },
      {
        'id': 'promo-safety-campaign',
        'category': 'CAMPAIGN',
        'badge': 'Safety Campaign',
        'title': 'GPS-Verified Pick-up & Drop',
        'metricValue': '100%',
        'metricLabel': 'Build parent trust on every route',
        'ctaLabel': 'Alerts',
        'actionTarget': 'alerts',
      },
    ];
  }

  void _handlePromotionTap(String actionTarget) {
    switch (actionTarget) {
      case 'referral':
        widget.onOpenReferrals();
        break;
      case 'ride':
        if (widget.onOpenRideHistory != null) {
          widget.onOpenRideHistory!();
        }
        break;
      case 'alerts':
        widget.onOpenAlerts();
        break;
      case 'home_start':
      default:
        _handleStartRideTap();
        break;
    }
  }

  /// Route-First Above-the-Fold Hero Card:
  /// Surfaces duty state, today's route summary, and the primary Start Ride CTA immediately.
  Widget _buildRouteFirstStartCard() {
    final primaryRoute = widget.routes.isNotEmpty ? widget.routes.first : null;
    final isAfternoon = DateTime.now().hour >= 12;
    final suggestedShift = isAfternoon ? 'Afternoon Drop' : 'Morning Pickup';

    return Container(
      key: const Key('card_driver_route_first_hero'),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: DriverTheme.cardWhite,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: DriverTheme.cardBorder, width: 1.2),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0D000000),
            blurRadius: 14,
            offset: Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: widget.onDuty
                      ? const Color(0xFFDCFCE7)
                      : DriverTheme.cardElevated,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      widget.onDuty
                          ? Icons.check_circle_rounded
                          : Icons.pause_circle_outline_rounded,
                      size: 14,
                      color: widget.onDuty
                          ? const Color(0xFF15803D)
                          : DriverTheme.inkMuted,
                    ),
                    const SizedBox(width: 5),
                    Text(
                      widget.onDuty ? 'On Duty' : 'Off Duty',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                        color: widget.onDuty
                            ? const Color(0xFF15803D)
                            : DriverTheme.inkMuted,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: DriverTheme.softMint,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  suggestedShift,
                  style: TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
              ),
              const Spacer(),
              Text(
                '${widget.todayTrips.length} trips today',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: DriverTheme.inkMuted,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Text(
            primaryRoute != null ? primaryRoute.name : 'Ready for Your Route',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w900,
              color: DriverTheme.inkDark,
              letterSpacing: -0.4,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            primaryRoute != null
                ? '${widget.routes.length} ${widget.routes.length == 1 ? 'route' : 'routes'} · $_totalUniqueStudents kids · ${primaryRoute.stops.length} stops (${primaryRoute.timeWindow})'
                : 'Add your first route to start daily pickup & drop tracking.',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w500,
              color: DriverTheme.inkMuted,
            ),
          ),
          const SizedBox(height: 16),
          _buildStartRideButton(),
        ],
      ),
    );
  }

  /// Static Driver Promotion Card placed below Today's Trips (no auto-sliding motion).
  Widget _buildStaticPromotionCard() {
    final slides = _effectivePromotions;
    final featured = slides.length > 1 ? slides[1] : slides.first;
    final badge = (featured['badge'] ?? 'Refer & Earn').toString();
    final title = (featured['title'] ?? 'Invite Auto Drivers').toString();
    final metricValue = (featured['metricValue'] ?? '₹11').toString();
    final metricLabel =
        (featured['metricLabel'] ?? 'Per Child/Month · Refer & Earn Bonus')
            .toString();
    final actionTarget = (featured['actionTarget'] ?? 'referral').toString();

    return Material(
      key: const Key('card_referral_rich'),
      color: const Color(0xFFFACC15),
      borderRadius: BorderRadius.circular(20),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => _handlePromotionTap(actionTarget),
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: Colors.black.withValues(alpha: 0.08),
            ),
          ),
          child: Row(
            children: [
              Container(
                width: 54,
                height: 54,
                decoration: BoxDecoration(
                  color: DriverTheme.secondary,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: const Icon(
                  Icons.card_giftcard_rounded,
                  color: Color(0xFFFACC15),
                  size: 28,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: DriverTheme.secondary,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        badge,
                        style: const TextStyle(
                          color: Color(0xFFFACC15),
                          fontSize: 10.5,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '$metricValue · $title',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: DriverTheme.inkDark,
                        fontSize: 15.5,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.2,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      metricLabel,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: DriverTheme.inkBody,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Icon(
                Icons.chevron_right_rounded,
                color: DriverTheme.inkDark,
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _openChildrenListScreen() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => DriverChildrenListScreen(
          routes: widget.routes,
          notificationCount: widget.notificationCount,
          onOpenAlerts: widget.onOpenAlerts,
        ),
      ),
    );
  }

  Widget _buildQuickActionRow() {
    final actions = [
      (
        key: const Key('qa_child_list'),
        icon: Icons.child_care_rounded,
        label: 'Children',
        onTap: _openChildrenListScreen,
      ),
      (
        key: const Key('qa_ride_history'),
        icon: Icons.history_rounded,
        label: KidTLanguageScope.tr(context, 'ride'),
        onTap: widget.onOpenRideHistory ?? widget.onOpenProfile,
      ),
      (
        key: const Key('qa_referrals'),
        icon: Icons.card_giftcard_rounded,
        label: 'Refer',
        onTap: widget.onOpenReferrals,
      ),
      (
        key: const Key('qa_alerts'),
        icon: Icons.notifications_none_rounded,
        label: KidTLanguageScope.tr(context, 'alerts'),
        onTap: widget.onOpenAlerts,
      ),
    ];

    return Row(
      children: List.generate(actions.length, (idx) {
        final item = actions[idx];
        return Expanded(
          child: Padding(
            padding: EdgeInsets.only(right: idx == actions.length - 1 ? 0 : 10),
            child: InkWell(
              key: item.key,
              borderRadius: BorderRadius.circular(18),
              onTap: item.onTap,
              child: Container(
                padding:
                    const EdgeInsets.symmetric(vertical: 14, horizontal: 4),
                decoration: DriverTheme.cardDecoration(radius: 18),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      item.icon,
                      size: 26,
                      color: DriverTheme.inkDark,
                    ),
                    const SizedBox(height: 7),
                    Text(
                      item.label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: DriverTheme.inkDark,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      }),
    );
  }

  Widget _buildStartRideButton() {
    return FilledButton.icon(
      key: const Key('btn_start_ride'),
      style: FilledButton.styleFrom(
        backgroundColor: DriverTheme.primary,
        foregroundColor: DriverTheme.onPrimary,
        minimumSize: const Size.fromHeight(58),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
        ),
      ),
      onPressed: _handleStartRideTap,
      icon: const Icon(Icons.play_arrow_rounded, size: 26),
      label: Text(
        KidTLanguageScope.tr(context, 'start_ride'),
        style: const TextStyle(
          fontSize: 16.5,
          fontWeight: FontWeight.w800,
          letterSpacing: -0.2,
        ),
      ),
    );
  }

  Widget _buildActiveRouteSection(DriverRoute route) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Calm dark active route card with Auto Yellow accent
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          decoration: BoxDecoration(
            color: DriverTheme.cardWhite,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: DriverTheme.cardBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                    decoration: BoxDecoration(
                      color: DriverTheme.softMint,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          Icons.circle,
                          size: 8,
                          color: DriverTheme.onPrimary,
                        ),
                        SizedBox(width: 5),
                        Text(
                          'Route Live',
                          style: TextStyle(
                            color: DriverTheme.onPrimary,
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ),
                  TextButton(
                    key: const Key('btn_end_route'),
                    style: TextButton.styleFrom(
                      foregroundColor: DriverTheme.primary,
                      backgroundColor: DriverTheme.secondary,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 5,
                      ),
                      minimumSize: Size.zero,
                      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      shape: DriverTheme.pillShape,
                    ),
                    onPressed: widget.onEndRoute,
                    child: Text(
                      KidTLanguageScope.tr(context, 'end_route'),
                      style: const TextStyle(
                        fontSize: 11.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                route.name,
                style: TextStyle(
                  color: DriverTheme.inkDark,
                  fontSize: 16,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                '${route.pickedUpCount} / ${route.totalStudents} · ${KidTLanguageScope.tr(context, widget.activeDirection == RideDirection.drop ? 'drop' : 'pickup')} · ${KidTLanguageScope.tr(context, 'camera_scanning_active')}',
                style: TextStyle(
                  color: DriverTheme.inkMuted,
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 10),
              // Persistent low-distraction safety cue during active trip
              Container(
                key: const Key('active_trip_safety_cue'),
                padding:
                    const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF3C7),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Row(
                  children: [
                    Icon(
                      Icons.shield_outlined,
                      size: 16,
                      color: Color(0xFF92400E),
                    ),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Live GPS sharing active · Stop safely before scanning Student IDs.',
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF92400E),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        Text(
          KidTLanguageScope.tr(context, 'stops'),
          style: TextStyle(
            fontSize: 13.5,
            fontWeight: FontWeight.w800,
            color: DriverTheme.inkDark,
          ),
        ),
        const SizedBox(height: 10),

        // Minimal vertical timeline: solid line (done), dotted line (upcoming).
        // No stop numbers, no ETA, no simulator button.
        ...route.stops.asMap().entries.map((entry) {
          final idx = entry.key;
          final stop = entry.value;
          final isLast = idx == route.stops.length - 1;
          final stopCompleted = stop.students.isEmpty
              ? stop.geofenceReached
              : stop.students.every(
                  (st) => stop.isDropStop ? st.droppedOff : st.pickedUp,
                );

          return IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(
                  width: 24,
                  child: Column(
                    children: [
                      const SizedBox(height: 3),
                      Container(
                        width: 14,
                        height: 14,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: stopCompleted
                              ? DriverTheme.vibrantMint
                              : DriverTheme.cardWhite,
                          border: Border.all(
                            color: stopCompleted
                                ? DriverTheme.vibrantMint
                                : DriverTheme.inkMuted,
                            width: 2,
                          ),
                        ),
                        child: stopCompleted
                            ? Icon(
                                Icons.check,
                                size: 9,
                                color: DriverTheme.onPrimary,
                              )
                            : null,
                      ),
                      if (!isLast)
                        Expanded(
                          child: CustomPaint(
                            painter: _TimelineConnectorPainter(
                              solid: stopCompleted,
                            ),
                            child: const SizedBox(width: 2),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Padding(
                    padding: EdgeInsets.only(bottom: isLast ? 4 : 18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          stop.name,
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w700,
                            color: DriverTheme.inkDark,
                          ),
                        ),
                        if (stop.students.isNotEmpty) ...[
                          const SizedBox(height: 6),
                          ...stop.students.map((st) {
                            final done =
                                stop.isDropStop ? st.droppedOff : st.pickedUp;
                            final isWaitingParent = widget
                                .pendingConfirmationStudentIds
                                .contains(st.id);
                            return InkWell(
                              key: Key('btn_student_${st.id}'),
                              borderRadius: BorderRadius.circular(10),
                              onTap: () => widget.onToggleStudentStatus(
                                route.id,
                                stop.id,
                                st.id,
                              ),
                              child: Padding(
                                padding:
                                    const EdgeInsets.symmetric(vertical: 4),
                                child: Row(
                                  children: [
                                    CircleAvatar(
                                      radius: 13,
                                      backgroundColor: done
                                          ? DriverTheme.softMint
                                          : DriverTheme.cardElevated,
                                      child: Text(
                                        _initialsFor(st.childName),
                                        style: TextStyle(
                                          fontSize: 10,
                                          fontWeight: FontWeight.w800,
                                          color: done
                                              ? DriverTheme.inkDark
                                              : DriverTheme.inkBody,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            st.childName,
                                            style: TextStyle(
                                              fontSize: 12.5,
                                              fontWeight: FontWeight.w700,
                                              color: DriverTheme.inkDark,
                                            ),
                                          ),
                                          Text(
                                            st.parentName,
                                            style: TextStyle(
                                              fontSize: 11,
                                              color: DriverTheme.inkMuted,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    if (done)
                                      Icon(
                                        Icons.check_circle_rounded,
                                        size: 16,
                                        color: DriverTheme.active.success,
                                      )
                                    else if (isWaitingParent)
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 7,
                                          vertical: 3,
                                        ),
                                        decoration: BoxDecoration(
                                          color: DriverTheme.vibrantMint,
                                          borderRadius:
                                              BorderRadius.circular(999),
                                        ),
                                        child: Row(
                                          mainAxisSize: MainAxisSize.min,
                                          children: [
                                            Icon(
                                              Icons.hourglass_top_rounded,
                                              size: 11,
                                              color: DriverTheme.onPrimary,
                                            ),
                                            const SizedBox(width: 3),
                                            Text(
                                              'Waiting Parent',
                                              style: TextStyle(
                                                fontSize: 9.5,
                                                fontWeight: FontWeight.w800,
                                                color: DriverTheme.onPrimary,
                                              ),
                                            ),
                                          ],
                                        ),
                                      )
                                    else
                                      Icon(
                                        Icons.notifications_active_outlined,
                                        size: 16,
                                        color: DriverTheme.inkMuted,
                                      ),
                                  ],
                                ),
                              ),
                            );
                          }),
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            ),
          );
        }),
      ],
    );
  }
}

class _TimelineConnectorPainter extends CustomPainter {
  const _TimelineConnectorPainter({required this.solid});

  final bool solid;

  @override
  void paint(Canvas canvas, Size size) {
    final x = size.width / 2;
    if (solid) {
      final paint = Paint()
        ..color = DriverTheme.vibrantMint
        ..strokeWidth = 2.2;
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), paint);
      return;
    }

    final paint = Paint()
      ..color = const Color(0xFFCBD5E1)
      ..strokeWidth = 2.0
      ..strokeCap = StrokeCap.round;
    const dash = 4.0;
    const gap = 4.0;
    double y = 3.0;
    while (y < size.height - 2) {
      canvas.drawLine(
        Offset(x, y),
        Offset(x, (y + dash).clamp(0.0, size.height)),
        paint,
      );
      y += dash + gap;
    }
  }

  @override
  bool shouldRepaint(covariant _TimelineConnectorPainter oldDelegate) =>
      oldDelegate.solid != solid;
}

class _MinimalReticlePainter extends CustomPainter {
  const _MinimalReticlePainter({this.color = Colors.white});

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 3.6
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    const len = 28.0;
    const r = 10.0;

    canvas.drawPath(
      Path()
        ..moveTo(0, len)
        ..lineTo(0, r)
        ..quadraticBezierTo(0, 0, r, 0)
        ..lineTo(len, 0),
      paint,
    );
    canvas.drawPath(
      Path()
        ..moveTo(size.width - len, 0)
        ..lineTo(size.width - r, 0)
        ..quadraticBezierTo(size.width, 0, size.width, r)
        ..lineTo(size.width, len),
      paint,
    );
    canvas.drawPath(
      Path()
        ..moveTo(0, size.height - len)
        ..lineTo(0, size.height - r)
        ..quadraticBezierTo(0, size.height, r, size.height)
        ..lineTo(len, size.height),
      paint,
    );
    canvas.drawPath(
      Path()
        ..moveTo(size.width - len, size.height)
        ..lineTo(size.width - r, size.height)
        ..quadraticBezierTo(
          size.width,
          size.height,
          size.width,
          size.height - r,
        )
        ..lineTo(size.width, size.height - len),
      paint,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
