import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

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
  AuthSession? _session;
  int _tabIndex = 0;
  bool _onDuty = true;
  List<DriverAssignedJourney> _journeys = const [];
  List<DirectRideView> _rideRequests = const [];
  String? _error;
  String? _statusNote;

  Future<void> _signIn({
    required String email,
    required String password,
    String? organizationSlug,
  }) async {
    setState(() => _error = null);
    try {
      final session = await widget.apiClient.login(
        email: email,
        password: password,
        organizationSlug: organizationSlug,
      );
      setState(() => _session = session);
      await _refreshJourneys();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _refreshJourneys() async {
    try {
      final results = await Future.wait([
        widget.apiClient.listDriverJourneys(),
        widget.apiClient.listDriverRideRequests(),
      ]);
      setState(() {
        _journeys = results[0] as List<DriverAssignedJourney>;
        _rideRequests = results[1] as List<DirectRideView>;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _promptOtpAndVerify(
    String rideId,
    String endpoint,
    String title,
  ) async {
    final codeCtrl = TextEditingController();
    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: TextField(
          controller: codeCtrl,
          keyboardType: TextInputType.number,
          maxLength: 4,
          decoration: const InputDecoration(
            labelText: 'Enter 4-digit Parent / Recipient OTP',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Verify'),
          ),
        ],
      ),
    );
    if (submitted == true && codeCtrl.text.trim().length == 4) {
      setState(() => _error = null);
      try {
        await widget.apiClient.verifyRideCode(
          rideId,
          endpoint,
          codeCtrl.text.trim(),
        );
        setState(() => _statusNote = '$title succeeded.');
        await _refreshJourneys();
      } catch (e) {
        setState(() => _error = e.toString());
      }
    }
    codeCtrl.dispose();
  }

  Future<void> _startJourney(String journeyId) async {
    setState(() => _error = null);
    try {
      await widget.apiClient.startJourney(journeyId);
      setState(() {
        _statusNote = 'Auto ride started — live GPS sharing active.';
        _tabIndex = 2;
      });
      await _refreshJourneys();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _recordEvent(
    String journeyId,
    String childId,
    String eventType,
  ) async {
    widget.offlineQueue.enqueue(
      journeyId: journeyId,
      childId: childId,
      eventType: eventType,
    );
    await _flushQueue();
  }

  Future<void> _flushQueue() async {
    setState(() => _error = null);
    try {
      final flushed = await widget.offlineQueue.flush(
        widget.apiClient.recordPickupDrop,
      );
      setState(() => _statusNote = 'Confirmed & synced $flushed event(s). Parent notified.');
    } catch (e) {
      setState(
        () => _error =
            'Offline — ${widget.offlineQueue.pendingCount} event(s) queued safely for retry.',
      );
    }
  }

  Future<void> _sendLocationPing(String journeyId) async {
    setState(() => _error = null);
    try {
      await widget.apiClient.submitLocation(
        journeyId: journeyId,
        latitude: 12.9716,
        longitude: 77.5946,
        accuracyMeters: 8.0,
      );
      setState(() => _statusNote = 'Live auto GPS ping sent to parents.');
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _reportIncident(String? journeyId) async {
    await showDialog<bool>(
      context: context,
      builder: (_) => IncidentReportDialog(
        onSubmit: ({required category, required summary}) =>
            widget.apiClient.reportIncident(
          journeyId: journeyId,
          category: category,
          summary: summary,
        ),
      ),
    );
  }

  Future<void> _completeJourney(String journeyId) async {
    setState(() => _error = null);
    try {
      await widget.apiClient.completeJourney(journeyId);
      setState(
        () => _statusNote = 'Auto ride ended — live GPS sharing stopped.',
      );
      await _refreshJourneys();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _signOut() async {
    await widget.apiClient.logout();
    setState(() {
      _session = null;
      _journeys = const [];
      _statusNote = null;
    });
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
                      tooltip: 'Sign out',
                    )
                  : null,
            ),
            Expanded(
              child: _session == null
                  ? Center(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 420),
                        child: SingleChildScrollView(
                          padding: const EdgeInsets.all(20),
                          child: Card(
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(18),
                              side: const BorderSide(color: Color(0xFFE2E8F0)),
                            ),
                            child: Padding(
                              padding: const EdgeInsets.all(20),
                              child: SignInFormWidget(
                                roleLabel: 'Driver',
                                initialEmail: 'driver1@kidt-auto.example',
                                onSubmit: _signIn,
                                errorMessage: _error,
                              ),
                            ),
                          ),
                        ),
                      ),
                    )
                  : _tabIndex == 0
                      ? _buildHomeTab()
                      : _tabIndex == 1
                          ? _buildAssignedTripsTab()
                          : _buildActiveRideTab(),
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
                const NavigationDestination(
                  icon: Icon(Icons.route_outlined),
                  selectedIcon: Icon(Icons.route),
                  label: 'Trips',
                ),
                NavigationDestination(
                  icon: Badge(
                    isLabelVisible: widget.offlineQueue.pendingCount > 0,
                    label: Text('${widget.offlineQueue.pendingCount}'),
                    child: const Icon(Icons.electric_rickshaw_outlined),
                  ),
                  selectedIcon: const Icon(Icons.electric_rickshaw),
                  label: 'Active Ride',
                ),
              ],
            ),
    );
  }

  Widget _buildHomeTab() {
    final totalKids = _journeys.fold<int>(
      0,
      (sum, j) => sum + j.passengers.length,
    );
    final nextRide = _journeys.isNotEmpty ? _journeys.first : null;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // On Duty Card (matching driver.png)
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Row(
            children: [
              const Icon(Icons.circle, size: 12, color: Color(0xFF10B981)),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      _onDuty ? 'On Duty' : 'Off Duty',
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 15,
                      ),
                    ),
                    Text(
                      _onDuty
                          ? 'Ready for next auto ride'
                          : 'Paused for new rides',
                      style: const TextStyle(
                          fontSize: 12, color: Color(0xFF64748B)),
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
        const SizedBox(height: 14),

        // 3-Column Metrics (matching driver.png)
        Row(
          children: [
            _metricBox('${_journeys.length}', 'Trips Today'),
            const SizedBox(width: 10),
            _metricBox('$totalKids', 'Kids'),
            const SizedBox(width: 10),
            _metricBox('Verified', 'Driver ID'),
          ],
        ),
        const SizedBox(height: 16),

        // Incoming Direct Parent Ride Requests (D11–D13)
        if (_rideRequests.isNotEmpty) ...[
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Parent Ride Requests (${_rideRequests.length})',
                style:
                    const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
              ),
              TextButton(
                onPressed: _refreshJourneys,
                child: const Text('Refresh'),
              ),
            ],
          ),
          ..._rideRequests.map(
            (r) => Card(
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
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
                        Text(
                          'Child ${r.childDisplayCode}',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        Chip(
                          label: Text(r.status,
                              style: const TextStyle(fontSize: 11)),
                          visualDensity: VisualDensity.compact,
                        ),
                      ],
                    ),
                    Text(
                      '${r.pickupAddress} → ${r.dropoffAddress}',
                      style: const TextStyle(
                          fontSize: 12, color: Color(0xFF475569)),
                    ),
                    const SizedBox(height: 10),
                    if (r.status == 'REQUESTED')
                      Row(
                        children: [
                          Expanded(
                            child: FilledButton(
                              style: FilledButton.styleFrom(
                                backgroundColor: KidTBrandHeader.brandGreen,
                              ),
                              onPressed: () async {
                                await widget.apiClient.acceptRide(r.id);
                                await _refreshJourneys();
                              },
                              child: const Text('Accept Ride'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          OutlinedButton(
                            onPressed: () async {
                              await widget.apiClient.declineRide(r.id);
                              await _refreshJourneys();
                            },
                            child: const Text('Decline'),
                          ),
                        ],
                      )
                    else if (r.status == 'DRIVER_ASSIGNED')
                      FilledButton(
                        onPressed: () async {
                          await widget.apiClient
                              .advanceRideStage(r.id, 'en-route');
                          await _refreshJourneys();
                        },
                        child: const Text('Start to Pickup'),
                      )
                    else if (r.status == 'EN_ROUTE_TO_PICKUP')
                      FilledButton(
                        onPressed: () async {
                          await widget.apiClient
                              .advanceRideStage(r.id, 'arrived-pickup');
                          await _refreshJourneys();
                        },
                        child: const Text('Arrived at Pickup'),
                      )
                    else if (r.status == 'ARRIVED_AT_PICKUP')
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: KidTBrandHeader.brandGreen,
                        ),
                        onPressed: () => _promptOtpAndVerify(
                          r.id,
                          'verify-pickup',
                          'Verify Child Pickup OTP',
                        ),
                        child: const Text('Enter Pickup OTP'),
                      )
                    else if (r.status == 'IN_TRANSIT')
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton(
                              onPressed: () =>
                                  widget.apiClient.submitDirectRideLocation(
                                rideId: r.id,
                                latitude: 12.9716,
                                longitude: 77.5946,
                                accuracyMeters: 7.5,
                              ),
                              child: const Text('GPS Ping'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: FilledButton(
                              onPressed: () async {
                                await widget.apiClient
                                    .advanceRideStage(r.id, 'arrived-dropoff');
                                await _refreshJourneys();
                              },
                              child: const Text('Arrived Drop-off'),
                            ),
                          ),
                        ],
                      )
                    else if (r.status == 'ARRIVED_AT_DROPOFF')
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: KidTBrandHeader.brandBlue,
                        ),
                        onPressed: () => _promptOtpAndVerify(
                          r.id,
                          'verify-handover',
                          'Verify Authorized Handover OTP',
                        ),
                        child: const Text('Enter Handover OTP & Complete'),
                      ),
                  ],
                ),
              ),
            ),
          ),
          const SizedBox(height: 16),
        ],

        // Next Trip Card
        const Text(
          'Next Auto Ride',
          style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        if (nextRide == null)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text('No auto rides assigned right now.'),
            ),
          )
        else
          JourneyStatusCard(
            journey: nextRide.summary,
            actions: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: KidTBrandHeader.brandBlue,
                padding: const EdgeInsets.symmetric(vertical: 13),
              ),
              onPressed: () {
                if (nextRide.summary.status == 'PUBLISHED') {
                  _startJourney(nextRide.summary.id);
                } else {
                  setState(() => _tabIndex = 2);
                }
              },
              icon: const Icon(Icons.navigation),
              label: Text(
                nextRide.summary.status == 'PUBLISHED'
                    ? 'Start Auto Ride'
                    : 'Open Active Ride',
              ),
            ),
          ),
        const SizedBox(height: 16),

        // Quick Actions Row (matching driver.png)
        Row(
          children: [
            _quickAction(Icons.my_location, 'GPS', () {
              if (nextRide != null) _sendLocationPing(nextRide.summary.id);
            }),
            const SizedBox(width: 8),
            _quickAction(Icons.check_circle_outline, 'Pickups', () {
              setState(() => _tabIndex = 2);
            }),
            const SizedBox(width: 8),
            _quickAction(Icons.sync, 'Sync', _flushQueue),
            const SizedBox(width: 8),
            _quickAction(Icons.report_problem_outlined, 'Help', () {
              _reportIncident(nextRide?.summary.id);
            }),
          ],
        ),
      ],
    );
  }

  Widget _metricBox(String value, String label) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14),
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
                    fontSize: 11, fontWeight: FontWeight.w600),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildAssignedTripsTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text(
          'Assigned Auto Rides',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 10),
        if (_journeys.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text('No assigned auto rides.'),
            ),
          )
        else
          ..._journeys.map(
            (j) => JourneyStatusCard(
              journey: j.summary,
              actions: FilledButton(
                onPressed: () {
                  if (j.summary.status == 'PUBLISHED') {
                    _startJourney(j.summary.id);
                  } else {
                    setState(() => _tabIndex = 2);
                  }
                },
                child: Text(
                  j.summary.status == 'PUBLISHED'
                      ? 'Start Ride'
                      : 'Manage Active Ride',
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildActiveRideTab() {
    final active = _journeys
        .where((j) => j.summary.status == 'ACTIVE')
        .toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (_statusNote != null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFDCFCE7),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              _statusNote!,
              style: const TextStyle(
                color: Color(0xFF15803D),
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        if (_error != null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFFEE2E2),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(_error!, style: const TextStyle(color: Color(0xFF991B1B))),
          ),
        if (active.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text(
                'No active auto ride right now. Start an assigned ride from Home or Trips.',
              ),
            ),
          )
        else
          ...active.map(
            (j) => Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                JourneyStatusCard(journey: j.summary),
                const SizedBox(height: 12),
                const Text(
                  'Pickup & Drop-off Confirmation',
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
                            child: Icon(Icons.child_care,
                                color: Color(0xFF15803D)),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  p.displayCode,
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w700),
                                ),
                                Text(
                                  p.gradeOrGroup ?? 'Verified Parent Ride',
                                  style: const TextStyle(
                                      fontSize: 12, color: Color(0xFF64748B)),
                                ),
                              ],
                            ),
                          ),
                          FilledButton(
                            style: FilledButton.styleFrom(
                              backgroundColor: KidTBrandHeader.brandGreen,
                            ),
                            onPressed: () =>
                                _recordEvent(j.summary.id, p.childId, 'PICKUP'),
                            child: const Text('Pickup'),
                          ),
                          const SizedBox(width: 6),
                          OutlinedButton(
                            onPressed: () =>
                                _recordEvent(j.summary.id, p.childId, 'DROP'),
                            child: const Text('Drop'),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => _sendLocationPing(j.summary.id),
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
                        label: const Text('End Trip'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
      ],
    );
  }
}
