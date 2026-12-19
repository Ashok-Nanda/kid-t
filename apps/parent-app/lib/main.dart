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
          seedColor: KidTBrandHeader.brandBlue,
          primary: KidTBrandHeader.brandBlue,
          secondary: KidTBrandHeader.brandGreen,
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
  String _notifFilter = 'All';
  List<ChildSummary> _children = const [];
  ChildSummary? _selectedChild;
  ParentActiveJourneyView? _activeJourney;
  List<DirectRideView> _directRides = const [];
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
        widget.apiClient.listParentRides(),
      ]);
      setState(() {
        _activeJourney = results[0] as ParentActiveJourneyView;
        _notifications = results[1] as List<NotificationItem>;
        _directRides = results[2] as List<DirectRideView>;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openBookRideDialog() async {
    if (_selectedChild == null) return;
    final pickupCtrl = TextEditingController(text: 'Green Park Gate, North Zone');
    final dropCtrl = TextEditingController(text: 'Main Road Tuition Center');
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Book an Auto Ride'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: pickupCtrl,
              decoration: const InputDecoration(
                labelText: 'Pickup Address',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: dropCtrl,
              decoration: const InputDecoration(
                labelText: 'Drop-off Address',
                border: OutlineInputBorder(),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Request Auto'),
          ),
        ],
      ),
    );
    if (confirmed == true && _selectedChild != null) {
      try {
        await widget.apiClient.requestAutoRide(
          childId: _selectedChild!.id,
          pickupAddress: pickupCtrl.text.trim(),
          dropoffAddress: dropCtrl.text.trim(),
        );
        await _loadChildJourney(_selectedChild!);
        if (mounted) setState(() => _tabIndex = 1);
      } catch (e) {
        if (mounted) setState(() => _error = e.toString());
      }
    }
    pickupCtrl.dispose();
    dropCtrl.dispose();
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
              subtitle: 'Safe Auto Ride. Peace of Mind.',
              trailing: _session != null
                  ? IconButton(
                      icon: const Icon(Icons.notifications_outlined,
                          color: Colors.white),
                      onPressed: () => setState(() => _tabIndex = 2),
                      tooltip: 'Notifications',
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
                                roleLabel: 'Guardian',
                                initialEmail: 'parent1@kidt-auto.example',
                                onSubmit: _signIn,
                                errorMessage: _error,
                              ),
                            ),
                          ),
                        ),
                      ),
                    )
                  : _buildTabBody(view, freshness),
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
                  icon: Icon(Icons.location_on_outlined),
                  selectedIcon: Icon(Icons.location_on),
                  label: 'Tracking',
                ),
                NavigationDestination(
                  icon: Badge(
                    isLabelVisible: _notifications.isNotEmpty,
                    label: Text('${_notifications.length}'),
                    child: const Icon(Icons.notifications_outlined),
                  ),
                  selectedIcon: const Icon(Icons.notifications),
                  label: 'Notifications',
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

  Widget _buildTabBody(
    ParentActiveJourneyView? view,
    LocationFreshness freshness,
  ) {
    if (_tabIndex == 0) return _buildHomeTab(view, freshness);
    if (_tabIndex == 1) return _buildTrackingTab(view, freshness);
    if (_tabIndex == 2) return _buildNotificationsTab();
    return _buildProfileTab();
  }

  Widget _buildHomeTab(
    ParentActiveJourneyView? view,
    LocationFreshness freshness,
  ) {
    final journey = view?.journey;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Greeting Card (matching parent.png)
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: const Color(0xFFE2E8F0)),
          ),
          child: Row(
            children: [
              const CircleAvatar(
                radius: 26,
                backgroundColor: Color(0xFFE0F2FE),
                child: Icon(Icons.child_care,
                    color: KidTBrandHeader.brandBlue, size: 28),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Hello, ${_session?.displayName.split(' ').first ?? 'Parent'}!',
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 2),
                    const Text(
                      "Your child's auto ride safety is our priority.",
                      style: TextStyle(fontSize: 12, color: Color(0xFF64748B)),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // Today's Auto Ride Card
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text(
              "Today's Auto Ride",
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: const Color(0xFFDCFCE7),
                borderRadius: BorderRadius.circular(20),
              ),
              child: Text(
                journey?.status ?? 'Scheduled',
                style: const TextStyle(
                  color: Color(0xFF15803D),
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        if (journey != null)
          JourneyStatusCard(
            journey: journey,
            freshness: freshness,
            lastLocationAt: view?.location?.recordedAt,
          )
        else
          const Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text('No active auto ride scheduled right now.'),
            ),
          ),
        const SizedBox(height: 16),

        // 2x2 Quick Action Grid (matching parent.png + Book a Ride P10)
        FilledButton.icon(
          style: FilledButton.styleFrom(
            backgroundColor: KidTBrandHeader.brandBlue,
            padding: const EdgeInsets.symmetric(vertical: 14),
          ),
          onPressed: _selectedChild == null ? null : _openBookRideDialog,
          icon: const Icon(Icons.electric_rickshaw),
          label: const Text('Book an Auto Ride'),
        ),
        const SizedBox(height: 14),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          childAspectRatio: 1.55,
          children: [
            _quickTile(
              icon: Icons.location_on,
              label: 'Live Tracking',
              onTap: () => setState(() => _tabIndex = 1),
            ),
            _quickTile(
              icon: Icons.family_restroom,
              label: 'My Children (${_children.length})',
              onTap: () => setState(() => _tabIndex = 3),
            ),
            _quickTile(
              icon: Icons.notifications_active,
              label: 'Notifications (${_notifications.length})',
              onTap: () => setState(() => _tabIndex = 2),
            ),
            _quickTile(
              icon: Icons.report_problem_outlined,
              label: 'Report Issue',
              onTap: _reportIssue,
            ),
          ],
        ),
      ],
    );
  }

  Widget _quickTile({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE2E8F0)),
        ),
        padding: const EdgeInsets.all(14),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, color: KidTBrandHeader.brandBlue, size: 28),
            const SizedBox(height: 8),
            Text(
              label,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTrackingTab(
    ParentActiveJourneyView? view,
    LocationFreshness freshness,
  ) {
    final milestones = view?.milestones ?? const [];
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        if (_children.isNotEmpty)
          Wrap(
            spacing: 8,
            children: _children
                .map(
                  (c) => ChoiceChip(
                    label: Text(c.fullName),
                    selected: _selectedChild?.id == c.id,
                    onSelected: (_) => _loadChildJourney(c),
                  ),
                )
                .toList(),
          ),
        const SizedBox(height: 12),
        if (_loading)
          const Center(child: CircularProgressIndicator())
        else ...[
          if (_directRides.isNotEmpty) ...[
            Card(
              elevation: 0,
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
                        const Text(
                          'Direct Auto Ride Status',
                          style: TextStyle(
                              fontWeight: FontWeight.w700, fontSize: 14),
                        ),
                        Chip(
                          label: Text(_directRides.first.status,
                              style: const TextStyle(fontSize: 11)),
                          visualDensity: VisualDensity.compact,
                        ),
                      ],
                    ),
                    Text(
                      '${_directRides.first.pickupAddress} → ${_directRides.first.dropoffAddress}',
                      style: const TextStyle(
                          fontSize: 12, color: Color(0xFF475569)),
                    ),
                    if (_directRides.first.driverName != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 4),
                        child: Text(
                          'Driver: ${_directRides.first.driverName} · Auto ${_directRides.first.autoRegistration ?? ''}',
                          style: const TextStyle(
                              fontSize: 12, fontWeight: FontWeight.w600),
                        ),
                      ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: const Color(0xFFECFDF5),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              'Pickup OTP: ${_directRides.first.pickupVerificationCode ?? '—'}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 12,
                                color: Color(0xFF0F6A3B),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: const Color(0xFFE0F2FE),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              'Handover OTP: ${_directRides.first.handoverVerificationCode ?? '—'}',
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 12,
                                color: Color(0xFF1056A3),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
          ],
          // Visual Live Auto Map Card (matching parent.png Tracking screen)
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFFE0F2FE), Color(0xFFECFDF5)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFBAE6FD)),
            ),
            child: Column(
              children: [
                LocationFreshnessBadge(
                  freshness: freshness,
                  recordedAt: view?.location?.recordedAt,
                ),
                const SizedBox(height: 14),
                const Icon(Icons.electric_rickshaw,
                    size: 46, color: KidTBrandHeader.brandBlue),
                const SizedBox(height: 8),
                Text(
                  view?.location != null
                      ? 'Auto Live GPS: ${view!.location!.latitude.toStringAsFixed(4)}, ${view.location!.longitude.toStringAsFixed(4)}'
                      : 'Location is shared only while the auto ride is active.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 13,
                  ),
                ),
                const SizedBox(height: 12),
                FilledButton.icon(
                  onPressed: _selectedChild == null
                      ? null
                      : () => _loadChildJourney(_selectedChild!),
                  icon: const Icon(Icons.refresh, size: 16),
                  label: const Text('Refresh Live Status'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          const Text(
            'Ride Progress',
            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 8),
          if (milestones.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text('Waiting for auto driver pickup confirmation.'),
              ),
            )
          else
            Card(
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
                side: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              child: Column(
                children: milestones
                    .map((m) => PickupDropMilestoneTile(milestone: m))
                    .toList(),
              ),
            ),
        ],
      ],
    );
  }

  Widget _buildNotificationsTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Wrap(
          spacing: 8,
          children: ['All', 'Alerts', 'Updates']
              .map(
                (label) => ChoiceChip(
                  label: Text(label),
                  selected: _notifFilter == label,
                  onSelected: (_) => setState(() => _notifFilter = label),
                ),
              )
              .toList(),
        ),
        const SizedBox(height: 12),
        if (_notifications.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text('No notifications yet.'),
            ),
          )
        else
          ..._notifications.map(
            (n) => Card(
              elevation: 0,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(14),
                side: const BorderSide(color: Color(0xFFE2E8F0)),
              ),
              child: ListTile(
                leading: const CircleAvatar(
                  backgroundColor: Color(0xFFDCFCE7),
                  child: Icon(Icons.check_circle,
                      color: Color(0xFF15803D), size: 20),
                ),
                title: Text(
                  n.title,
                  style: const TextStyle(
                      fontWeight: FontWeight.w600, fontSize: 14),
                ),
                subtitle: Text(n.body, style: const TextStyle(fontSize: 12)),
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildProfileTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                const CircleAvatar(
                  radius: 30,
                  backgroundColor: Color(0xFFE0F2FE),
                  child: Icon(Icons.person,
                      size: 32, color: KidTBrandHeader.brandBlue),
                ),
                const SizedBox(height: 10),
                Text(
                  _session?.displayName ?? 'Parent',
                  style: const TextStyle(
                      fontSize: 16, fontWeight: FontWeight.w700),
                ),
                const Text('Verified Parent Account',
                    style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        const Text(
          'Linked Children',
          style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        ..._children.map(
          (c) => Card(
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
              side: const BorderSide(color: Color(0xFFE2E8F0)),
            ),
            child: ListTile(
              leading: const CircleAvatar(
                backgroundColor: Color(0xFFECFDF5),
                child: Icon(Icons.verified_user,
                    color: KidTBrandHeader.brandGreen, size: 18),
              ),
              title: Text(c.fullName,
                  style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: Text('${c.displayCode} · ${c.gradeOrGroup ?? 'Active'}'),
            ),
          ),
        ),
        const SizedBox(height: 16),
        OutlinedButton.icon(
          onPressed: _reportIssue,
          icon: const Icon(Icons.help_outline),
          label: const Text('Help & Report an Issue'),
        ),
        const SizedBox(height: 8),
        FilledButton.tonalIcon(
          onPressed: _signOut,
          icon: const Icon(Icons.logout),
          label: const Text('Log Out'),
        ),
      ],
    );
  }
}
