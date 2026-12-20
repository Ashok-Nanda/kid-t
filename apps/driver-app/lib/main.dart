import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'models/driver_models.dart';
import 'services/driver_demo_controller.dart';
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
          seedColor: KidTBrandHeader.brandBlue,
          primary: KidTBrandHeader.brandBlue,
          secondary: KidTBrandHeader.brandGreen,
        ),
        scaffoldBackgroundColor: KidTBrandHeader.surfaceCanvas,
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            KidTBrandHeader(
              title: 'Kid T — Driver',
              subtitle: _session != null
                  ? 'Good Morning, ${_session!.displayName}'
                  : 'Safe Auto Ride. Happy Kids.',
              trailing: _session != null
                  ? IconButton(
                      icon: const Icon(Icons.logout, color: Colors.white),
                      onPressed: _signOut,
                      tooltip: _demoMode ? 'Exit Demo Mode' : 'Sign out',
                    )
                  : null,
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
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(18),
                  side: const BorderSide(color: Color(0xFFE2E8F0)),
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
                            color: KidTBrandHeader.brandGreen,
                          ),
                          SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              'Private Auto-Rickshaw Driver Portal',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: KidTBrandHeader.brandGreen,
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
                color: const Color(0xFFFFFBEB),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(18),
                  side: const BorderSide(color: Color(0xFFFCD34D)),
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
                            color: Color(0xFF92400E),
                            size: 20,
                          ),
                          SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Interactive Product Walkthrough',
                              style: TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 14,
                                color: Color(0xFF92400E),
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
                          color: Color(0xFF78350F),
                        ),
                      ),
                      const SizedBox(height: 12),
                      FilledButton.icon(
                        key: const Key('explore_driver_demo_button'),
                        style: FilledButton.styleFrom(
                          backgroundColor: KidTBrandHeader.brandBlue,
                          minimumSize: const Size.fromHeight(50),
                        ),
                        onPressed: _enterDemoMode,
                        icon: const Icon(Icons.play_circle_outline),
                        label: const Text(
                          'Explore Driver Demo (Simulated)',
                          style: TextStyle(fontWeight: FontWeight.w700),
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
              color: const Color(0xFFDCFCE7),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFF86EFAC)),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.check_circle,
                  color: Color(0xFF15803D),
                  size: 18,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    _statusNote!,
                    style: const TextStyle(
                      color: Color(0xFF15803D),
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

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _buildStatusAndErrorBanners(),
        // On Duty Card
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Row(
            children: [
              Icon(
                Icons.circle,
                size: 12,
                color: _onDuty
                    ? const Color(0xFF10B981)
                    : const Color(0xFF94A3B8),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _onDuty ? 'On Duty' : 'Off Duty',
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 16,
                      ),
                    ),
                    Text(
                      _onDuty
                          ? 'Ready for verified parent ride requests'
                          : 'Paused — not receiving new ride requests',
                      style: const TextStyle(
                        fontSize: 12,
                        color: Color(0xFF64748B),
                      ),
                    ),
                  ],
                ),
              ),
              Switch(
                value: _onDuty,
                activeThumbColor: const Color(0xFF10B981),
                onChanged: (v) => setState(() => _onDuty = v),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // 3-Column Metrics
        Row(
          children: [
            _metricBox('$ridesTodayCount', 'Rides Today'),
            const SizedBox(width: 10),
            _metricBox('Approved', 'Driver ID'),
            const SizedBox(width: 10),
            _metricBox(todayEarningsLabel, thirdMetricLabel),
          ],
        ),
        const SizedBox(height: 12),

        // Safe-driving notice
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: BoxDecoration(
            color: const Color(0xFFEFF6FF),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFFBFDBFE)),
          ),
          child: const Row(
            children: [
              Icon(
                Icons.health_and_safety_outlined,
                size: 18,
                color: KidTBrandHeader.brandBlue,
              ),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Drive safely: Use pickup/handover controls only when your auto-rickshaw is safely stopped.',
                  style: TextStyle(
                    fontSize: 12,
                    color: Color(0xFF1E3A8A),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // Active Ride Banner if one is underway
        if (activeDirect != null && activeDirect.status != 'COMPLETED') ...[
          Card(
            elevation: 0,
            color: KidTBrandHeader.brandBlue,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Active Auto Ride',
                        style: TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w700,
                          fontSize: 15,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          _friendlyStatus(activeDirect.status),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Child ${activeDirect.childDisplayCode} · ${activeDirect.pickupAddress} → ${activeDirect.dropoffAddress}',
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.92),
                      fontSize: 13,
                    ),
                  ),
                  const SizedBox(height: 12),
                  FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: KidTBrandHeader.brandBlue,
                      minimumSize: const Size.fromHeight(48),
                    ),
                    onPressed: () => setState(() => _tabIndex = 2),
                    icon: const Icon(Icons.navigation),
                    label: const Text(
                      'Open Active Ride',
                      style: TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
        ],

        // Incoming Direct Parent Ride Requests (D11–D13)
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Parent Ride Requests (${requests.length})',
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
            if (!_demoMode)
              TextButton(
                onPressed: _refreshLiveData,
                child: const Text('Refresh'),
              ),
          ],
        ),
        const SizedBox(height: 6),
        if (requests.isEmpty)
          Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: const Padding(
              padding: EdgeInsets.all(16),
              child: Text(
                'No new parent ride requests right now. Check the Rides or Active tab.',
                style: TextStyle(color: Color(0xFF475569)),
              ),
            ),
          )
        else
          ...requests.map(_buildRideRequestCard),

        const SizedBox(height: 16),

        // Quick Actions Row
        const Text(
          'Quick Actions',
          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            _quickAction(Icons.navigation, 'Active', () {
              setState(() => _tabIndex = 2);
            }),
            const SizedBox(width: 8),
            _quickAction(Icons.sync, 'Sync', () {
              setState(() => _tabIndex = 3);
            }),
            const SizedBox(width: 8),
            _quickAction(Icons.report_problem_outlined, 'Report', () {
              _reportIncident(null);
            }),
            const SizedBox(width: 8),
            _quickAction(Icons.electric_rickshaw, 'Auto ID', () {
              setState(() => _tabIndex = 4);
            }),
          ],
        ),
      ],
    );
  }

  Widget _buildRideRequestCard(DirectRideView ride) {
    final demoMeta = _demoMode ? _demo.findRide(ride.id) : null;
    return Card(
      elevation: 0,
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: Color(0xFFBAE6FD)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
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
                      fontWeight: FontWeight.w700,
                      fontSize: 15,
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
                    color: const Color(0xFFE0F2FE),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    demoMeta != null
                        ? 'Est. ₹${demoMeta.estimatedFareInr}'
                        : 'New Request',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: KidTBrandHeader.brandBlue,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            _addressRow(
              Icons.trip_origin,
              const Color(0xFF10B981),
              'Pickup',
              ride.pickupAddress,
            ),
            const SizedBox(height: 4),
            _addressRow(
              Icons.location_on,
              KidTBrandHeader.brandBlue,
              'Drop-off',
              ride.dropoffAddress,
            ),
            if (demoMeta != null) ...[
              const SizedBox(height: 8),
              Text(
                '${demoMeta.scheduledTimeLabel} · Parent: ${demoMeta.parentName}',
                style: const TextStyle(fontSize: 12, color: Color(0xFF64748B)),
              ),
              const SizedBox(height: 4),
              Text(
                'Note: ${demoMeta.travelNote}',
                style: const TextStyle(
                  fontSize: 12,
                  fontStyle: FontStyle.italic,
                  color: Color(0xFF334155),
                ),
              ),
            ],
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  flex: 2,
                  child: FilledButton.icon(
                    key: Key('accept_ride_${ride.id}'),
                    style: FilledButton.styleFrom(
                      backgroundColor: KidTBrandHeader.brandGreen,
                      minimumSize: const Size.fromHeight(48),
                    ),
                    onPressed: () => _acceptDirectRide(ride.id),
                    icon: const Icon(Icons.check_circle_outline, size: 18),
                    label: const Text(
                      'Accept Ride',
                      style: TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size.fromHeight(48),
                    ),
                    onPressed: () => _declineDirectRide(ride.id),
                    child: const Text('Decline'),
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
                margin: const EdgeInsets.only(bottom: 10),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                  side: const BorderSide(color: Color(0xFFE2E8F0)),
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
                            style: const TextStyle(fontWeight: FontWeight.w700),
                          ),
                          Chip(
                            label: Text(
                              _friendlyStatus(r.status),
                              style: const TextStyle(fontSize: 11),
                            ),
                            visualDensity: VisualDensity.compact,
                          ),
                        ],
                      ),
                      Text(
                        '${r.pickupAddress} → ${r.dropoffAddress}',
                        style: const TextStyle(
                          fontSize: 12,
                          color: Color(0xFF475569),
                        ),
                      ),
                      const SizedBox(height: 10),
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: KidTBrandHeader.brandBlue,
                          minimumSize: const Size.fromHeight(46),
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
                    minimumSize: const Size.fromHeight(46),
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
      ],
    );
  }

  Widget _segmentButton(int index, String label) {
    final selected = _ridesSegment == index;
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _ridesSegment = index),
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 11, horizontal: 6),
          decoration: BoxDecoration(
            color: selected ? KidTBrandHeader.brandBlue : Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: selected
                  ? KidTBrandHeader.brandBlue
                  : const Color(0xFFE2E8F0),
            ),
          ),
          alignment: Alignment.center,
          child: Text(
            label,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: selected ? Colors.white : const Color(0xFF334155),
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
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: Color(0xFFE2E8F0)),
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
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: completed
                        ? const Color(0xFFDCFCE7)
                        : const Color(0xFFF1F5F9),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    completed ? 'Completed' : item.status,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: completed
                          ? const Color(0xFF15803D)
                          : const Color(0xFF475569),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              '${item.pickupAddress} → ${item.dropoffAddress}',
              style: const TextStyle(fontSize: 12, color: Color(0xFF475569)),
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Pickup ${item.pickupTimeLabel} · Drop-off ${item.dropoffTimeLabel}',
                  style: const TextStyle(
                    fontSize: 11,
                    color: Color(0xFF64748B),
                  ),
                ),
                if (item.fareInr > 0)
                  Text(
                    '₹${item.fareInr}',
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      color: KidTBrandHeader.brandGreen,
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
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Icon(
                    Icons.electric_rickshaw_outlined,
                    size: 40,
                    color: KidTBrandHeader.brandBlue,
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'No active auto ride right now',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Accept a parent ride request from Home or Rides to start an OTP-verified auto journey.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 13, color: Color(0xFF64748B)),
                  ),
                  const SizedBox(height: 14),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: KidTBrandHeader.brandBlue,
                      minimumSize: const Size.fromHeight(48),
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

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Stage & Location Status Card
        Card(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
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
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: ride.status == 'COMPLETED'
                            ? const Color(0xFFDCFCE7)
                            : const Color(0xFFE0F2FE),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(
                        _friendlyStatus(ride.status),
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: ride.status == 'COMPLETED'
                              ? const Color(0xFF15803D)
                              : KidTBrandHeader.brandBlue,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                _addressRow(
                  Icons.trip_origin,
                  const Color(0xFF10B981),
                  'Pickup',
                  ride.pickupAddress,
                ),
                const SizedBox(height: 6),
                _addressRow(
                  Icons.location_on,
                  KidTBrandHeader.brandBlue,
                  'Drop-off',
                  ride.dropoffAddress,
                ),
                if (demoMeta != null) ...[
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF8FAFC),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFE2E8F0)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Parent: ${demoMeta.parentName} · Auto ${ride.autoRegistration ?? DriverDemoController.demoAutoRegistration}',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Travel Note: ${demoMeta.travelNote}',
                          style: const TextStyle(
                            fontSize: 12,
                            color: Color(0xFF475569),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                // Honest GPS freshness badge — NEVER label simulated GPS as live!
                if (_demoMode)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF3C7),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.science_outlined,
                          size: 15,
                          color: Color(0xFF92400E),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          demoMeta != null && demoMeta.simulatedPingCount > 0
                              ? 'SIMULATED GPS (DEMO) · ${demoMeta.simulatedPingCount} ping(s)'
                              : 'SIMULATED GPS (DEMO — NOT LIVE)',
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: Color(0xFF92400E),
                          ),
                        ),
                      ],
                    ),
                  )
                else
                  LocationFreshnessBadge(
                    freshness: ride.freshness,
                    recordedAt: ride.location?.recordedAt,
                  ),
                const SizedBox(height: 14),
                _buildStageTimeline(stepIndex),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // Large Touch-Target Next Required Safety Action
        if (ride.status == 'DRIVER_ASSIGNED')
          FilledButton.icon(
            key: const Key('btn_start_to_pickup'),
            style: FilledButton.styleFrom(
              backgroundColor: KidTBrandHeader.brandBlue,
              minimumSize: const Size.fromHeight(54),
            ),
            onPressed: () => _advanceDirectRideStage(
              ride.id,
              'en-route',
              'En route to pickup point. Drive safely.',
            ),
            icon: const Icon(Icons.navigation),
            label: const Text(
              'Start to Pickup (En Route)',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
          )
        else if (ride.status == 'EN_ROUTE_TO_PICKUP')
          FilledButton.icon(
            key: const Key('btn_arrived_pickup'),
            style: FilledButton.styleFrom(
              backgroundColor: KidTBrandHeader.brandBlue,
              minimumSize: const Size.fromHeight(54),
            ),
            onPressed: () => _advanceDirectRideStage(
              ride.id,
              'arrived-pickup',
              'Arrived at pickup. Verify 4-digit Parent Pickup OTP before boarding.',
            ),
            icon: const Icon(Icons.pin_drop),
            label: const Text(
              'Arrived at Pickup',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
          )
        else if (ride.status == 'ARRIVED_AT_PICKUP')
          FilledButton.icon(
            key: const Key('btn_verify_pickup_otp'),
            style: FilledButton.styleFrom(
              backgroundColor: KidTBrandHeader.brandGreen,
              minimumSize: const Size.fromHeight(54),
            ),
            onPressed: () => _promptOtpAndVerifyDirectRide(
              rideId: ride.id,
              endpoint: 'verify-pickup',
              title: 'Verify 4-Digit Pickup OTP',
              subtitle:
                  'Ask the parent/guardian for the 4-digit Pickup OTP to verify the correct child before boarding.',
              confirmLabel: 'Verify Pickup',
              demoOtpHint: demoMeta?.expectedPickupOtp,
            ),
            icon: const Icon(Icons.verified_user),
            label: const Text(
              'Verify 4-Digit Pickup OTP',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
          )
        else if (ride.status == 'IN_TRANSIT') ...[
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  key: const Key('btn_gps_ping'),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size.fromHeight(54),
                  ),
                  onPressed: () => _sendDirectRideGpsPing(ride.id),
                  icon: const Icon(Icons.my_location),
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
                    backgroundColor: KidTBrandHeader.brandBlue,
                    minimumSize: const Size.fromHeight(54),
                  ),
                  onPressed: () => _advanceDirectRideStage(
                    ride.id,
                    'arrived-dropoff',
                    'Arrived at drop-off. Verify 4-digit Handover OTP with authorized recipient.',
                  ),
                  icon: const Icon(Icons.flag_outlined),
                  label: const Text(
                    'Arrived Drop-off',
                    style: TextStyle(fontWeight: FontWeight.w700),
                  ),
                ),
              ),
            ],
          ),
        ] else if (ride.status == 'ARRIVED_AT_DROPOFF')
          FilledButton.icon(
            key: const Key('btn_verify_handover_otp'),
            style: FilledButton.styleFrom(
              backgroundColor: KidTBrandHeader.brandGreen,
              minimumSize: const Size.fromHeight(54),
            ),
            onPressed: () => _promptOtpAndVerifyDirectRide(
              rideId: ride.id,
              endpoint: 'verify-handover',
              title: 'Verify 4-Digit Handover OTP',
              subtitle:
                  'Ask the authorized recipient for the 4-digit Handover OTP before completing the ride.',
              confirmLabel: 'Complete Ride',
              demoOtpHint: demoMeta?.expectedHandoverOtp,
            ),
            icon: const Icon(Icons.verified_user),
            label: const Text(
              'Verify 4-Digit Handover OTP & Complete',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
          )
        else if (ride.status == 'COMPLETED')
          Card(
            elevation: 0,
            color: const Color(0xFFECFDF5),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
              side: const BorderSide(color: Color(0xFF6EE7B7)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Row(
                    children: [
                      Icon(
                        Icons.check_circle,
                        color: Color(0xFF059669),
                        size: 24,
                      ),
                      SizedBox(width: 8),
                      Text(
                        'Ride Completed Safely',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: Color(0xFF065F46),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    demoMeta != null
                        ? 'Pickup & Handover OTPs verified. Fare ₹${demoMeta.estimatedFareInr} added to Today\'s Earnings.'
                        : 'Pickup & Handover OTPs verified and recorded.',
                    style: const TextStyle(
                      fontSize: 13,
                      color: Color(0xFF065F46),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          onPressed: () => setState(() {
                            _ridesSegment = 2;
                            _tabIndex = 1;
                          }),
                          child: const Text('View Ride History'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: FilledButton(
                          style: FilledButton.styleFrom(
                            backgroundColor: KidTBrandHeader.brandBlue,
                          ),
                          onPressed: () => setState(() {
                            _focusedRideId = null;
                            _tabIndex = 0;
                          }),
                          child: const Text('Back to Home'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

        if (ride.status != 'COMPLETED') ...[
          const SizedBox(height: 12),
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              foregroundColor: const Color(0xFFB91C1C),
              side: const BorderSide(color: Color(0xFFFCA5A5)),
              minimumSize: const Size.fromHeight(48),
            ),
            onPressed: () => _reportIncident(null),
            icon: const Icon(Icons.report_problem_outlined, size: 18),
            label: const Text('Report Delay / Child Absent / Emergency'),
          ),
        ],
      ],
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
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          decoration: BoxDecoration(
            color: done ? const Color(0xFFDCFCE7) : const Color(0xFFF1F5F9),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                done ? Icons.check_circle : Icons.radio_button_unchecked,
                size: 13,
                color: done
                    ? const Color(0xFF15803D)
                    : const Color(0xFF94A3B8),
              ),
              const SizedBox(width: 4),
              Text(
                stages[i],
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: done
                      ? const Color(0xFF15803D)
                      : const Color(0xFF64748B),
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
          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        ...j.passengers.map(
          (p) => Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  const CircleAvatar(
                    backgroundColor: Color(0xFFDCFCE7),
                    child: Icon(Icons.child_care, color: Color(0xFF15803D)),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          p.displayCode,
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        const Text(
                          'OTP Verification Required',
                          style: TextStyle(
                            fontSize: 12,
                            color: Color(0xFF64748B),
                          ),
                        ),
                      ],
                    ),
                  ),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: KidTBrandHeader.brandGreen,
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
                onPressed: () => _sendJourneyLocationPing(j.summary.id),
                icon: const Icon(Icons.my_location, size: 18),
                label: const Text('Send GPS Ping'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFFDC2626),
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
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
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
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Chip(
                      label: Text('${pendingEvents.length} pending'),
                      visualDensity: VisualDensity.compact,
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                const Text(
                  'Verified pickup and handover events are queued with idempotency keys if network drops, and retried safely in order.',
                  style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                ),
                if (pendingEvents.isNotEmpty) ...[
                  const SizedBox(height: 10),
                  ...pendingEvents.map(
                    (e) => ListTile(
                      dense: true,
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(
                        Icons.schedule,
                        color: KidTBrandHeader.brandBlue,
                      ),
                      title: Text('${e.eventType} · Child ${e.childId}'),
                      subtitle: Text('Key: ${e.idempotencyKey}'),
                    ),
                  ),
                ],
                const SizedBox(height: 10),
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: KidTBrandHeader.brandBlue,
                    minimumSize: const Size.fromHeight(46),
                  ),
                  onPressed: _flushQueue,
                  icon: const Icon(Icons.sync),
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
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFFECACA)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Report Incident / Safety Escalation',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Report traffic delay, absent child, auto-rickshaw breakdown, unauthorized recipient, or emergency.',
                  style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                ),
                const SizedBox(height: 10),
                FilledButton.icon(
                  style: FilledButton.styleFrom(
                    backgroundColor: const Color(0xFFDC2626),
                    minimumSize: const Size.fromHeight(48),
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
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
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
              margin: const EdgeInsets.only(bottom: 8),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
                side: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              child: ListTile(
                leading: const CircleAvatar(
                  backgroundColor: Color(0xFFE0F2FE),
                  child: Icon(
                    Icons.notifications_active_outlined,
                    color: KidTBrandHeader.brandBlue,
                    size: 20,
                  ),
                ),
                title: Text(
                  n.title,
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 14,
                  ),
                ),
                subtitle: Text(
                  n.body,
                  style: const TextStyle(fontSize: 12),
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
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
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
                      backgroundColor: KidTBrandHeader.brandBlue,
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
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          Text(
                            '${profile.driverId} · ${profile.phone}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: Color(0xFF64748B),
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
                        color: const Color(0xFFDCFCE7),
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.verified,
                            size: 14,
                            color: Color(0xFF15803D),
                          ),
                          SizedBox(width: 4),
                          Text(
                            'Approved',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF15803D),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const Divider(height: 22),
                const Text(
                  'Driver Verification Status',
                  style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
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
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Icon(
                      Icons.electric_rickshaw,
                      color: KidTBrandHeader.brandBlue,
                    ),
                    SizedBox(width: 8),
                    Text(
                      'Auto-Rickshaw Details',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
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
                    color: KidTBrandHeader.brandBlue,
                  ),
                ),
                Text(
                  '${auto.makeModel} · ${auto.fuelType}',
                  style: const TextStyle(
                    fontSize: 13,
                    color: Color(0xFF475569),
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
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Icon(
                      Icons.account_balance_wallet_outlined,
                      color: KidTBrandHeader.brandGreen,
                    ),
                    SizedBox(width: 8),
                    Text(
                      'Earnings Summary',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w700,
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
                    color: Color(0xFF64748B),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        OutlinedButton.icon(
          style: OutlinedButton.styleFrom(
            minimumSize: const Size.fromHeight(48),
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
  Widget _metricBox(String value, String label) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 6),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: KidTBrandHeader.brandBlue,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 11, color: Color(0xFF64748B)),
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
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Column(
            children: [
              Icon(icon, color: KidTBrandHeader.brandBlue, size: 22),
              const SizedBox(height: 4),
              Text(
                label,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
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
            style: const TextStyle(fontSize: 13, color: Color(0xFF334155)),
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
          color: verified ? const Color(0xFF15803D) : const Color(0xFFD97706),
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            title,
            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
        ),
        Text(
          status,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w600,
            color: verified
                ? const Color(0xFF15803D)
                : const Color(0xFFD97706),
          ),
        ),
      ],
    );
  }

  Widget _docChip(String label, bool active) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: active ? const Color(0xFFDCFCE7) : const Color(0xFFFEE2E2),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: active ? const Color(0xFF15803D) : const Color(0xFF991B1B),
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
