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
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: KidTBrandHeader.brandGreen),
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
      setState(() => _statusNote = 'GPS location sample submitted.');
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
                  ? SingleChildScrollView(
                      padding: const EdgeInsets.all(20),
                      child: SignInFormWidget(
                        roleLabel: 'Driver',
                        onSubmit: _signIn,
                        errorMessage: _error,
                      ),
                    )
                  : ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        if (_statusNote != null)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 10),
                            child: Text(
                              _statusNote!,
                              style: const TextStyle(
                                color: KidTBrandHeader.brandGreen,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        if (_error != null)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 10),
                            child: Text(
                              _error!,
                              style: const TextStyle(color: Colors.red),
                            ),
                          ),
                        if (widget.offlineQueue.pendingCount > 0)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: OutlinedButton.icon(
                              onPressed: _flushQueue,
                              icon: const Icon(Icons.sync),
                              label: Text(
                                'Retry ${widget.offlineQueue.pendingCount} queued event(s)',
                              ),
                            ),
                          ),
                        if (_journeys.isEmpty)
                          const Text('No assigned journeys available.')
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
                                    ElevatedButton(
                                      onPressed: () =>
                                          _startJourney(j.summary.id),
                                      child: const Text('Start Journey'),
                                    ),
                                  if (isActive) ...[
                                    ...j.passengers.map(
                                      (p) => Row(
                                        children: [
                                          Expanded(
                                            child: Text(
                                              p.displayCode,
                                              style: const TextStyle(
                                                fontWeight: FontWeight.w500,
                                              ),
                                            ),
                                          ),
                                          TextButton(
                                            onPressed: () => _recordEvent(
                                              j.summary.id,
                                              p.childId,
                                              'PICKUP',
                                            ),
                                            child: const Text('Pickup'),
                                          ),
                                          TextButton(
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
                                    const SizedBox(height: 8),
                                    Row(
                                      children: [
                                        Expanded(
                                          child: OutlinedButton.icon(
                                            onPressed: () =>
                                                _sendLocationPing(j.summary.id),
                                            icon: const Icon(Icons.my_location,
                                                size: 16),
                                            label: const Text('GPS Ping'),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        Expanded(
                                          child: OutlinedButton(
                                            onPressed: () =>
                                                _completeJourney(j.summary.id),
                                            child:
                                                const Text('Complete Journey'),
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
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
