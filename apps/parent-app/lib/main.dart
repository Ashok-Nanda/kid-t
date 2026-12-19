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
  int _tabIndex = 0;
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
      _notifications = const [];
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
                                roleLabel: 'Guardian',
                                initialEmail:
                                    'guardian1@demo-school-alpha.example',
                                onSubmit: _signIn,
                                errorMessage: _error,
                              ),
                            ),
                          ),
                        ),
                      ),
                    )
                  : _buildAuthenticatedBody(view, freshness),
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
                  icon: Icon(Icons.location_on_outlined),
                  selectedIcon: Icon(Icons.location_on),
                  label: 'Live Track',
                ),
                const NavigationDestination(
                  icon: Icon(Icons.timeline_outlined),
                  selectedIcon: Icon(Icons.timeline),
                  label: 'Milestones',
                ),
                NavigationDestination(
                  icon: Badge(
                    isLabelVisible: _notifications.isNotEmpty,
                    label: Text('${_notifications.length}'),
                    child: const Icon(Icons.notifications_outlined),
                  ),
                  selectedIcon: const Icon(Icons.notifications),
                  label: 'Alerts',
                ),
              ],
            ),
    );
  }

  Widget _buildAuthenticatedBody(
    ParentActiveJourneyView? view,
    LocationFreshness freshness,
  ) {
    if (_tabIndex == 2) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Lock-Screen-Safe Alerts (${_notifications.length})',
            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
          ),
          const SizedBox(height: 8),
          if (_notifications.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text('No notifications received yet.'),
              ),
            )
          else
            ..._notifications.map(
              (n) => Card(
                elevation: 0,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: const BorderSide(color: Color(0xFFE2E8F0)),
                ),
                child: ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: Color(0xFFECFDF5),
                    child: Icon(Icons.notifications_active_outlined,
                        color: KidTBrandHeader.brandGreen, size: 18),
                  ),
                  title: Text(n.title,
                      style: const TextStyle(
                          fontWeight: FontWeight.w600, fontSize: 14)),
                  subtitle: Text(n.body, style: const TextStyle(fontSize: 12)),
                ),
              ),
            ),
        ],
      );
    }

    if (_tabIndex == 1) {
      final milestones = view?.milestones ?? const [];
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text(
            'Pickup & Drop Timeline',
            style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
          ),
          const SizedBox(height: 8),
          if (milestones.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text('No pickup or drop events recorded yet.'),
              ),
            )
          else
            Card(
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
                side: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              child: Column(
                children: milestones
                    .map((m) => PickupDropMilestoneTile(milestone: m))
                    .toList(),
              ),
            ),
        ],
      );
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (_error != null)
          Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: const Color(0xFFFEE2E2),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(_error!, style: const TextStyle(color: Color(0xFF991B1B))),
          ),
        if (_children.isEmpty)
          const Text('No verified child links found for your account.')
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
          else
            JourneyStatusCard(
              journey: view!.journey!,
              freshness: freshness,
              lastLocationAt: view.location?.recordedAt,
              actions: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (view.location != null)
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 8),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(color: const Color(0xFFE2E8F0)),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.my_location,
                              size: 16, color: KidTBrandHeader.brandTeal),
                          const SizedBox(width: 8),
                          Text(
                            '${view.location!.latitude.toStringAsFixed(4)}, '
                            '${view.location!.longitude.toStringAsFixed(4)}',
                            style: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => _loadChildJourney(_selectedChild!),
                          icon: const Icon(Icons.refresh, size: 16),
                          label: const Text('Refresh Status'),
                        ),
                      ),
                      const SizedBox(width: 8),
                      OutlinedButton.icon(
                        onPressed: _reportIssue,
                        icon: const Icon(Icons.report_outlined, size: 16),
                        label: const Text('Report'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
        ],
      ],
    );
  }
}
