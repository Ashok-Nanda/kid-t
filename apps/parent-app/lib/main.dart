import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

void main() {
  const apiUrl = String.fromEnvironment(
    'KID_T_API_URL',
    defaultValue: 'http://localhost:4000/api/v1',
  );
  runApp(ParentApp(apiClient: KidTApiClient(baseUrl: apiUrl)));
}

class ParentApp extends StatelessWidget {
  const ParentApp({
    super.key,
    required this.apiClient,
    this.freshnessService = const LocationFreshnessService(),
  });

  final KidTApiClient apiClient;
  final LocationFreshnessService freshnessService;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Kid T — Parent App',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: KidTBrandHeader.brandGreen),
        useMaterial3: true,
      ),
      home: ParentHomeScreen(
        apiClient: apiClient,
        freshnessService: freshnessService,
      ),
    );
  }
}

class ParentHomeScreen extends StatefulWidget {
  const ParentHomeScreen({
    super.key,
    required this.apiClient,
    required this.freshnessService,
  });

  final KidTApiClient apiClient;
  final LocationFreshnessService freshnessService;

  @override
  State<ParentHomeScreen> createState() => _ParentHomeScreenState();
}

class _ParentHomeScreenState extends State<ParentHomeScreen> {
  AuthSession? _session;
  List<ChildSummary> _children = const [];
  ChildSummary? _selectedChild;
  ParentActiveJourneyView? _activeJourney;
  List<NotificationItem> _notifications = const [];
  String? _error;
  bool _loading = false;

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
      final children = await widget.apiClient.listParentChildren();
      setState(() {
        _session = session;
        _children = children;
        _selectedChild = children.isNotEmpty ? children.first : null;
      });
      if (_selectedChild != null) {
        await _loadChildJourney(_selectedChild!);
      }
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _loadChildJourney(ChildSummary child) async {
    setState(() {
      _selectedChild = child;
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        widget.apiClient.getChildActiveJourney(child.id),
        widget.apiClient.listNotifications(),
      ]);
      setState(() {
        _activeJourney = results[0] as ParentActiveJourneyView;
        _notifications = results[1] as List<NotificationItem>;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _reportIssue() async {
    await showDialog<bool>(
      context: context,
      builder: (_) => IncidentReportDialog(
        onSubmit: ({required category, required summary}) =>
            widget.apiClient.reportIncident(
          journeyId: _activeJourney?.journey?.id,
          category: category,
          summary: summary,
        ),
      ),
    );
  }

  Future<void> _signOut() async {
    await widget.apiClient.logout();
    setState(() {
      _session = null;
      _children = const [];
      _selectedChild = null;
      _activeJourney = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final view = _activeJourney;
    final freshness = view == null
        ? LocationFreshness.unavailable
        : widget.freshnessService.classify(view.location?.recordedAt);

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            KidTBrandHeader(
              title: 'Kid T — Parent',
              trailing: _session != null
                  ? Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        IconButton(
                          icon: const Icon(Icons.report_problem_outlined,
                              color: Colors.white),
                          onPressed: _reportIssue,
                          tooltip: 'Report an issue',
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
                        roleLabel: 'Guardian',
                        onSubmit: _signIn,
                        errorMessage: _error,
                      ),
                    )
                  : ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        if (_error != null)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: Text(
                              _error!,
                              style: const TextStyle(color: Colors.red),
                            ),
                          ),
                        if (_children.isEmpty)
                          const Text(
                            'No verified child links found for your account.',
                          )
                        else ...[
                          Wrap(
                            spacing: 8,
                            children: _children
                                .map(
                                  (child) => ChoiceChip(
                                    label: Text(child.fullName),
                                    selected: _selectedChild?.id == child.id,
                                    onSelected: (_) => _loadChildJourney(child),
                                  ),
                                )
                                .toList(),
                          ),
                          const SizedBox(height: 16),
                          if (_loading)
                            const Center(child: CircularProgressIndicator())
                          else if (view?.journey == null)
                            const Card(
                              child: Padding(
                                padding: EdgeInsets.all(16),
                                child: Text(
                                  'No active or scheduled journey for this child right now.',
                                ),
                              ),
                            )
                          else ...[
                            JourneyStatusCard(
                              journey: view!.journey!,
                              freshness: freshness,
                              lastLocationAt: view.location?.recordedAt,
                              actions: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (view.location != null)
                                    Text(
                                      'Coords: ${view.location!.latitude.toStringAsFixed(4)}, '
                                      '${view.location!.longitude.toStringAsFixed(4)}',
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: Color(0xFF475569),
                                      ),
                                    ),
                                  const SizedBox(height: 6),
                                  OutlinedButton.icon(
                                    onPressed: () =>
                                        _loadChildJourney(_selectedChild!),
                                    icon: const Icon(Icons.refresh, size: 16),
                                    label: const Text('Refresh Status'),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 12),
                            const Text(
                              'Pickup & Drop Milestones',
                              style: TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 15,
                              ),
                            ),
                            if (view.milestones.isEmpty)
                              const Padding(
                                padding: EdgeInsets.only(top: 8),
                                child: Text(
                                  'No pickup or drop events recorded yet.',
                                ),
                              )
                            else
                              ...view.milestones.map(
                                (m) => PickupDropMilestoneTile(milestone: m),
                              ),
                            const SizedBox(height: 16),
                            Text(
                              'Notifications (${_notifications.length})',
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 15,
                              ),
                            ),
                            if (_notifications.isEmpty)
                              const Padding(
                                padding: EdgeInsets.only(top: 8),
                                child: Text('No notifications yet.'),
                              )
                            else
                              ..._notifications.map(
                                (n) => ListTile(
                                  dense: true,
                                  leading: const Icon(
                                    Icons.notifications_none,
                                    size: 18,
                                  ),
                                  title: Text(n.title),
                                  subtitle: Text(n.body),
                                ),
                              ),
                          ],
                        ],
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
