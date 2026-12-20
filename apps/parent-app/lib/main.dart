import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import 'data/parent_demo_repository.dart';
import 'models/parent_demo_models.dart';
import 'screens/book_ride_flow_screen.dart';
import 'screens/my_children_screen.dart';
import 'screens/ride_history_screen.dart';
import 'screens/saved_addresses_screen.dart';
import 'screens/track_my_kid_tab.dart';
import 'screens/welcome_auth_screen.dart';
import 'theme/parent_theme.dart';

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
      theme: ParentTheme.buildTheme(),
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
  // Live API state
  AuthSession? _session;
  List<ChildSummary> _liveChildren = const [];
  ChildSummary? _selectedLiveChild;
  ParentActiveJourneyView? _activeJourney;
  List<DirectRideView> _directRides = const [];
  List<NotificationItem> _liveNotifications = const [];
  String? _error;
  bool _loading = false;

  // Interactive Demo Mode state (clearly isolated & labelled)
  bool _isDemoMode = false;
  String _demoParentPhone = ParentDemoRepository.demoParentPhone;
  List<ParentChildProfile> _demoChildren = const [];
  String? _selectedDemoChildId;
  List<SavedAddress> _savedAddresses = const [];
  ParentRideRecord? _activeDemoRide;
  List<ParentRideRecord> _rideHistory = const [];
  List<ParentNotificationRecord> _demoNotifications = const [];

  // Navigation & UI state
  int _tabIndex = 0;
  String _notifFilter = 'All';

  bool get _isSignedIn => _isDemoMode || _session != null;

  String get _displayParentName => _isDemoMode
      ? ParentDemoRepository.demoParentName
      : (_session?.displayName ?? 'Parent');

  List<ParentChildProfile> get _activeChildren {
    if (_isDemoMode) return _demoChildren;
    return _liveChildren
        .map(
          (c) => ParentChildProfile(
            id: c.id,
            displayCode: c.displayCode,
            fullName: c.fullName,
            ageYears: 8,
            careNotes: c.gradeOrGroup ?? 'Authorized Kid T child profile.',
            relationship: c.relationship,
          ),
        )
        .toList();
  }

  String? get _selectedChildId =>
      _isDemoMode ? _selectedDemoChildId : _selectedLiveChild?.id;

  void _enterDemoMode({String? phoneNumber}) {
    final children = ParentDemoRepository.initialChildren();
    setState(() {
      _isDemoMode = true;
      _error = null;
      _tabIndex = 0;
      _demoParentPhone = (phoneNumber != null && phoneNumber.isNotEmpty)
          ? '+91 $phoneNumber'
          : ParentDemoRepository.demoParentPhone;
      _demoChildren = children;
      _selectedDemoChildId = children.first.id;
      _savedAddresses = ParentDemoRepository.initialAddresses();
      _activeDemoRide = ParentDemoRepository.initialActiveRide();
      _rideHistory = ParentDemoRepository.initialRideHistory();
      _demoNotifications = ParentDemoRepository.initialNotifications();
    });
  }

  Future<void> _signInLive({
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
        _isDemoMode = false;
        _session = session;
        _liveChildren = children;
        _selectedLiveChild = children.isNotEmpty ? children.first : null;
        _savedAddresses = ParentDemoRepository.initialAddresses();
      });
      if (_selectedLiveChild != null) {
        await _loadLiveChildJourney(_selectedLiveChild!);
      }
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _loadLiveChildJourney(ChildSummary child) async {
    setState(() {
      _selectedLiveChild = child;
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
        _liveNotifications = results[1] as List<NotificationItem>;
        _directRides = results[2] as List<DirectRideView>;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openBookRideFlow({ParentChildProfile? initialChild}) async {
    final submission = await Navigator.of(context).push<BookRideSubmission>(
      MaterialPageRoute(
        builder: (_) => BookRideFlowScreen(
          children: _activeChildren,
          addresses: _savedAddresses,
          drivers: ParentDemoRepository.verifiedDrivers(),
          isDemoMode: _isDemoMode,
          initialChild: initialChild,
        ),
      ),
    );
    if (submission == null || !mounted) return;

    if (_isDemoMode) {
      final now = DateTime.now();
      final newRide = ParentRideRecord(
        id: 'ride-demo-${now.millisecondsSinceEpoch}',
        childId: submission.child.id,
        childName: submission.child.fullName,
        pickupLabel: submission.pickup.label,
        pickupAddress: submission.pickup.addressLine,
        dropoffLabel: submission.dropoff.label,
        dropoffAddress: submission.dropoff.addressLine,
        stage: RideStage.driverAssigned,
        driver: submission.driver,
        pickupOtp: '${1000 + (now.millisecond * 7) % 8999}',
        handoverOtp: '${1000 + (now.second * 131 + 412) % 8999}',
        scheduledTimeLabel: submission.scheduledTimeLabel,
        fareInr: submission.driver.estimatedFareInr,
        updatedAt: now,
        instructions: submission.instructions,
        isSimulated: true,
      );

      setState(() {
        _selectedDemoChildId = submission.child.id;
        _activeDemoRide = newRide;
        _demoNotifications = [
          ParentNotificationRecord(
            id: 'notif-${now.millisecondsSinceEpoch}',
            category: 'Alerts',
            title: 'Auto Ride Confirmed (Simulated)',
            body:
                '${submission.driver.name} (${submission.driver.autoRegistration}) is assigned. Pickup & Handover OTPs are ready.',
            createdAt: now,
          ),
          ..._demoNotifications,
        ];
        _tabIndex = 1;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Simulated auto ride confirmed with ${submission.driver.name}.',
          ),
        ),
      );
      return;
    }

    try {
      await widget.apiClient.requestAutoRide(
        childId: submission.child.id,
        pickupAddress: submission.pickup.addressLine,
        dropoffAddress: submission.dropoff.addressLine,
        instructions: submission.instructions,
      );
      if (_selectedLiveChild != null) {
        await _loadLiveChildJourney(_selectedLiveChild!);
      }
      if (mounted) {
        setState(() => _tabIndex = 1);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Auto ride request submitted.')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not request ride: $e')),
        );
      }
    }
  }

  void _openMyChildren() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => MyChildrenScreen(
          children: _activeChildren,
          isDemoMode: _isDemoMode,
          onAddChild: (child) {
            if (_isDemoMode) {
              setState(() {
                _demoChildren = [..._demoChildren, child];
                _selectedDemoChildId ??= child.id;
              });
            }
          },
          onBookRideForChild: (child) => _openBookRideFlow(initialChild: child),
        ),
      ),
    );
  }

  void _openSavedAddresses() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => SavedAddressesScreen(
          addresses: _savedAddresses,
          isDemoMode: _isDemoMode,
          onAddAddress: (addr) {
            setState(() => _savedAddresses = [..._savedAddresses, addr]);
          },
          onRemoveAddress: (id) {
            setState(() {
              _savedAddresses =
                  _savedAddresses.where((a) => a.id != id).toList();
            });
          },
        ),
      ),
    );
  }

  void _openRideHistory() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => RideHistoryScreen(
          history: _rideHistory,
          isDemoMode: _isDemoMode,
        ),
      ),
    );
  }

  void _simulateNextRideStage() {
    final current = _activeDemoRide;
    if (!_isDemoMode || current == null) return;
    final nextStage = current.stage.next;
    if (nextStage == null) return;

    final now = DateTime.now();
    final updated = current.copyWith(
      stage: nextStage,
      updatedAt: now,
      pickupTimestamp: nextStage == RideStage.childPickupConfirmed
          ? now
          : current.pickupTimestamp,
      dropoffTimestamp: nextStage == RideStage.childHandoverConfirmed ||
              nextStage == RideStage.rideCompleted
          ? (current.dropoffTimestamp ?? now)
          : current.dropoffTimestamp,
    );

    setState(() {
      _activeDemoRide = updated;
      _demoNotifications = [
        ParentNotificationRecord(
          id: 'notif-stage-${now.millisecondsSinceEpoch}',
          category: nextStage == RideStage.arrivedAtPickup ||
                  nextStage == RideStage.arrivedAtDropoff
              ? 'Alerts'
              : 'Updates',
          title: '${nextStage.label} (Simulated)',
          body: nextStage.description,
          createdAt: now,
        ),
        ..._demoNotifications,
      ];
      if (nextStage == RideStage.rideCompleted) {
        _rideHistory = [updated, ..._rideHistory];
      }
    });
  }

  Future<void> _reportIssue() async {
    if (_isDemoMode) {
      final submitted = await showDialog<bool>(
        context: context,
        builder: (_) => IncidentReportDialog(
          onSubmit: ({required category, required summary}) async {
            final now = DateTime.now();
            setState(() {
              _demoNotifications = [
                ParentNotificationRecord(
                  id: 'notif-inc-${now.millisecondsSinceEpoch}',
                  category: 'Alerts',
                  title: 'Support Ticket Logged (Simulated)',
                  body: 'Category: $category — Our safety desk has noted your report.',
                  createdAt: now,
                ),
                ..._demoNotifications,
              ];
            });
          },
        ),
      );
      if (submitted == true && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Simulated safety issue logged in Demo Mode.'),
          ),
        );
      }
      return;
    }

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
    if (_isDemoMode) {
      setState(() {
        _isDemoMode = false;
        _tabIndex = 0;
        _activeDemoRide = null;
      });
      return;
    }
    await widget.apiClient.logout();
    setState(() {
      _session = null;
      _liveChildren = const [];
      _selectedLiveChild = null;
      _activeJourney = null;
      _liveNotifications = const [];
      _directRides = const [];
      _tabIndex = 0;
    });
  }

  int get _unreadNotifCount {
    if (_isDemoMode) {
      return _demoNotifications.where((n) => !n.isRead).length;
    }
    return _liveNotifications.length;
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
              subtitle: 'Trust. Tracking. Transport.',
              trailing: _isSignedIn
                  ? IconButton(
                      icon: const Icon(
                        Icons.notifications_outlined,
                        color: Colors.white,
                      ),
                      onPressed: () => setState(() => _tabIndex = 2),
                      tooltip: 'Notifications',
                    )
                  : null,
            ),
            if (_isDemoMode)
              SimulatedDemoBanner(onExitDemo: _signOut),
            Expanded(
              child: !_isSignedIn
                  ? WelcomeAuthScreen(
                      onEmailSignIn: _signInLive,
                      onEnterDemoMode: () => _enterDemoMode(),
                      onMobileOtpVerified: (phone) =>
                          _enterDemoMode(phoneNumber: phone),
                      errorMessage: _error,
                    )
                  : AnimatedSwitcher(
                      duration: const Duration(milliseconds: 180),
                      child: KeyedSubtree(
                        key: ValueKey(_tabIndex),
                        child: _buildTabBody(view, freshness),
                      ),
                    ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: !_isSignedIn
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
                  label: 'Track',
                ),
                NavigationDestination(
                  icon: Badge(
                    isLabelVisible: _unreadNotifCount > 0,
                    label: Text('$_unreadNotifCount'),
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
    switch (_tabIndex) {
      case 0:
        return _buildHomeTab(view, freshness);
      case 1:
        return TrackMyKidTab(
          isDemoMode: _isDemoMode,
          children: _activeChildren,
          selectedChildId: _selectedChildId,
          onSelectChild: (id) {
            if (_isDemoMode) {
              setState(() => _selectedDemoChildId = id);
            } else {
              final child = _liveChildren.firstWhere((c) => c.id == id);
              _loadLiveChildJourney(child);
            }
          },
          activeDemoRide: _activeDemoRide,
          liveJourneyView: view,
          liveDirectRide: _directRides.isNotEmpty ? _directRides.first : null,
          liveFreshness: freshness,
          loading: _loading,
          onRefresh: () {
            if (_isDemoMode) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Simulated status refreshed (demo mode).'),
                ),
              );
            } else if (_selectedLiveChild != null) {
              _loadLiveChildJourney(_selectedLiveChild!);
            }
          },
          onSimulateNextStage: _isDemoMode ? _simulateNextRideStage : null,
          onRateCompletedRide: _isDemoMode
              ? (stars) {
                  if (_activeDemoRide == null) return;
                  setState(() {
                    _activeDemoRide =
                        _activeDemoRide!.copyWith(ratingGiven: stars);
                  });
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Thanks for rating $stars stars!'),
                    ),
                  );
                }
              : null,
          onReportIssue: _reportIssue,
          onBookRide: _openBookRideFlow,
        );
      case 2:
        return _buildNotificationsTab();
      default:
        return _buildProfileTab();
    }
  }

  Widget _buildHomeTab(
    ParentActiveJourneyView? view,
    LocationFreshness freshness,
  ) {
    final children = _activeChildren;
    final firstName = _displayParentName.split(' ').first;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Greeting Card
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                const CircleAvatar(
                  radius: 26,
                  backgroundColor: ParentTheme.softBlueBg,
                  child: Icon(
                    Icons.child_care,
                    color: ParentTheme.primaryBlue,
                    size: 28,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Hello, $firstName!',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                          color: ParentTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      const Text(
                        "Your child's private auto ride safety is our priority.",
                        style: TextStyle(
                          fontSize: 12,
                          color: ParentTheme.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),

        // Book an Auto Ride Primary CTA
        FilledButton.icon(
          style: FilledButton.styleFrom(
            backgroundColor: ParentTheme.primaryBlue,
            padding: const EdgeInsets.symmetric(vertical: 15),
          ),
          onPressed: children.isEmpty ? _openMyChildren : _openBookRideFlow,
          icon: const Icon(Icons.electric_rickshaw),
          label: const Text('Book an Auto Ride'),
        ),
        const SizedBox(height: 18),

        // Today's Auto Ride Card
        SectionHeader(
          title: "Today's Auto Ride",
          trailing: StatusPill(
            label: _isDemoMode
                ? (_activeDemoRide?.stage.label ?? 'No Active Ride')
                : (view?.journey?.status ?? 'Scheduled'),
            icon: Icons.electric_rickshaw,
          ),
        ),
        const SizedBox(height: 10),
        if (_isDemoMode && _activeDemoRide != null)
          _buildDemoTodayRideCard(_activeDemoRide!)
        else if (!_isDemoMode && view?.journey != null)
          JourneyStatusCard(
            journey: view!.journey!,
            freshness: freshness,
            lastLocationAt: view.location?.recordedAt,
          )
        else
          EmptyStateCard(
            icon: Icons.directions_car_outlined,
            title: 'No auto ride in progress',
            message: 'Tap Book an Auto Ride to request a verified auto driver.',
            actionLabel: 'Book Now',
            onAction: _openBookRideFlow,
          ),
        const SizedBox(height: 18),

        // My Children horizontal summary cards
        SectionHeader(
          title: 'My Children (${children.length})',
          trailing: TextButton(
            onPressed: _openMyChildren,
            child: const Text('Manage'),
          ),
        ),
        const SizedBox(height: 8),
        if (children.isEmpty)
          EmptyStateCard(
            icon: Icons.family_restroom,
            title: 'Add your first child',
            message: 'Create a child profile to book verified auto rides.',
            actionLabel: 'Add Child',
            onAction: _openMyChildren,
          )
        else
          SizedBox(
            height: 118,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: children.length,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (ctx, i) {
                final c = children[i];
                final isSelected = _selectedChildId == c.id;
                return SizedBox(
                  width: 224,
                  child: Card(
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                      side: BorderSide(
                        color: isSelected
                            ? ParentTheme.primaryBlue
                            : ParentTheme.cardBorder,
                        width: isSelected ? 1.8 : 1,
                      ),
                    ),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(16),
                      onTap: () {
                        if (_isDemoMode) {
                          setState(() => _selectedDemoChildId = c.id);
                        } else {
                          final live =
                              _liveChildren.firstWhere((e) => e.id == c.id);
                          _loadLiveChildJourney(live);
                        }
                      },
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Row(
                          children: [
                            CircleAvatar(
                              radius: 20,
                              backgroundColor: ParentTheme.softBlueBg,
                              child: Text(
                                c.initials,
                                style: const TextStyle(
                                  color: ParentTheme.primaryBlue,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    c.fullName,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  Text(
                                    'Age ${c.ageYears} · ${c.displayCode}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      color: ParentTheme.textMuted,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  const Text(
                                    'Verified profile',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(
                                      fontSize: 11,
                                      color: ParentTheme.primaryGreen,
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
                  ),
                );
              },
            ),
          ),
        const SizedBox(height: 18),

        // Quick Actions Grid
        const SectionHeader(title: 'Quick Actions'),
        const SizedBox(height: 10),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 1.6,
          children: [
            _quickTile(
              icon: Icons.location_on_outlined,
              label: 'Track My Kid',
              onTap: () => setState(() => _tabIndex = 1),
            ),
            _quickTile(
              icon: Icons.child_care,
              label: 'My Children',
              onTap: _openMyChildren,
            ),
            _quickTile(
              icon: Icons.place_outlined,
              label: 'Saved Addresses',
              onTap: _openSavedAddresses,
            ),
            _quickTile(
              icon: Icons.history,
              label: 'Ride History',
              onTap: _openRideHistory,
            ),
            _quickTile(
              icon: Icons.notifications_active_outlined,
              label: 'Notifications',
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

  Widget _buildDemoTodayRideCard(ParentRideRecord ride) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    '${ride.childName} · ${ride.scheduledTimeLabel}',
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: ParentTheme.textPrimary,
                    ),
                  ),
                ),
                const StatusPill(
                  label: 'Simulated',
                  backgroundColor: ParentTheme.softAmberBg,
                  textColor: ParentTheme.amberText,
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              '${ride.pickupLabel} → ${ride.dropoffLabel}',
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: ParentTheme.textSecondary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Driver: ${ride.driver.name} · Auto ${ride.driver.autoRegistration}',
              style: const TextStyle(
                fontSize: 12,
                color: ParentTheme.textMuted,
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: FilledButton.icon(
                    style: FilledButton.styleFrom(
                      backgroundColor: ParentTheme.primaryGreen,
                    ),
                    onPressed: () => setState(() => _tabIndex = 1),
                    icon: const Icon(Icons.location_on, size: 18),
                    label: const Text('Track My Kid'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _quickTile({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, color: ParentTheme.primaryBlue, size: 26),
              const SizedBox(height: 6),
              Text(
                label,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: ParentTheme.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildNotificationsTab() {
    final filteredDemo = _demoNotifications.where((n) {
      if (_notifFilter == 'All') return true;
      return n.category == _notifFilter;
    }).toList();

    final filteredLive = _liveNotifications.where((n) {
      if (_notifFilter == 'All') return true;
      final isAlert = n.eventType.toUpperCase().contains('ALERT') ||
          n.eventType.toUpperCase().contains('DELAY') ||
          n.eventType.toUpperCase().contains('INCIDENT');
      return _notifFilter == 'Alerts' ? isAlert : !isAlert;
    }).toList();

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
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
            if (_isDemoMode && _unreadNotifCount > 0)
              TextButton(
                onPressed: () {
                  setState(() {
                    _demoNotifications = _demoNotifications
                        .map((n) => n.copyWith(isRead: true))
                        .toList();
                  });
                },
                child: const Text('Mark all read'),
              ),
          ],
        ),
        const SizedBox(height: 10),
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: ParentTheme.softBlueBg,
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Row(
            children: [
              Icon(Icons.lock_outline, size: 16, color: ParentTheme.primaryBlue),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Lock-screen-safe alerts: sensitive child details and full addresses stay hidden until you open Kid T.',
                  style: TextStyle(
                    fontSize: 12,
                    color: ParentTheme.primaryBlue,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        if (_isDemoMode) ...[
          if (filteredDemo.isEmpty)
            const EmptyStateCard(
              icon: Icons.notifications_none,
              title: 'No matching notifications',
              message: 'Try switching the filter chip to All.',
            )
          else
            ...filteredDemo.map(
              (n) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: n.category == 'Alerts'
                          ? ParentTheme.softAmberBg
                          : ParentTheme.softGreenBg,
                      child: Icon(
                        n.category == 'Alerts'
                            ? Icons.notifications_active
                            : Icons.check_circle_outline,
                        color: n.category == 'Alerts'
                            ? ParentTheme.amberText
                            : ParentTheme.primaryGreen,
                        size: 20,
                      ),
                    ),
                    title: Text(
                      n.title,
                      style: TextStyle(
                        fontWeight:
                            n.isRead ? FontWeight.w600 : FontWeight.w800,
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
            ),
        ] else ...[
          if (filteredLive.isEmpty)
            const EmptyStateCard(
              icon: Icons.notifications_none,
              title: 'No notifications yet',
              message: 'Ride updates and safety alerts will appear here.',
            )
          else
            ...filteredLive.map(
              (n) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: ListTile(
                    leading: const CircleAvatar(
                      backgroundColor: ParentTheme.softGreenBg,
                      child: Icon(
                        Icons.check_circle,
                        color: ParentTheme.primaryGreen,
                        size: 20,
                      ),
                    ),
                    title: Text(
                      n.title,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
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
            ),
        ],
      ],
    );
  }

  Widget _buildProfileTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                const CircleAvatar(
                  radius: 30,
                  backgroundColor: ParentTheme.softBlueBg,
                  child: Icon(
                    Icons.person,
                    size: 32,
                    color: ParentTheme.primaryBlue,
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  _displayParentName,
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  _isDemoMode
                      ? '$_demoParentPhone · ${ParentDemoRepository.demoParentEmail}'
                      : 'Verified Parent Account (Live API)',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 12,
                    color: ParentTheme.textMuted,
                  ),
                ),
                const SizedBox(height: 8),
                StatusPill(
                  label: _isDemoMode
                      ? 'Simulated Demo Account'
                      : 'Live Parent Account',
                  backgroundColor: _isDemoMode
                      ? ParentTheme.softAmberBg
                      : ParentTheme.softGreenBg,
                  textColor: _isDemoMode
                      ? ParentTheme.amberText
                      : ParentTheme.primaryGreen,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        Card(
          child: Column(
            children: [
              ListTile(
                leading: const Icon(
                  Icons.child_care,
                  color: ParentTheme.primaryBlue,
                ),
                title: const Text('My Children'),
                subtitle: Text('${_activeChildren.length} registered profiles'),
                trailing: const Icon(Icons.chevron_right),
                onTap: _openMyChildren,
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(
                  Icons.place_outlined,
                  color: ParentTheme.primaryBlue,
                ),
                title: const Text('Saved Addresses'),
                subtitle: Text('${_savedAddresses.length} authorized locations'),
                trailing: const Icon(Icons.chevron_right),
                onTap: _openSavedAddresses,
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(
                  Icons.history,
                  color: ParentTheme.primaryBlue,
                ),
                title: const Text('Ride History'),
                subtitle: Text('${_rideHistory.length} completed auto rides'),
                trailing: const Icon(Icons.chevron_right),
                onTap: _openRideHistory,
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Safety & Support',
                  style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Need help with a ride, delay, or handover concern? Reach Kid T Safety Support anytime.',
                  style: TextStyle(fontSize: 12, color: ParentTheme.textMuted),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: _reportIssue,
                    icon: const Icon(Icons.support_agent),
                    label: const Text('Help & Report an Issue'),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        FilledButton.tonalIcon(
          onPressed: _signOut,
          icon: const Icon(Icons.logout),
          label: Text(_isDemoMode ? 'Exit Simulated Demo' : 'Log Out'),
        ),
      ],
    );
  }
}
