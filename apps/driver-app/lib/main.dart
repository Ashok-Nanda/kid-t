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
      title: 'Kid T — Driver App',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: KidTBrandHeader.brandGreen,
          primary: KidTBrandHeader.brandGreen,
          secondary: KidTBrandHeader.brandTeal,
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
  List<DriverAssignedJourney> _journeys = const [];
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
      final journeys = await widget.apiClient.listDriverJourneys();
      setState(() => _journeys = journeys);
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _startJourney(String journeyId) async {
    setState(() => _error = null);
    try {
      await widget.apiClient.startJourney(journeyId);
      setState(() => _statusNote = 'Journey started — live tracking active.');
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
      setState(() => _statusNote = 'Delivered $flushed queued event(s).');
    } catch (e) {
      setState(
        () => _error =
            'Offline or network error — ${widget.offlineQueue.pendingCount} event(s) queued safely for retry.',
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
      setState(() => _statusNote = 'Live GPS ping submitted.');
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
        () => _statusNote = 'Journey completed — live location sharing stopped.',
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
              trailing: _session != null
                  ? Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          icon: const Icon(Icons.report_problem_outlined,
                              color: Colors.white),
                          onPressed: () => _reportIncident(
                            _journeys.isNotEmpty
                                ? _journeys.first.summary.id
                                : null,
                          ),
                          tooltip: 'Report incident',
                        ),
                        IconButton(
                          icon: const Icon(Icons.logout, color: Colors.white),
                          onPressed: _signOut,
                          tooltip: 'Sign out',
                        ),
                      ],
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
                              borderRadius: BorderRadius.circular(16),
                              side: const BorderSide(color: Color(0xFFE2E8F0)),
                            ),
                            child: Padding(
                              padding: const EdgeInsets.all(20),
                              child: SignInFormWidget(
                                roleLabel: 'Driver',
                                initialEmail:
                                    'driver1@demo-school-alpha.example',
                                onSubmit: _signIn,
                                errorMessage: _error,
                              ),
                            ),
                          ),
                        ),
                      ),
                    )
                  : _tabIndex == 0
                      ? _buildJourneysTab()
                      : _buildSafetyTab(),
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
                  icon: Icon(Icons.directions_bus_outlined),
                  selectedIcon: Icon(Icons.directions_bus),
                  label: 'My Journeys',
                ),
                NavigationDestination(
                  icon: Badge(
                    isLabelVisible: widget.offlineQueue.pendingCount > 0,
                    label: Text('${widget.offlineQueue.pendingCount}'),
                    child: const Icon(Icons.verified_user_outlined),
                  ),
                  selectedIcon: const Icon(Icons.verified_user),
                  label: 'Safety & Sync',
                ),
              ],
            ),
    );
  }

  Widget _buildJourneysTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (_statusNote != null)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: const Color(0xFFECFDF5),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: const Color(0xFFA7F3D0)),
            ),
            child: Text(
              _statusNote!,
              style: const TextStyle(
                color: KidTBrandHeader.brandGreen,
                fontWeight: FontWeight.w500,
                fontSize: 13,
              ),
            ),
          ),
        if (_error != null)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: const Color(0xFFFEE2E2),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(_error!, style: const TextStyle(color: Color(0xFF991B1B))),
          ),
        if (_journeys.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text('No assigned journeys available right now.'),
            ),
          )
        else
          ..._journeys.map((j) {
            final isPublished = j.summary.status == 'PUBLISHED';
            final isActive = j.summary.status == 'ACTIVE';
            return JourneyStatusCard(
              journey: j.summary,
              actions: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (isPublished)
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: KidTBrandHeader.brandGreen,
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                      onPressed: () => _startJourney(j.summary.id),
                      icon: const Icon(Icons.play_arrow),
                      label: const Text('Start Journey'),
                    ),
                  if (isActive) ...[
                    const Text(
                      'Assigned Passengers',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: Color(0xFF64748B),
                      ),
                    ),
                    const SizedBox(height: 6),
                    ...j.passengers.map(
                      (p) => Container(
                        margin: const EdgeInsets.only(bottom: 6),
                        padding: const EdgeInsets.symmetric(
                            horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          color: const Color(0xFFF8FAFC),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: const Color(0xFFE2E8F0)),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                p.displayCode,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                            FilledButton.tonal(
                              onPressed: () => _recordEvent(
                                j.summary.id,
                                p.childId,
                                'PICKUP',
                              ),
                              child: const Text('Pickup'),
                            ),
                            const SizedBox(width: 6),
                            OutlinedButton(
                              onPressed: () => _recordEvent(
                                j.summary.id,
                                p.childId,
                                'DROP',
                              ),
                              child: const Text('Drop'),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => _sendLocationPing(j.summary.id),
                            icon: const Icon(Icons.my_location, size: 16),
                            label: const Text('GPS Ping'),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: FilledButton(
                            style: FilledButton.styleFrom(
                              backgroundColor: KidTBrandHeader.brandTeal,
                            ),
                            onPressed: () => _completeJourney(j.summary.id),
                            child: const Text('Complete'),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            );
          }),
      ],
    );
  }

  Widget _buildSafetyTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
          child: ListTile(
            leading: const CircleAvatar(
              backgroundColor: Color(0xFFECFDF5),
              child: Icon(Icons.sync, color: KidTBrandHeader.brandGreen),
            ),
            title: Text(
              'Offline Event Queue (${widget.offlineQueue.pendingCount})',
              style: const TextStyle(fontWeight: FontWeight.w600),
            ),
            subtitle: const Text(
              'Pickup & drop events use idempotency keys for safe retry.',
            ),
            trailing: OutlinedButton(
              onPressed: _flushQueue,
              child: const Text('Sync'),
            ),
          ),
        ),
        const SizedBox(height: 12),
        FilledButton.icon(
          style: FilledButton.styleFrom(
            backgroundColor: const Color(0xFFDC2626),
            padding: const EdgeInsets.symmetric(vertical: 14),
          ),
          onPressed: () => _reportIncident(
            _journeys.isNotEmpty ? _journeys.first.summary.id : null,
          ),
          icon: const Icon(Icons.report_problem_outlined),
          label: const Text('Report Operational / Safety Incident'),
        ),
      ],
    );
  }
}
