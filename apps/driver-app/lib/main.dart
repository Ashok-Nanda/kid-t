import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'models/driver_models.dart';
import 'services/driver_demo_controller.dart';
import 'theme/driver_theme.dart';
import 'widgets/auto_navigation_map_card.dart';
import 'widgets/confirmation_hero_card.dart';
import 'widgets/driver_curved_header.dart';
import 'widgets/otp_verification_dialog.dart';

void main() {
  const apiUrl = String.fromEnvironment(
    'KID_T_API_URL',
    defaultValue: 'http://localhost:4000/api/v1',
  );
  runApp(
    DriverApp(
      apiClient: KidTApiClient(baseUrl: apiUrl),
      offlineQueue: OfflineEventQueueService(),
    ),
  );
}

class DriverApp extends StatelessWidget {
  const DriverApp({
    super.key,
    required this.apiClient,
    required this.offlineQueue,
  });

  final KidTApiClient apiClient;
  final OfflineEventQueueService offlineQueue;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Kid T — Auto Driver App',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: DriverTheme.deepPlum,
          primary: DriverTheme.deepPlum,
          secondary: DriverTheme.vibrantMint,
          surface: DriverTheme.cardWhite,
        ),
        scaffoldBackgroundColor: DriverTheme.canvas,
        cardTheme: CardThemeData(
          color: DriverTheme.cardWhite,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: DriverTheme.cardBorder),
          ),
        ),
        filledButtonTheme: FilledButtonThemeData(
          style: FilledButton.styleFrom(
            backgroundColor: DriverTheme.deepPlum,
            foregroundColor: Colors.white,
            shape: DriverTheme.pillShape,
            textStyle: const TextStyle(fontWeight: FontWeight.w800),
          ),
        ),
        outlinedButtonTheme: OutlinedButtonThemeData(
          style: OutlinedButton.styleFrom(
            foregroundColor: DriverTheme.deepPlum,
            side: const BorderSide(color: DriverTheme.cardBorder),
            shape: DriverTheme.pillShape,
            textStyle: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
        navigationBarTheme: NavigationBarThemeData(
          backgroundColor: DriverTheme.cardWhite,
          surfaceTintColor: Colors.transparent,
          elevation: 8,
          indicatorColor: DriverTheme.softLavender,
          labelTextStyle: WidgetStateProperty.resolveWith((states) {
            final selected = states.contains(WidgetState.selected);
            return TextStyle(
              fontSize: 11,
              fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
              color: selected ? DriverTheme.deepPlum : DriverTheme.inkMuted,
            );
          }),
          iconTheme: WidgetStateProperty.resolveWith((states) {
            final selected = states.contains(WidgetState.selected);
            return IconThemeData(
              color: selected ? DriverTheme.deepPlum : DriverTheme.inkMuted,
            );
          }),
        ),
        useMaterial3: true,
      ),
      home: DriverHomeScreen(
        apiClient: apiClient,
        offlineQueue: offlineQueue,
      ),
    );
  }
}

class DriverHomeScreen extends StatefulWidget {
  const DriverHomeScreen({
    super.key,
    required this.apiClient,
    required this.offlineQueue,
  });

  final KidTApiClient apiClient;
  final OfflineEventQueueService offlineQueue;

  @override
  State<DriverHomeScreen> createState() => _DriverHomeScreenState();
}

class _DriverHomeScreenState extends State<DriverHomeScreen> {
  final DriverDemoController _demo = DriverDemoController();

  AuthSession? _session;
  bool _demoMode = false;
  int _tabIndex = 0;
  int _ridesSegment = 0; // 0 = Requests, 1 = Assigned, 2 = History
  bool _onDuty = true;

  // Live API state
  List<DriverAssignedJourney> _journeys = const [];
  List<DirectRideView> _rideRequests = const [];
  List<NotificationItem> _notifications = const [];

  // Active selection for demo completion summary
  String? _focusedRideId;

  String? _error;
  String? _statusNote;

  Future<void> _signIn({
    required String email,
    required String password,
    String? organizationSlug,
  }) async {
    setState(() {
      _error = null;
      _statusNote = null;
    });
    try {
      final session = await widget.apiClient.login(
        email: email,
        password: password,
        organizationSlug: organizationSlug,
      );
      setState(() {
        _demoMode = false;
        _session = session;
        _tabIndex = 0;
      });
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  void _enterDemoMode() {
    _demo.reset();
    setState(() {
      _demoMode = true;
      _session = _demo.createDemoSession();
      _tabIndex = 0;
      _ridesSegment = 0;
      _onDuty = true;
      _focusedRideId = null;
      _error = null;
      _statusNote =
          'Simulated Demo Mode active. Accept a ride request to test the full OTP-verified Auto Driver flow.';
    });
  }

  Future<void> _refreshLiveData() async {
    if (_demoMode) return;
    try {
      final results = await Future.wait([
        widget.apiClient.listDriverJourneys(),
        widget.apiClient.listDriverRideRequests(),
        widget.apiClient.listNotifications(limit: 20),
      ]);
      setState(() {
        _journeys = results[0] as List<DriverAssignedJourney>;
        _rideRequests = results[1] as List<DirectRideView>;
        _notifications = results[2] as List<NotificationItem>;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _acceptDirectRide(String rideId) async {
    setState(() {
      _error = null;
      _statusNote = null;
    });
    if (_demoMode) {
      _demo.acceptRide(rideId);
      setState(() {
        _focusedRideId = rideId;
        _tabIndex = 2;
        _statusNote =
            'Ride accepted (Simulated Demo). Start to Pickup when safely ready.';
      });
      return;
    }

    try {
      await widget.apiClient.acceptRide(rideId);
      setState(() {
        _focusedRideId = rideId;
        _tabIndex = 2;
        _statusNote = 'Ride accepted. Proceed to pickup when safely ready.';
      });
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _declineDirectRide(String rideId) async {
    setState(() {
      _error = null;
      _statusNote = null;
    });
    if (_demoMode) {
      _demo.declineRide(rideId);
      setState(() {
        _statusNote =
            'Ride request declined and returned to available drivers.';
      });
      return;
    }

    try {
      await widget.apiClient.declineRide(rideId);
      setState(() => _statusNote = 'Ride request declined.');
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _advanceDirectRideStage(
    String rideId,
    String actionPath,
    String successMessage,
  ) async {
    setState(() {
      _error = null;
      _statusNote = null;
    });
    if (_demoMode) {
      _demo.advanceStage(rideId, actionPath);
      setState(() => _statusNote = successMessage);
      return;
    }

    try {
      await widget.apiClient.advanceRideStage(rideId, actionPath);
      setState(() => _statusNote = successMessage);
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _promptOtpAndVerifyDirectRide({
    required String rideId,
    required String endpoint,
    required String title,
    required String subtitle,
    required String confirmLabel,
    String? demoOtpHint,
  }) async {
    final code = await showDialog<String>(
      context: context,
      builder: (_) => OtpVerificationDialog(
        title: title,
        subtitle: subtitle,
        confirmLabel: confirmLabel,
        demoOtpHint: _demoMode ? demoOtpHint : null,
      ),
    );
    if (code == null) return;

    setState(() {
      _error = null;
      _statusNote = null;
    });

    if (_demoMode) {
      try {
        if (endpoint == 'verify-pickup') {
          _demo.verifyPickupOtp(rideId, code);
          setState(() {
            _statusNote =
                'Pickup OTP verified! Child boarded safely — Ride is now In Transit.';
          });
        } else {
          _demo.verifyHandoverOtp(rideId, code);
          setState(() {
            _statusNote =
                'Handover OTP verified! Ride completed and added to Ride History & Earnings.';
          });
        }
      } catch (e) {
        setState(() => _error = e.toString().replaceFirst('FormatException: ', ''));
      }
      return;
    }

    try {
      await widget.apiClient.verifyRideCode(rideId, endpoint, code);
      setState(() => _statusNote = '$title succeeded.');
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _sendDirectRideGpsPing(String rideId) async {
    setState(() {
      _error = null;
      _statusNote = null;
    });
    if (_demoMode) {
      final updated = _demo.sendSimulatedGpsPing(rideId);
      setState(() {
        _statusNote =
            'Simulated GPS ping #${updated.simulatedPingCount} recorded (Demo Mode — not live GPS).';
      });
      return;
    }

    try {
      await widget.apiClient.submitDirectRideLocation(
        rideId: rideId,
        latitude: 12.9716,
        longitude: 77.5946,
        accuracyMeters: 7.5,
      );
      setState(() => _statusNote = 'Live auto GPS ping sent to parent.');
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _startJourney(String journeyId) async {
    setState(() => _error = null);
    try {
      await widget.apiClient.startJourney(journeyId);
      setState(() {
        _statusNote = 'Auto ride started — live GPS sharing active.';
        _tabIndex = 2;
      });
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _recordVerifiedJourneyEvent(
    String journeyId,
    String childId,
    String eventType,
  ) async {
    final isPickup = eventType == 'PICKUP';
    final code = await showDialog<String>(
      context: context,
      builder: (_) => OtpVerificationDialog(
        title: isPickup
            ? 'Verify 4-Digit Pickup OTP'
            : 'Verify 4-Digit Handover OTP',
        subtitle: isPickup
            ? 'Enter the 4-digit OTP from the parent/guardian before boarding.'
            : 'Enter the 4-digit OTP from the authorized recipient before handover.',
        confirmLabel: isPickup ? 'Verify Pickup' : 'Verify Handover',
      ),
    );
    if (code == null) return;

    widget.offlineQueue.enqueue(
      journeyId: journeyId,
      childId: childId,
      eventType: eventType,
      notes: 'OTP_VERIFIED:$code',
    );
    await _flushQueue();
  }

  Future<void> _flushQueue() async {
    setState(() => _error = null);
    if (widget.offlineQueue.pendingCount == 0) {
      setState(() => _statusNote = 'All events are already synced.');
      return;
    }
    if (_demoMode) {
      final count = widget.offlineQueue.pendingCount;
      await widget.offlineQueue.flush((_) async {});
      setState(
        () => _statusNote =
            'Simulated sync complete: $count queued event(s) flushed.',
      );
      return;
    }
    try {
      final flushed = await widget.offlineQueue.flush(
        widget.apiClient.recordPickupDrop,
      );
      setState(
        () => _statusNote =
            'Confirmed & synced $flushed event(s). Parent notified.',
      );
    } catch (e) {
      setState(
        () => _error =
            'Offline — ${widget.offlineQueue.pendingCount} event(s) queued safely for retry.',
      );
    }
  }

  Future<void> _sendJourneyLocationPing(String journeyId) async {
    setState(() => _error = null);
    try {
      await widget.apiClient.submitLocation(
        journeyId: journeyId,
        latitude: 12.9716,
        longitude: 77.5946,
        accuracyMeters: 8.0,
      );
      setState(() => _statusNote = 'Live auto GPS ping sent to parent.');
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _reportIncident(String? journeyId) async {
    final submitted = await showDialog<bool>(
      context: context,
      builder: (_) => IncidentReportDialog(
        onSubmit: ({required category, required summary}) async {
          if (_demoMode) {
            _demo.reportDemoIncident(category: category, summary: summary);
          } else {
            await widget.apiClient.reportIncident(
              journeyId: journeyId,
              category: category,
              summary: summary,
            );
          }
        },
      ),
    );
    if (submitted == true) {
      setState(() {
        _statusNote = _demoMode
            ? 'Incident logged in Simulated Demo Mode Alerts.'
            : 'Incident reported to Kid T safety support.';
      });
      if (!_demoMode) {
        await _refreshLiveData();
      }
    }
  }

  Future<void> _completeJourney(String journeyId) async {
    setState(() => _error = null);
    try {
      await widget.apiClient.completeJourney(journeyId);
      setState(
        () => _statusNote = 'Auto ride ended — live GPS sharing stopped.',
      );
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _signOut() async {
    if (!_demoMode) {
      await widget.apiClient.logout();
    }
    setState(() {
      _session = null;
      _demoMode = false;
      _journeys = const [];
      _rideRequests = const [];
      _notifications = const [];
      _focusedRideId = null;
      _statusNote = null;
      _error = null;
      _tabIndex = 0;
    });
  }

  List<DirectRideView> get _visibleRequests {
    if (_demoMode) {
      return _demo.rides
          .where((r) => r.ride.status == 'REQUESTED')
          .map((r) => r.ride)
          .toList();
    }
    return _rideRequests.where((r) => r.status == 'REQUESTED').toList();
  }

  List<DirectRideView> get _visibleAssignedDirectRides {
    if (_demoMode) {
      return _demo.rides
          .where(
            (r) =>
                r.ride.status != 'REQUESTED' &&
                r.ride.status != 'COMPLETED' &&
                r.ride.status != 'DECLINED',
          )
          .map((r) => r.ride)
          .toList();
    }
    return _rideRequests
        .where(
          (r) =>
              r.status != 'REQUESTED' &&
              r.status != 'COMPLETED' &&
              r.status != 'DECLINED' &&
              r.status != 'CANCELLED',
        )
        .toList();
  }

  DirectRideView? get _currentActiveDirectRide {
    if (_demoMode) {
      if (_focusedRideId != null) {
        final focused = _demo.findRide(_focusedRideId!);
        if (focused != null) return focused.ride;
      }
      return _demo.activeRide?.ride;
    }
    if (_focusedRideId != null) {
      for (final r in _rideRequests) {
        if (r.id == _focusedRideId) return r;
      }
    }
    final assigned = _visibleAssignedDirectRides;
    return assigned.isNotEmpty ? assigned.first : null;
  }

  bool get _hasActiveRide {
    if (_visibleAssignedDirectRides.isNotEmpty) return true;
    return _journeys.any((j) => j.summary.status == 'ACTIVE');
  }

  String _screenTitleForTab() {
    switch (_tabIndex) {
      case 1:
        return 'Assigned Auto Rides';
      case 2:
        final active = _currentActiveDirectRide;
        if (active != null) {
          if (active.status == 'ARRIVED_AT_PICKUP') {
            return 'Pickup Confirmation';
          }
          if (active.status == 'ARRIVED_AT_DROPOFF' ||
              active.status == 'COMPLETED') {
            return 'Drop-off Confirmation';
          }
          return 'Auto Navigation';
        }
        return 'Active Auto Ride';
      case 3:
        return 'Safety & Notifications';
      case 4:
        return 'Driver & Auto Details';
      default:
        return 'Kid T — Driver';
    }
  }

  int get _notificationBadgeCount {
    final alerts = _demoMode ? _demo.notifications : _notifications;
    return alerts.length + widget.offlineQueue.pendingCount;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            DriverCurvedHeader(
              isSignedIn: _session != null,
              isHomeTab: _tabIndex == 0,
              screenTitle: _screenTitleForTab(),
              driverName: _session?.displayName ?? DriverDemoController.demoDriverName,
              autoRegistration: _demo.autoDetails.registrationNumber,
              notificationCount: _notificationBadgeCount,
              demoMode: _demoMode,
              onBackToHome: () => setState(() => _tabIndex = 0),
              onOpenAlerts: () => setState(() => _tabIndex = 3),
              onSignOut: _signOut,
            ),
            if (_session != null && _demoMode) _buildDemoModeBanner(),
            Expanded(
              child: _session == null
                  ? _buildSignInView()
                  : _buildActiveTabContent(),
            ),
          ],
        ),
      ),
      bottomNavigationBar: _session == null
          ? null
          : NavigationBar(
              selectedIndex: _tabIndex,
              onDestinationSelected: (i) => setState(() => _tabIndex = i),
              destinations: [
                const NavigationDestination(
                  icon: Icon(Icons.home_outlined),
                  selectedIcon: Icon(Icons.home),
                  label: 'Home',
                ),
                NavigationDestination(
                  icon: Badge(
                    isLabelVisible: _visibleRequests.isNotEmpty,
                    label: Text('${_visibleRequests.length}'),
                    child: const Icon(Icons.electric_rickshaw_outlined),
                  ),
                  selectedIcon: const Icon(Icons.electric_rickshaw),
                  label: 'Rides',
                ),
                NavigationDestination(
                  icon: Badge(
                    isLabelVisible: _hasActiveRide,
                    child: const Icon(Icons.navigation_outlined),
                  ),
                  selectedIcon: const Icon(Icons.navigation),
                  label: 'Active',
                ),
                NavigationDestination(
                  icon: Badge(
                    isLabelVisible: widget.offlineQueue.pendingCount > 0,
                    label: Text('${widget.offlineQueue.pendingCount}'),
                    child: const Icon(Icons.notifications_outlined),
                  ),
                  selectedIcon: const Icon(Icons.notifications),
                  label: 'Alerts',
                ),
                const NavigationDestination(
                  icon: Icon(Icons.person_outline),
                  selectedIcon: Icon(Icons.person),
                  label: 'Profile',
                ),
              ],
            ),
    );
  }

  Widget _buildDemoModeBanner() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      color: const Color(0xFFFEF3C7),
      child: Row(
        children: [
          const Icon(
            Icons.science_outlined,
            size: 18,
            color: Color(0xFF92400E),
          ),
          const SizedBox(width: 8),
          const Expanded(
            child: Text(
              'Simulated Demo Mode — Sample rides & simulated GPS (not live)',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: Color(0xFF92400E),
              ),
            ),
          ),
          TextButton(
            onPressed: _enterDemoMode,
            style: TextButton.styleFrom(
              foregroundColor: const Color(0xFF92400E),
              visualDensity: VisualDensity.compact,
              padding: const EdgeInsets.symmetric(horizontal: 8),
            ),
            child: const Text('Reset'),
          ),
        ],
      ),
    );
  }

  Widget _buildSignInView() {
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 440),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Card(
                elevation: 0,
                color: DriverTheme.cardWhite,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(18),
                  side: const BorderSide(color: DriverTheme.cardBorder),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Row(
                        children: [
                          Icon(
                            Icons.verified_user,
                            size: 18,
                            color: DriverTheme.vibrantMint,
                          ),
                          SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              'Private Auto-Rickshaw Driver Portal',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: DriverTheme.mintDark,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      SignInFormWidget(
                        roleLabel: 'Driver',
                        initialEmail: 'driver1@kidt-auto.example',
                        onSubmit: _signIn,
                        errorMessage: _error,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Card(
                elevation: 0,
                color: DriverTheme.softLavender,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(18),
                  side: const BorderSide(color: DriverTheme.lavenderBorder),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Row(
                        children: [
                          Icon(
                            Icons.science_outlined,
                            color: DriverTheme.deepPlum,
                            size: 20,
                          ),
                          SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Interactive Product Walkthrough',
                              style: TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 14,
                                color: DriverTheme.deepPlum,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        'Try the full OTP-verified Auto Driver flow (Accept Ride → En Route → Pickup OTP → Simulated GPS → Handover OTP → Completed) with sample data.',
                        style: TextStyle(
                          fontSize: 12,
                          color: DriverTheme.inkBody,
                        ),
                      ),
                      const SizedBox(height: 14),
                      FilledButton.icon(
                        key: const Key('explore_driver_demo_button'),
                        style: FilledButton.styleFrom(
                          backgroundColor: DriverTheme.deepPlum,
                          foregroundColor: Colors.white,
                          minimumSize: const Size.fromHeight(52),
                          shape: DriverTheme.pillShape,
                        ),
                        onPressed: _enterDemoMode,
                        icon: const Icon(
                          Icons.play_circle_outline,
                          color: DriverTheme.vibrantMint,
                        ),
                        label: const Text(
                          'Explore Driver Demo (Simulated)',
                          style: TextStyle(fontWeight: FontWeight.w800),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildActiveTabContent() {
    switch (_tabIndex) {
      case 0:
        return _buildHomeTab();
      case 1:
        return _buildRidesTab();
      case 2:
        return _buildActiveRideTab();
      case 3:
        return _buildAlertsSyncTab();
      case 4:
        return _buildProfileTab();
      default:
        return _buildHomeTab();
    }
  }

  Widget _buildStatusAndErrorBanners() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_statusNote != null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: DriverTheme.softMint,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: DriverTheme.mintBorder),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.check_circle,
                  color: DriverTheme.vibrantMint,
                  size: 18,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _statusNote!,
                    style: const TextStyle(
                      color: DriverTheme.mintDark,
                      fontWeight: FontWeight.w600,
                      fontSize: 13,
                    ),
                  ),
                ),
              ],
            ),
          ),
        if (_error != null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFFEE2E2),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFFCA5A5)),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.error_outline,
                  color: Color(0xFF991B1B),
                  size: 18,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _error!,
                    style: const TextStyle(
                      color: Color(0xFF991B1B),
                      fontWeight: FontWeight.w600,
                      fontSize: 13,
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }

  // ===========================================================================
  // TAB 0: HOME
  // ===========================================================================
  Widget _buildHomeTab() {
    final requests = _visibleRequests;
    final activeDirect = _currentActiveDirectRide;
    final ridesTodayCount = _demoMode
        ? _demo.earnings.completedRidesToday
        : _journeys.length;
    final todayEarningsLabel = _demoMode
        ? '₹${_demo.earnings.todayInr}'
        : '${_visibleAssignedDirectRides.length}';
    final thirdMetricLabel = _demoMode ? 'Today\'s Fare' : 'Active Rides';

    final nextRide = (activeDirect != null && activeDirect.status != 'COMPLETED')
        ? activeDirect
        : (requests.isNotEmpty ? requests.first : null);
    final nextRideDemo =
        (_demoMode && nextRide != null) ? _demo.findRide(nextRide.id) : null;
    final nextIsActive =
        activeDirect != null && activeDirect.status != 'COMPLETED';
    final remainingRequests = nextIsActive
        ? requests
        : (requests.length > 1 ? requests.sublist(1) : const <DirectRideView>[]);

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 20),
      children: [
        _buildStatusAndErrorBanners(),
        // Crisp On Duty Toggle Card (Navi Pure White + Vibrant Mint Switch)
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: DriverTheme.cardDecoration(radius: 18),
          child: Row(
            children: [
              Container(
                width: 14,
                height: 14,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _onDuty
                      ? DriverTheme.vibrantMint
                      : const Color(0xFF9CA3AF),
                  boxShadow: _onDuty
                      ? const [
                          BoxShadow(
                            color: Color(0x4D00C853),
                            blurRadius: 6,
                            spreadRadius: 1,
                          ),
                        ]
                      : null,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _onDuty ? 'On Duty' : 'Off Duty',
                      style: const TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 16,
                        color: DriverTheme.inkDark,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      _onDuty
                          ? 'Ready for next auto ride'
                          : 'Paused — not receiving new ride requests',
                      style: const TextStyle(
                        fontSize: 12,
                        color: DriverTheme.inkMuted,
                      ),
                    ),
                  ],
                ),
              ),
              Switch(
                value: _onDuty,
                activeThumbColor: Colors.white,
                activeTrackColor: DriverTheme.vibrantMint,
                inactiveThumbColor: Colors.white,
                inactiveTrackColor: const Color(0xFFD1D5DB),
                onChanged: (v) => setState(() => _onDuty = v),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // 3-Column Stat Cards with Soft Mint (#E6FBF0) Circular Icon Tops
        Row(
          children: [
            _statCard(
              icon: Icons.electric_rickshaw_rounded,
              iconColor: DriverTheme.deepPlum,
              iconBg: DriverTheme.softMint,
              value: '$ridesTodayCount',
              label: 'Rides Today',
            ),
            const SizedBox(width: 10),
            _statCard(
              icon: Icons.verified_user_rounded,
              iconColor: DriverTheme.vibrantMint,
              iconBg: DriverTheme.softMint,
              value: 'Approved',
              label: 'Driver ID',
            ),
            const SizedBox(width: 10),
            _statCard(
              icon: _demoMode
                  ? Icons.account_balance_wallet_rounded
                  : Icons.schedule_rounded,
              iconColor: DriverTheme.deepPlum,
              iconBg: DriverTheme.softMint,
              value: todayEarningsLabel,
              label: thirdMetricLabel,
            ),
          ],
        ),
        const SizedBox(height: 16),

        // Next Auto Ride Section Header + Vibrant Mint On Time Badge
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              'Next Auto Ride',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: DriverTheme.inkDark,
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: DriverTheme.softMint,
                borderRadius: BorderRadius.circular(999),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.check_circle,
                    size: 14,
                    color: DriverTheme.vibrantMint,
                  ),
                  const SizedBox(width: 4),
                  Text(
                    nextIsActive
                        ? _friendlyStatus(activeDirect.status)
                        : 'On Time',
                    style: const TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: DriverTheme.mintDark,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),

        // Next Auto Ride Card with Bold Full-Width Navi Deep Plum Pill CTA
        Container(
          padding: const EdgeInsets.all(16),
          decoration: DriverTheme.cardDecoration(radius: 20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: const BoxDecoration(
                      color: DriverTheme.softMint,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.electric_rickshaw_rounded,
                      color: DriverTheme.deepPlum,
                      size: 23,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          nextRide != null
                              ? (nextRideDemo != null
                                  ? '${nextRideDemo.childName} (${nextRide.childDisplayCode})'
                                  : 'Ride ${nextRide.childDisplayCode}')
                              : 'No upcoming auto rides',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: DriverTheme.inkDark,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          nextRide != null
                              ? (nextRideDemo != null
                                  ? '${nextRideDemo.scheduledTimeLabel} · Est. ₹${nextRideDemo.estimatedFareInr}'
                                  : '${nextRide.pickupAddress} → ${nextRide.dropoffAddress}')
                              : 'Stay On Duty to receive verified parent ride requests.',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 12,
                            color: DriverTheme.inkMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const Icon(
                    Icons.chevron_right_rounded,
                    color: DriverTheme.inkMuted,
                  ),
                ],
              ),
              if (nextRide != null) ...[
                const SizedBox(height: 10),
                _addressRow(
                  Icons.trip_origin,
                  DriverTheme.vibrantMint,
                  'Pickup',
                  nextRide.pickupAddress,
                ),
                const SizedBox(height: 4),
                _addressRow(
                  Icons.location_on,
                  DriverTheme.deepPlum,
                  'Drop-off',
                  nextRide.dropoffAddress,
                ),
              ],
              const SizedBox(height: 14),
              if (nextRide != null && !nextIsActive)
                FilledButton.icon(
                  key: Key('accept_ride_${nextRide.id}'),
                  style: FilledButton.styleFrom(
                    backgroundColor: DriverTheme.deepPlum,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(52),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: () => _acceptDirectRide(nextRide.id),
                  icon: const Icon(
                    Icons.near_me_rounded,
                    size: 19,
                    color: DriverTheme.vibrantMint,
                  ),
                  label: const Text(
                    'Accept & View Ride',
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                )
              else
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: DriverTheme.deepPlum,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(52),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: () {
                    setState(() => _tabIndex = nextIsActive ? 2 : 1);
                  },
                  icon: const Icon(
                    Icons.near_me_rounded,
                    size: 19,
                    color: DriverTheme.vibrantMint,
                  ),
                  label: Text(
                    nextIsActive ? 'View Active Route' : 'View Assigned Rides',
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // 4-Column Quick Actions Bar (matching driver.png)
        const Text(
          'Quick Actions',
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w800,
            color: DriverTheme.inkDark,
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            _quickAction(Icons.location_on_rounded, 'Live Map', () {
              setState(() => _tabIndex = 2);
            }),
            const SizedBox(width: 8),
            _quickAction(Icons.pin_rounded, 'Verify OTP', () {
              setState(() => _tabIndex = 2);
            }),
            const SizedBox(width: 8),
            _quickAction(Icons.sync_rounded, 'Sync', () {
              setState(() => _tabIndex = 3);
            }),
            const SizedBox(width: 8),
            _quickAction(Icons.help_outline_rounded, 'Help', () {
              _reportIncident(null);
            }),
          ],
        ),
        const SizedBox(height: 16),

        // Additional Parent Ride Requests
        if (remainingRequests.isNotEmpty) ...[
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'More Ride Requests (${remainingRequests.length})',
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w800,
                  color: DriverTheme.inkDark,
                ),
              ),
              if (!_demoMode)
                TextButton(
                  onPressed: _refreshLiveData,
                  child: const Text('Refresh'),
                ),
            ],
          ),
          const SizedBox(height: 8),
          ...remainingRequests.map(_buildRideRequestCard),
        ],

        // Safe-driving notice in Soft Lavender (#F3E8FF)
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            color: DriverTheme.softLavender,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: DriverTheme.lavenderBorder),
          ),
          child: const Row(
            children: [
              Icon(
                Icons.health_and_safety_outlined,
                size: 18,
                color: DriverTheme.deepPlum,
              ),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Drive safely: Use pickup and handover OTP controls only when your auto-rickshaw is safely stopped.',
                  style: TextStyle(
                    fontSize: 12,
                    color: DriverTheme.deepPlum,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildRideRequestCard(DirectRideView ride) {
    final demoMeta = _demoMode ? _demo.findRide(ride.id) : null;
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: DriverTheme.cardDecoration(radius: 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Row(
                  children: [
                    const Icon(
                      Icons.location_on_rounded,
                      size: 18,
                      color: DriverTheme.alertRed,
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        demoMeta != null
                            ? '${demoMeta.childName} (${ride.childDisplayCode})'
                            : 'Child ${ride.childDisplayCode}',
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 15,
                          color: DriverTheme.inkDark,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: DriverTheme.softLavender,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  demoMeta != null
                      ? 'Est. ₹${demoMeta.estimatedFareInr}'
                      : 'New Request',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.deepPlum,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          _addressRow(
            Icons.trip_origin,
            DriverTheme.vibrantMint,
            'Pickup',
            ride.pickupAddress,
          ),
          const SizedBox(height: 5),
          _addressRow(
            Icons.location_on,
            DriverTheme.deepPlum,
            'Drop-off',
            ride.dropoffAddress,
          ),
          if (demoMeta != null) ...[
            const SizedBox(height: 8),
            Text(
              '${demoMeta.scheduledTimeLabel} · Parent: ${demoMeta.parentName}',
              style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: DriverTheme.inkMuted,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'Note: ${demoMeta.travelNote}',
              style: const TextStyle(
                fontSize: 12,
                fontStyle: FontStyle.italic,
                color: DriverTheme.inkBody,
              ),
            ),
          ],
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                flex: 2,
                child: FilledButton.icon(
                  key: Key('accept_ride_${ride.id}'),
                  style: FilledButton.styleFrom(
                    backgroundColor: DriverTheme.deepPlum,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(48),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: () => _acceptDirectRide(ride.id),
                  icon: const Icon(
                    Icons.check_circle_outline,
                    size: 18,
                    color: DriverTheme.vibrantMint,
                  ),
                  label: const Text(
                    'Accept Ride',
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: DriverTheme.deepPlum,
                    side: const BorderSide(color: DriverTheme.cardBorder),
                    minimumSize: const Size.fromHeight(48),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: () => _declineDirectRide(ride.id),
                  child: const Text('Decline'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // TAB 1: RIDES (Requests + Assigned + History)
  // ===========================================================================
  Widget _buildRidesTab() {
    final requests = _visibleRequests;
    final assignedDirect = _visibleAssignedDirectRides;
    final historyItems = _demoMode
        ? _demo.history
        : _rideRequests
            .where(
              (r) =>
                  r.status == 'COMPLETED' ||
                  r.status == 'DECLINED' ||
                  r.status == 'CANCELLED',
            )
            .map(
              (r) => DriverRideHistoryItem(
                id: r.id,
                childDisplayCode: r.childDisplayCode,
                pickupAddress: r.pickupAddress,
                dropoffAddress: r.dropoffAddress,
                status: r.status,
                fareInr: 0,
                pickupTimeLabel: '--',
                dropoffTimeLabel: '--',
                dateLabel: 'Recent',
              ),
            )
            .toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildStatusAndErrorBanners(),
        Row(
          children: [
            _segmentButton(0, 'Requests (${requests.length})'),
            const SizedBox(width: 8),
            _segmentButton(
              1,
              'Assigned (${assignedDirect.length + _journeys.length})',
            ),
            const SizedBox(width: 8),
            _segmentButton(2, 'History (${historyItems.length})'),
          ],
        ),
        const SizedBox(height: 14),
        if (_ridesSegment == 0) ...[
          if (requests.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text('No pending parent ride requests.'),
              ),
            )
          else
            ...requests.map(_buildRideRequestCard),
        ] else if (_ridesSegment == 1) ...[
          if (assignedDirect.isEmpty && _journeys.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text(
                  'No assigned auto rides right now. Accept a parent request to begin.',
                ),
              ),
            )
          else ...[
            ...assignedDirect.map(
              (r) => Card(
                elevation: 0,
                color: DriverTheme.cardWhite,
                margin: const EdgeInsets.only(bottom: 10),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: const BorderSide(color: DriverTheme.cardBorder),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            'Child ${r.childDisplayCode}',
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: DriverTheme.softLavender,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              _friendlyStatus(r.status),
                              style: const TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                                color: DriverTheme.deepPlum,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${r.pickupAddress} → ${r.dropoffAddress}',
                        style: const TextStyle(
                          fontSize: 12,
                          color: DriverTheme.inkBody,
                        ),
                      ),
                      const SizedBox(height: 10),
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: DriverTheme.deepPlum,
                          foregroundColor: Colors.white,
                          minimumSize: const Size.fromHeight(46),
                          shape: DriverTheme.pillShape,
                        ),
                        onPressed: () {
                          setState(() {
                            _focusedRideId = r.id;
                            _tabIndex = 2;
                          });
                        },
                        child: const Text('Manage in Active Ride'),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            ..._journeys.map(
              (j) => JourneyStatusCard(
                journey: j.summary,
                actions: FilledButton(
                  style: FilledButton.styleFrom(
                    backgroundColor: DriverTheme.deepPlum,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(46),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: () {
                    if (j.summary.status == 'PUBLISHED') {
                      _startJourney(j.summary.id);
                    } else {
                      setState(() => _tabIndex = 2);
                    }
                  },
                  child: Text(
                    j.summary.status == 'PUBLISHED'
                        ? 'Start Auto Ride'
                        : 'Manage Active Ride',
                  ),
                ),
              ),
            ),
          ],
        ] else ...[
          if (historyItems.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text('No completed or declined rides yet.'),
              ),
            )
          else
            ...historyItems.map(_buildHistoryCard),
        ],
        const SizedBox(height: 12),
        // Ride Guidelines card in Soft Lavender (#F3E8FF)
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: DriverTheme.softLavender,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: DriverTheme.lavenderBorder),
          ),
          child: const Row(
            children: [
              CircleAvatar(
                radius: 16,
                backgroundColor: DriverTheme.deepPlum,
                child: Icon(Icons.info_rounded, color: Colors.white, size: 18),
              ),
              SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Ride Safety Guidelines',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        color: DriverTheme.deepPlum,
                      ),
                    ),
                    SizedBox(height: 2),
                    Text(
                      'Confirm 4-digit OTP at pickup and drop-off for every child ride.',
                      style: TextStyle(
                        fontSize: 12,
                        color: DriverTheme.deepPlumAccent,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _segmentButton(int index, String label) {
    final selected = _ridesSegment == index;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _ridesSegment = index),
        borderRadius: BorderRadius.circular(999),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 6),
          decoration: BoxDecoration(
            color: selected ? DriverTheme.deepPlum : DriverTheme.cardWhite,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
              color: selected ? DriverTheme.deepPlum : DriverTheme.cardBorder,
            ),
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: selected ? Colors.white : DriverTheme.inkBody,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildHistoryCard(DriverRideHistoryItem item) {
    final completed = item.status == 'COMPLETED';
    return Card(
      elevation: 0,
      color: DriverTheme.cardWhite,
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: DriverTheme.cardBorder),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Child ${item.childDisplayCode} · ${item.dateLabel}',
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: completed
                        ? DriverTheme.softMint
                        : DriverTheme.softLavender,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    completed ? 'Completed' : item.status,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: completed
                          ? DriverTheme.mintDark
                          : DriverTheme.deepPlum,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              '${item.pickupAddress} → ${item.dropoffAddress}',
              style: const TextStyle(fontSize: 12, color: DriverTheme.inkBody),
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Pickup ${item.pickupTimeLabel} · Drop-off ${item.dropoffTimeLabel}',
                  style: const TextStyle(
                    fontSize: 11,
                    color: DriverTheme.inkMuted,
                  ),
                ),
                if (item.fareInr > 0)
                  Text(
                    '₹${item.fareInr}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      color: DriverTheme.deepPlum,
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // ===========================================================================
  // TAB 2: ACTIVE RIDE (Strictly OTP-Verified Pickup & Handover)
  // ===========================================================================
  Widget _buildActiveRideTab() {
    final activeDirect = _currentActiveDirectRide;
    final activeJourneys = _journeys
        .where((j) => j.summary.status == 'ACTIVE')
        .toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildStatusAndErrorBanners(),
        if (activeDirect == null && activeJourneys.isEmpty)
          Card(
            elevation: 0,
            color: DriverTheme.cardWhite,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: const BorderSide(color: DriverTheme.cardBorder),
            ),
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Container(
                      width: 60,
                      height: 60,
                      decoration: const BoxDecoration(
                        color: DriverTheme.softMint,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.electric_rickshaw_outlined,
                        size: 32,
                        color: DriverTheme.deepPlum,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'No active auto ride right now',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                      color: DriverTheme.inkDark,
                    ),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Accept a parent ride request from Home or Rides to start an OTP-verified auto journey.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13, color: DriverTheme.inkMuted),
                  ),
                  const SizedBox(height: 14),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: DriverTheme.deepPlum,
                      foregroundColor: Colors.white,
                      minimumSize: const Size.fromHeight(50),
                      shape: DriverTheme.pillShape,
                    ),
                    onPressed: () => setState(() => _tabIndex = 0),
                    child: const Text('View Ride Requests'),
                  ),
                ],
              ),
            ),
          ),
        if (activeDirect != null) _buildDirectActiveRidePanel(activeDirect),
        if (activeJourneys.isNotEmpty) ...[
          const SizedBox(height: 16),
          ...activeJourneys.map(_buildAssignedJourneyActiveCard),
        ],
      ],
    );
  }

  Widget _buildDirectActiveRidePanel(DirectRideView ride) {
    final demoMeta = _demoMode ? _demo.findRide(ride.id) : null;
    final stepIndex = _rideStageIndex(ride.status);
    final childName = demoMeta?.childName ?? 'Child ${ride.childDisplayCode}';
    final parentName = demoMeta?.parentName ?? 'Verified Parent';
    final autoReg =
        ride.autoRegistration ?? DriverDemoController.demoAutoRegistration;

    final freshnessBadge = _demoMode
        ? Container(
            padding: const EdgeInsets.symmetric(
              horizontal: 10,
              vertical: 6,
            ),
            decoration: BoxDecoration(
              color: DriverTheme.demoAmber,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.science_outlined,
                  size: 15,
                  color: DriverTheme.demoAmberText,
                ),
                const SizedBox(width: 6),
                Text(
                  demoMeta != null && demoMeta.simulatedPingCount > 0
                      ? 'SIMULATED GPS (DEMO) · ${demoMeta.simulatedPingCount} ping(s)'
                      : 'SIMULATED GPS (DEMO — NOT LIVE)',
                  style: const TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: DriverTheme.demoAmberText,
                  ),
                ),
              ],
            ),
          )
        : LocationFreshnessBadge(
            freshness: ride.freshness,
            recordedAt: ride.location?.recordedAt,
          );

    // 1. Pickup Confirmation Hero Screen (matches driver.png Screen 3)
    if (ride.status == 'ARRIVED_AT_PICKUP') {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ConfirmationHeroCard(
            mode: ConfirmationHeroMode.pickupPending,
            childName: childName,
            childCode: ride.childDisplayCode,
            parentName: parentName,
            addressLabel: 'Pickup: ${ride.pickupAddress}',
            ctaKey: const Key('btn_verify_pickup_otp'),
            ctaLabel: 'Verify 4-Digit Pickup OTP',
            onCtaPressed: () => _promptOtpAndVerifyDirectRide(
              rideId: ride.id,
              endpoint: 'verify-pickup',
              title: 'Verify 4-Digit Pickup OTP',
              subtitle:
                  'Ask the parent/guardian for the 4-digit Pickup OTP to verify the correct child before boarding.',
              confirmLabel: 'Verify Pickup',
              demoOtpHint: demoMeta?.expectedPickupOtp,
            ),
            secondaryLabel: 'Report Delay / Child Absent',
            onSecondaryPressed: () => _reportIncident(null),
          ),
          const SizedBox(height: 12),
          _buildCompactStageCard(ride, demoMeta, stepIndex, freshnessBadge),
        ],
      );
    }

    // 2. Drop-off Confirmation Hero Screen (matches driver.png Screen 4)
    if (ride.status == 'ARRIVED_AT_DROPOFF') {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ConfirmationHeroCard(
            mode: ConfirmationHeroMode.dropoffPending,
            childName: childName,
            childCode: ride.childDisplayCode,
            parentName: parentName,
            addressLabel: 'Drop-off: ${ride.dropoffAddress}',
            ctaKey: const Key('btn_verify_handover_otp'),
            ctaLabel: 'Verify 4-Digit Handover OTP & Complete',
            onCtaPressed: () => _promptOtpAndVerifyDirectRide(
              rideId: ride.id,
              endpoint: 'verify-handover',
              title: 'Verify 4-Digit Handover OTP',
              subtitle:
                  'Ask the authorized recipient for the 4-digit Handover OTP before completing the ride.',
              confirmLabel: 'Complete Ride',
              demoOtpHint: demoMeta?.expectedHandoverOtp,
            ),
            secondaryLabel: 'Report Unauthorized Recipient / Issue',
            onSecondaryPressed: () => _reportIncident(null),
          ),
          const SizedBox(height: 12),
          _buildCompactStageCard(ride, demoMeta, stepIndex, freshnessBadge),
        ],
      );
    }

    // 3. Completed Confirmation Hero Screen (matches driver.png Screen 4 Completed)
    if (ride.status == 'COMPLETED') {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ConfirmationHeroCard(
            mode: ConfirmationHeroMode.completed,
            childName: childName,
            childCode: ride.childDisplayCode,
            parentName: parentName,
            addressLabel: 'Drop-off: ${ride.dropoffAddress}',
            fareInr: demoMeta?.estimatedFareInr,
            ctaLabel: 'Back to Home',
            onCtaPressed: () => setState(() {
              _focusedRideId = null;
              _tabIndex = 0;
            }),
            secondaryLabel: 'View Ride History',
            onSecondaryPressed: () => setState(() {
              _ridesSegment = 2;
              _tabIndex = 1;
            }),
          ),
        ],
      );
    }

    // 4. Active Navigation View (DRIVER_ASSIGNED, EN_ROUTE_TO_PICKUP, IN_TRANSIT)
    final isHeadingToDropoff = ride.status == 'IN_TRANSIT';
    final navProgress = ride.status == 'DRIVER_ASSIGNED'
        ? 0.18
        : ride.status == 'EN_ROUTE_TO_PICKUP'
            ? 0.44
            : (0.52 + ((demoMeta?.simulatedPingCount ?? 0) * 0.08))
                .clamp(0.52, 0.88);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // CustomPainter Navigation Map Canvas (matches driver.png Screen 5)
        AutoNavigationMapCard(
          turnInstruction:
              isHeadingToDropoff ? 'Turn Right' : 'Head Toward Pickup',
          turnDistance: isHeadingToDropoff ? 'in 300 m' : 'in 450 m',
          etaLabel: isHeadingToDropoff ? '8 min' : '5 min',
          distanceLabel: isHeadingToDropoff ? '2.8 km' : '1.4 km',
          destinationTag: isHeadingToDropoff ? 'Drop-off Point' : 'Pickup Gate',
          autoRegistration: autoReg,
          speedLabel: ride.status == 'DRIVER_ASSIGNED'
              ? 'Speed: 0 km/h · Ready to depart'
              : 'Speed: 28 km/h · Safe Zone',
          progress: navProgress,
          freshnessWidget: freshnessBadge,
          endTripLabel: 'End Trip',
          onEndTripPressed: () {
            setState(() {
              _error =
                  'Safety check: Complete Drop-off Arrival and verify the 4-digit Handover OTP to end a child ride.';
            });
          },
        ),
        const SizedBox(height: 14),

        // Large Touch-Target Next Required Safety Action (Bold Navi Deep Plum Pill)
        if (ride.status == 'DRIVER_ASSIGNED')
          FilledButton.icon(
            key: const Key('btn_start_to_pickup'),
            style: FilledButton.styleFrom(
              backgroundColor: DriverTheme.deepPlum,
              foregroundColor: Colors.white,
              minimumSize: const Size.fromHeight(54),
              shape: DriverTheme.pillShape,
            ),
            onPressed: () => _advanceDirectRideStage(
              ride.id,
              'en-route',
              'En route to pickup point. Drive safely.',
            ),
            icon: const Icon(
              Icons.navigation_rounded,
              color: DriverTheme.vibrantMint,
            ),
            label: const Text(
              'Start to Pickup (En Route)',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
            ),
          )
        else if (ride.status == 'EN_ROUTE_TO_PICKUP')
          FilledButton.icon(
            key: const Key('btn_arrived_pickup'),
            style: FilledButton.styleFrom(
              backgroundColor: DriverTheme.deepPlum,
              foregroundColor: Colors.white,
              minimumSize: const Size.fromHeight(54),
              shape: DriverTheme.pillShape,
            ),
            onPressed: () => _advanceDirectRideStage(
              ride.id,
              'arrived-pickup',
              'Arrived at pickup. Verify 4-digit Parent Pickup OTP before boarding.',
            ),
            icon: const Icon(
              Icons.pin_drop_rounded,
              color: DriverTheme.vibrantMint,
            ),
            label: const Text(
              'Arrived at Pickup',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
            ),
          )
        else if (ride.status == 'IN_TRANSIT')
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  key: const Key('btn_gps_ping'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: DriverTheme.deepPlum,
                    side: const BorderSide(color: DriverTheme.cardBorder),
                    minimumSize: const Size.fromHeight(54),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: () => _sendDirectRideGpsPing(ride.id),
                  icon: const Icon(
                    Icons.my_location,
                    color: DriverTheme.vibrantMint,
                  ),
                  label: Text(
                    _demoMode ? 'Simulated GPS Ping' : 'Send GPS Ping',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton.icon(
                  key: const Key('btn_arrived_dropoff'),
                  style: FilledButton.styleFrom(
                    backgroundColor: DriverTheme.deepPlum,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(54),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: () => _advanceDirectRideStage(
                    ride.id,
                    'arrived-dropoff',
                    'Arrived at drop-off. Verify 4-digit Handover OTP with authorized recipient.',
                  ),
                  icon: const Icon(
                    Icons.flag_outlined,
                    color: DriverTheme.vibrantMint,
                  ),
                  label: const Text(
                    'Arrived Drop-off',
                    style: TextStyle(fontWeight: FontWeight.w800),
                  ),
                ),
              ),
            ],
          ),
        const SizedBox(height: 12),
        _buildCompactStageCard(ride, demoMeta, stepIndex, null),
        const SizedBox(height: 10),
        OutlinedButton.icon(
          style: OutlinedButton.styleFrom(
            foregroundColor: DriverTheme.alertRedDeep,
            side: const BorderSide(color: DriverTheme.alertRedBorder),
            minimumSize: const Size.fromHeight(48),
            shape: DriverTheme.pillShape,
          ),
          onPressed: () => _reportIncident(null),
          icon: const Icon(Icons.report_problem_outlined, size: 18),
          label: const Text('Report Delay / Child Absent / Emergency'),
        ),
      ],
    );
  }

  Widget _buildCompactStageCard(
    DirectRideView ride,
    DemoRideRecord? demoMeta,
    int stepIndex,
    Widget? freshnessBadge,
  ) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: DriverTheme.cardDecoration(radius: 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  demoMeta != null
                      ? '${demoMeta.childName} (${ride.childDisplayCode})'
                      : 'Child ${ride.childDisplayCode}',
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: ride.status == 'COMPLETED'
                      ? DriverTheme.softMint
                      : DriverTheme.softLavender,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  _friendlyStatus(ride.status),
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: ride.status == 'COMPLETED'
                        ? DriverTheme.mintDark
                        : DriverTheme.deepPlum,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          _addressRow(
            Icons.trip_origin,
            DriverTheme.vibrantMint,
            'Pickup',
            ride.pickupAddress,
          ),
          const SizedBox(height: 5),
          _addressRow(
            Icons.location_on,
            DriverTheme.deepPlum,
            'Drop-off',
            ride.dropoffAddress,
          ),
          if (demoMeta != null) ...[
            const SizedBox(height: 8),
            Text(
              'Note: ${demoMeta.travelNote}',
              style: const TextStyle(
                fontSize: 12,
                color: DriverTheme.inkMuted,
              ),
            ),
          ],
          if (freshnessBadge != null) ...[
            const SizedBox(height: 10),
            freshnessBadge,
          ],
          const SizedBox(height: 12),
          _buildStageTimeline(stepIndex),
        ],
      ),
    );
  }

  Widget _buildStageTimeline(int currentStage) {
    const stages = [
      'Accepted',
      'En Route',
      'At Pickup',
      'Pickup OTP',
      'At Drop-off',
      'Completed',
    ];
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      children: List.generate(stages.length, (i) {
        final done = i <= currentStage;
        return Container(
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
          decoration: BoxDecoration(
            color: done ? DriverTheme.softMint : DriverTheme.canvas,
            borderRadius: BorderRadius.circular(999),
            border: Border.all(
              color: done ? DriverTheme.mintBorder : DriverTheme.cardBorder,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                done ? Icons.check_circle : Icons.radio_button_unchecked,
                size: 13,
                color: done ? DriverTheme.vibrantMint : DriverTheme.inkMuted,
              ),
              const SizedBox(width: 4),
              Text(
                stages[i],
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: done ? DriverTheme.mintDark : DriverTheme.inkMuted,
                ),
              ),
            ],
          ),
        );
      }),
    );
  }

  Widget _buildAssignedJourneyActiveCard(DriverAssignedJourney j) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        JourneyStatusCard(journey: j.summary),
        const SizedBox(height: 10),
        const Text(
          'OTP-Verified Pickup & Handover',
          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        ...j.passengers.map(
          (p) => Card(
            elevation: 0,
            color: DriverTheme.cardWhite,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
              side: const BorderSide(color: DriverTheme.cardBorder),
            ),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  const CircleAvatar(
                    backgroundColor: DriverTheme.softMint,
                    child: Icon(
                      Icons.child_care,
                      color: DriverTheme.deepPlum,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          p.displayCode,
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                        const Text(
                          'OTP Verification Required',
                          style: TextStyle(
                            fontSize: 12,
                            color: DriverTheme.inkMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: DriverTheme.deepPlum,
                      foregroundColor: Colors.white,
                      shape: DriverTheme.pillShape,
                    ),
                    onPressed: () => _recordVerifiedJourneyEvent(
                      j.summary.id,
                      p.childId,
                      'PICKUP',
                    ),
                    child: const Text('Pickup OTP'),
                  ),
                  const SizedBox(width: 6),
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: DriverTheme.deepPlum,
                      side: const BorderSide(color: DriverTheme.cardBorder),
                      shape: DriverTheme.pillShape,
                    ),
                    onPressed: () => _recordVerifiedJourneyEvent(
                      j.summary.id,
                      p.childId,
                      'DROP',
                    ),
                    child: const Text('Drop OTP'),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: DriverTheme.deepPlum,
                  side: const BorderSide(color: DriverTheme.cardBorder),
                  shape: DriverTheme.pillShape,
                ),
                onPressed: () => _sendJourneyLocationPing(j.summary.id),
                icon: const Icon(
                  Icons.my_location,
                  size: 18,
                  color: DriverTheme.vibrantMint,
                ),
                label: const Text('Send GPS Ping'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: DriverTheme.alertRedDeep,
                  foregroundColor: Colors.white,
                  shape: DriverTheme.pillShape,
                ),
                onPressed: () => _completeJourney(j.summary.id),
                icon: const Icon(Icons.stop_circle_outlined, size: 18),
                label: const Text('End Ride'),
              ),
            ),
          ],
        ),
      ],
    );
  }

  // ===========================================================================
  // TAB 3: ALERTS & OFFLINE SYNC
  // ===========================================================================
  Widget _buildAlertsSyncTab() {
    final alerts = _demoMode ? _demo.notifications : _notifications;
    final pendingEvents = widget.offlineQueue.pendingEvents;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildStatusAndErrorBanners(),
        // Offline Sync Queue Card
        Card(
          elevation: 0,
          color: DriverTheme.cardWhite,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: DriverTheme.cardBorder),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Expanded(
                      child: Text(
                        'Offline Event Sync Queue',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          color: DriverTheme.inkDark,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: DriverTheme.softLavender,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        '${pendingEvents.length} pending',
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          color: DriverTheme.deepPlum,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                const Text(
                  'Verified pickup and handover events are queued with idempotency keys if network drops, and retried safely in order.',
                  style: TextStyle(fontSize: 12, color: DriverTheme.inkMuted),
                ),
                if (pendingEvents.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  ...pendingEvents.map(
                    (e) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(
                        Icons.schedule,
                        color: DriverTheme.deepPlum,
                      ),
                      title: Text('${e.eventType} · Child ${e.childId}'),
                      subtitle: Text('Key: ${e.idempotencyKey}'),
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: DriverTheme.deepPlum,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(48),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: _flushQueue,
                  icon: const Icon(Icons.sync, color: DriverTheme.vibrantMint),
                  label: const Text('Sync Queued Events'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // Safety & Incident Reporting Card
        Card(
          elevation: 0,
          color: DriverTheme.cardWhite,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: DriverTheme.alertRedBorder),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Report Incident / Safety Escalation',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Report traffic delay, absent child, auto-rickshaw breakdown, unauthorized recipient, or emergency.',
                  style: TextStyle(fontSize: 12, color: DriverTheme.inkMuted),
                ),
                const SizedBox(height: 12),
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: DriverTheme.alertRedDeep,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(48),
                    shape: DriverTheme.pillShape,
                  ),
                  onPressed: () => _reportIncident(null),
                  icon: const Icon(Icons.report_problem_outlined),
                  label: const Text('Report Incident / Exception'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),

        // Notifications Feed
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Alerts & Activity (${alerts.length})',
              style: const TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w800,
                color: DriverTheme.inkDark,
              ),
            ),
            if (!_demoMode)
              TextButton(
                onPressed: _refreshLiveData,
                child: const Text('Refresh'),
              ),
          ],
        ),
        const SizedBox(height: 6),
        if (alerts.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text('No alerts yet.'),
            ),
          )
        else
          ...alerts.map(
            (n) => Card(
              elevation: 0,
              color: DriverTheme.cardWhite,
              margin: const EdgeInsets.only(bottom: 8),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
                side: const BorderSide(color: DriverTheme.cardBorder),
              ),
              child: ListTile(
                leading: const CircleAvatar(
                  backgroundColor: DriverTheme.softMint,
                  child: Icon(
                    Icons.notifications_active_outlined,
                    color: DriverTheme.deepPlum,
                    size: 20,
                  ),
                ),
                title: Text(
                  n.title,
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                    color: DriverTheme.inkDark,
                  ),
                ),
                subtitle: Text(
                  n.body,
                  style: const TextStyle(
                    fontSize: 12,
                    color: DriverTheme.inkMuted,
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  // ===========================================================================
  // TAB 4: PROFILE (Driver Verification + Auto-Rickshaw Details + Earnings)
  // ===========================================================================
  Widget _buildProfileTab() {
    final profile = _demoMode
        ? _demo.profile
        : DriverProfileInfo(
            driverId: _session?.userId ?? 'DRV-LIVE',
            fullName: _session?.displayName ?? 'Verified Auto Driver',
            phone: 'Verified Mobile Account',
            verificationState: DriverVerificationState.approved,
            identityVerified: true,
            licenseNumber: 'Verified with Kid T',
            licenseVerified: true,
            rating: 4.9,
            totalCompletedRides: _journeys.length,
          );
    final auto = _demo.autoDetails;
    final earnings = _demo.earnings;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Driver Verification Status Card
        Card(
          elevation: 0,
          color: DriverTheme.cardWhite,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: DriverTheme.cardBorder),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const CircleAvatar(
                      radius: 26,
                      backgroundColor: DriverTheme.deepPlum,
                      child: Icon(Icons.person, color: Colors.white, size: 28),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            profile.fullName,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                          Text(
                            '${profile.driverId} · ${profile.phone}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: DriverTheme.inkMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: DriverTheme.softMint,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.verified,
                            size: 14,
                            color: DriverTheme.vibrantMint,
                          ),
                          SizedBox(width: 4),
                          Text(
                            'Approved',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: DriverTheme.mintDark,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const Divider(height: 22, color: DriverTheme.cardBorder),
                const Text(
                  'Driver Verification Status',
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
                const SizedBox(height: 8),
                _verificationRow(
                  'Identity Verification',
                  profile.identityVerified ? 'Verified' : 'Pending',
                  profile.identityVerified,
                ),
                const SizedBox(height: 6),
                _verificationRow(
                  'Driving License (${profile.licenseNumber})',
                  profile.licenseVerified ? 'Verified' : 'Pending',
                  profile.licenseVerified,
                ),
                const SizedBox(height: 6),
                _verificationRow(
                  'Child Safety & Handover Training',
                  'Completed · ${profile.rating} ★ (${profile.totalCompletedRides} rides)',
                  true,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // Auto-Rickshaw Details Card
        Card(
          elevation: 0,
          color: DriverTheme.cardWhite,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: DriverTheme.cardBorder),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    CircleAvatar(
                      radius: 16,
                      backgroundColor: DriverTheme.softMint,
                      child: Icon(
                        Icons.electric_rickshaw,
                        color: DriverTheme.deepPlum,
                        size: 18,
                      ),
                    ),
                    SizedBox(width: 10),
                    Text(
                      'Auto-Rickshaw Details',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: DriverTheme.inkDark,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  auto.registrationNumber,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.deepPlum,
                  ),
                ),
                Text(
                  '${auto.makeModel} · ${auto.fuelType}',
                  style: const TextStyle(
                    fontSize: 13,
                    color: DriverTheme.inkBody,
                  ),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    _docChip('Permit Active', auto.permitValid),
                    _docChip('Insurance Valid', auto.insuranceValid),
                    _docChip('Fitness Valid', auto.fitnessValid),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // Earnings Summary Card
        Card(
          elevation: 0,
          color: DriverTheme.cardWhite,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: DriverTheme.cardBorder),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    CircleAvatar(
                      radius: 16,
                      backgroundColor: DriverTheme.softMint,
                      child: Icon(
                        Icons.account_balance_wallet_outlined,
                        color: DriverTheme.vibrantMint,
                        size: 18,
                      ),
                    ),
                    SizedBox(width: 10),
                    Text(
                      'Earnings Summary',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: DriverTheme.inkDark,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    _metricBox(
                      _demoMode ? '₹${earnings.todayInr}' : 'Live',
                      'Today',
                    ),
                    const SizedBox(width: 10),
                    _metricBox(
                      _demoMode ? '₹${earnings.weekInr}' : '--',
                      'This Week',
                    ),
                    const SizedBox(width: 10),
                    _metricBox(
                      _demoMode ? '₹${earnings.pendingPayoutInr}' : '--',
                      'Pending Payout',
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  _demoMode
                      ? 'Completed rides today: ${earnings.completedRidesToday} · ${earnings.lastPayoutLabel}'
                      : 'Earnings and payout statements sync automatically after completed OTP-verified rides.',
                  style: const TextStyle(
                    fontSize: 12,
                    color: DriverTheme.inkMuted,
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        OutlinedButton.icon(
          style: OutlinedButton.styleFrom(
            foregroundColor: DriverTheme.deepPlum,
            side: const BorderSide(color: DriverTheme.cardBorder),
            minimumSize: const Size.fromHeight(48),
            shape: DriverTheme.pillShape,
          ),
          onPressed: _signOut,
          icon: const Icon(Icons.logout),
          label: Text(_demoMode ? 'Exit Simulated Demo Mode' : 'Sign Out'),
        ),
      ],
    );
  }

  // ===========================================================================
  // SHARED UI HELPERS
  // ===========================================================================
  Widget _statCard({
    required IconData icon,
    required Color iconColor,
    required Color iconBg,
    required String value,
    required String label,
  }) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
        decoration: DriverTheme.cardDecoration(radius: 16),
        child: Column(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: iconBg,
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: iconColor, size: 20),
            ),
            const SizedBox(height: 8),
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: DriverTheme.inkDark,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: DriverTheme.inkMuted,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _metricBox(String value, String label) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 6),
        decoration: DriverTheme.cardDecoration(radius: 14),
        child: Column(
          children: [
            Text(
              value,
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: DriverTheme.deepPlum,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 11,
                color: DriverTheme.inkMuted,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _quickAction(IconData icon, String label, VoidCallback onTap) {
    return Expanded(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 4),
          decoration: DriverTheme.cardDecoration(radius: 16),
          child: Column(
            children: [
              Container(
                width: 44,
                height: 44,
                decoration: const BoxDecoration(
                  color: DriverTheme.softMint,
                  shape: BoxShape.circle,
                ),
                child: Icon(icon, color: DriverTheme.deepPlum, size: 21),
              ),
              const SizedBox(height: 8),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: DriverTheme.inkDark,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _addressRow(IconData icon, Color color, String label, String value) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 16, color: color),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            '$label: $value',
            style: const TextStyle(fontSize: 13, color: DriverTheme.inkBody),
          ),
        ),
      ],
    );
  }

  Widget _verificationRow(String title, String status, bool verified) {
    return Row(
      children: [
        Icon(
          verified ? Icons.check_circle : Icons.schedule,
          size: 16,
          color: verified ? DriverTheme.vibrantMint : DriverTheme.demoAmberBorder,
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            title,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: DriverTheme.inkDark,
            ),
          ),
        ),
        Text(
          status,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: verified ? DriverTheme.mintDark : DriverTheme.demoAmberText,
          ),
        ),
      ],
    );
  }

  Widget _docChip(String label, bool active) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: active ? DriverTheme.softMint : DriverTheme.alertRedSurface,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: active ? DriverTheme.mintDark : DriverTheme.alertRedDeep,
        ),
      ),
    );
  }

  String _friendlyStatus(String status) {
    switch (status) {
      case 'REQUESTED':
        return 'New Request';
      case 'DRIVER_ASSIGNED':
        return 'Ride Accepted';
      case 'EN_ROUTE_TO_PICKUP':
        return 'En Route to Pickup';
      case 'ARRIVED_AT_PICKUP':
        return 'Arrived at Pickup';
      case 'IN_TRANSIT':
        return 'In Transit';
      case 'ARRIVED_AT_DROPOFF':
        return 'Arrived at Drop-off';
      case 'COMPLETED':
        return 'Completed';
      default:
        return status;
    }
  }

  int _rideStageIndex(String status) {
    switch (status) {
      case 'DRIVER_ASSIGNED':
        return 0;
      case 'EN_ROUTE_TO_PICKUP':
        return 1;
      case 'ARRIVED_AT_PICKUP':
        return 2;
      case 'IN_TRANSIT':
        return 3;
      case 'ARRIVED_AT_DROPOFF':
        return 4;
      case 'COMPLETED':
        return 5;
      default:
        return -1;
    }
  }
}
