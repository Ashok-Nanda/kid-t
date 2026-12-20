import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import 'data/parent_demo_repository.dart';
import 'models/parent_demo_models.dart';
import 'screens/book_ride_flow_screen.dart';
import 'screens/my_children_screen.dart';
import 'screens/refer_and_earn_screen.dart';
import 'screens/ride_history_screen.dart';
import 'screens/saved_addresses_screen.dart';
import 'screens/track_my_kid_tab.dart';
import 'screens/welcome_auth_screen.dart';
import 'services/parent_referral_api.dart';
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

  // Refer & Earn state (synced across Home pill, Profile row, and ReferAndEarnScreen)
  late final ParentReferralApi _referralApi;
  ParentReferralSummary _referralSummary = const ParentReferralSummary(
    referralCode: ParentDemoRepository.demoReferralCode,
    pointsBalance: 0,
    pointsPerSubscription: ParentDemoRepository.referralRewardPoints,
    referrals: [],
  );

  @override
  void initState() {
    super.initState();
    _referralApi = ParentReferralApi(apiClient: widget.apiClient);
  }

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
    final demoReferrals = ParentDemoRepository.initialReferrals();
    final demoPoints = demoReferrals.fold<int>(
      0,
      (sum, r) => sum + r.pointsAwarded,
    );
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
      _referralSummary = ParentReferralSummary(
        referralCode: ParentDemoRepository.demoReferralCode,
        pointsBalance: demoPoints,
        pointsPerSubscription: ParentDemoRepository.referralRewardPoints,
        referrals: demoReferrals,
      );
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
      await _loadLiveReferrals();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _loadLiveReferrals() async {
    try {
      final summary = await _referralApi.getSummary();
      if (mounted) {
        setState(() => _referralSummary = summary);
      }
    } catch (_) {
      // Keep default summary if backend referral endpoint is unavailable
    }
  }

  Future<ParentReferralSummary> _handleInviteParent(
    String name,
    String contact,
  ) async {
    if (_isDemoMode) {
      final now = DateTime.now();
      final newRecord = ParentReferralRecord(
        id: 'ref-demo-${now.millisecondsSinceEpoch}',
        referredName: name,
        referredContactMasked: ParentDemoRepository.maskContact(contact),
        status: ReferralStatus.waitingForSubscription,
        pointsAwarded: 0,
        createdAt: now,
      );
      final updatedList = [newRecord, ..._referralSummary.referrals];
      final updatedSummary = ParentReferralSummary(
        referralCode: _referralSummary.referralCode,
        pointsBalance: updatedList.fold<int>(0, (s, r) => s + r.pointsAwarded),
        pointsPerSubscription: _referralSummary.pointsPerSubscription,
        referrals: updatedList,
      );
      setState(() => _referralSummary = updatedSummary);
      return updatedSummary;
    }

    await _referralApi.inviteParent(
      referredName: name,
      referredContact: contact,
    );
    final updatedSummary = await _referralApi.getSummary();
    if (mounted) {
      setState(() => _referralSummary = updatedSummary);
    }
    return updatedSummary;
  }

  Future<ParentReferralSummary> _handleActivateSubscription(
    String referralId,
  ) async {
    if (_isDemoMode) {
      final now = DateTime.now();
      final updatedList = _referralSummary.referrals.map((r) {
        if (r.id != referralId || r.status == ReferralStatus.subscribed) {
          return r;
        }
        return r.copyWith(
          status: ReferralStatus.subscribed,
          pointsAwarded: _referralSummary.pointsPerSubscription,
          subscribedAt: now,
        );
      }).toList();
      final updatedSummary = ParentReferralSummary(
        referralCode: _referralSummary.referralCode,
        pointsBalance: updatedList.fold<int>(0, (s, r) => s + r.pointsAwarded),
        pointsPerSubscription: _referralSummary.pointsPerSubscription,
        referrals: updatedList,
      );
      setState(() => _referralSummary = updatedSummary);
      return updatedSummary;
    }

    await _referralApi.activateSubscription(referralId);
    final updatedSummary = await _referralApi.getSummary();
    if (mounted) {
      setState(() => _referralSummary = updatedSummary);
    }
    return updatedSummary;
  }

  void _openReferAndEarn() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => ReferAndEarnScreen(
          isDemoMode: _isDemoMode,
          initialSummary: _referralSummary,
          onInviteParent: _handleInviteParent,
          onActivateSubscription: _handleActivateSubscription,
        ),
      ),
    );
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
            title: 'Auto Driver Linked & Stop Assigned (Simulated)',
            body:
                '${submission.driver.name} (${submission.driver.autoRegistration}) accepted ${submission.child.fullName}. Daily Morning & Return rides start automatically with Student ID Card Scan.',
            createdAt: now,
          ),
          ..._demoNotifications,
        ];
        _tabIndex = 1;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Auto driver ${submission.driver.name} linked! Daily rides start automatically.',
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
          const SnackBar(
            content: Text('Auto driver link & stop assignment submitted.'),
          ),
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
            if (!_isSignedIn)
              const KidTBrandHeader(
                title: 'Kid T — Parent',
                subtitle: ParentTheme.brandTagline,
              ),
            if (_isDemoMode) SimulatedDemoBanner(onExitDemo: _signOut),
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
                      duration: const Duration(milliseconds: 200),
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
          : Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                border: Border(
                  top: BorderSide(color: ParentTheme.cardBorder, width: 1),
                ),
                boxShadow: [
                  BoxShadow(
                    color: Color(0x0F0F172A),
                    blurRadius: 14,
                    offset: Offset(0, -4),
                  ),
                ],
              ),
              child: NavigationBar(
                selectedIndex: _tabIndex,
                onDestinationSelected: (i) => setState(() => _tabIndex = i),
                destinations: [
                  const NavigationDestination(
                    icon: Icon(Icons.home_outlined),
                    selectedIcon: Icon(Icons.home_rounded),
                    label: 'Home',
                  ),
                  const NavigationDestination(
                    icon: Icon(Icons.location_on_outlined),
                    selectedIcon: Icon(Icons.location_on_rounded),
                    label: 'Track',
                  ),
                  NavigationDestination(
                    icon: Badge(
                      isLabelVisible: _unreadNotifCount > 0,
                      backgroundColor: const Color(0xFFDC2626),
                      label: Text('$_unreadNotifCount'),
                      child: const Icon(Icons.notifications_outlined),
                    ),
                    selectedIcon: Badge(
                      isLabelVisible: _unreadNotifCount > 0,
                      backgroundColor: const Color(0xFFDC2626),
                      label: Text('$_unreadNotifCount'),
                      child: const Icon(Icons.notifications_rounded),
                    ),
                    label: 'Notifications',
                  ),
                  const NavigationDestination(
                    icon: Icon(Icons.person_outline_rounded),
                    selectedIcon: Icon(Icons.person_rounded),
                    label: 'Profile',
                  ),
                ],
              ),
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
        return Column(
          children: [
            _buildCompactBlueHeader(
              title: 'Track My Kid',
              subtitle: _isDemoMode
                  ? 'Simulated Auto Route Preview'
                  : 'Authorized Auto Ride Status',
              trailing: IconButton(
                onPressed: () {
                  if (_isDemoMode) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content:
                            Text('Simulated status refreshed (demo mode).'),
                      ),
                    );
                  } else if (_selectedLiveChild != null) {
                    _loadLiveChildJourney(_selectedLiveChild!);
                  }
                },
                icon: const Icon(Icons.refresh_rounded, color: Colors.white),
                tooltip: 'Refresh',
              ),
            ),
            Expanded(
              child: TrackMyKidTab(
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
                liveDirectRide:
                    _directRides.isNotEmpty ? _directRides.first : null,
                liveFreshness: freshness,
                loading: _loading,
                onRefresh: () {
                  if (_isDemoMode) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content:
                            Text('Simulated status refreshed (demo mode).'),
                      ),
                    );
                  } else if (_selectedLiveChild != null) {
                    _loadLiveChildJourney(_selectedLiveChild!);
                  }
                },
                onSimulateNextStage:
                    _isDemoMode ? _simulateNextRideStage : null,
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
              ),
            ),
          ],
        );
      case 2:
        return _buildNotificationsTab();
      default:
        return _buildProfileTab();
    }
  }

  Widget _buildCompactBlueHeader({
    required String title,
    String? subtitle,
    Widget? trailing,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 12, 10, 14),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [ParentTheme.primaryBlue, ParentTheme.primaryBlueDark],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Row(
        children: [
          const KidTEmblemBadge(size: 36),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                  ),
                ),
                if (subtitle != null)
                  Text(
                    subtitle,
                    style: const TextStyle(
                      color: Color(0xFFDCEBFF),
                      fontSize: 11.5,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
              ],
            ),
          ),
          if (trailing != null) trailing,
        ],
      ),
    );
  }

  Widget _buildHomeTab(
    ParentActiveJourneyView? view,
    LocationFreshness freshness,
  ) {
    final children = _activeChildren;
    final firstName = _displayParentName.split(' ').first;

    return ListView(
      padding: const EdgeInsets.only(bottom: 24),
      children: [
        // Curved Cobalt Blue Header + Floating Overlapping Greeting Card
        Stack(
          clipBehavior: Clip.none,
          children: [
            CurvedBlueBanner(
              height: 138,
              curveDepth: 26,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 10, 0),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const KidTEmblemBadge(size: 44),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Kid T',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 22,
                              fontWeight: FontWeight.w900,
                              letterSpacing: -0.4,
                              height: 1.1,
                            ),
                          ),
                          SizedBox(height: 2),
                          Text(
                            ParentTheme.brandTagline,
                            style: TextStyle(
                              color: Color(0xFFE9D5FF),
                              fontSize: 12,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: GoldCoinPointsPill(
                        points: _referralSummary.pointsBalance,
                        compact: true,
                        onTap: _openReferAndEarn,
                      ),
                    ),
                    const SizedBox(width: 4),
                    IconButton(
                      onPressed: () => setState(() => _tabIndex = 2),
                      tooltip: 'Notifications',
                      icon: Badge(
                        isLabelVisible: _unreadNotifCount > 0,
                        backgroundColor: const Color(0xFFDC2626),
                        label: Text('$_unreadNotifCount'),
                        child: const Icon(
                          Icons.notifications_none_rounded,
                          color: Colors.white,
                          size: 25,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Floating Overlapping Greeting Card
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 84, 16, 0),
              child: ParentSurfaceCard(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 14,
                ),
                child: Row(
                  children: [
                    Container(
                      width: 54,
                      height: 54,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFFDBEAFE), Color(0xFFDCFCE7)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: Colors.white,
                          width: 2.5,
                        ),
                        boxShadow: const [
                          BoxShadow(
                            color: Color(0x140F172A),
                            blurRadius: 8,
                            offset: Offset(0, 3),
                          ),
                        ],
                      ),
                      child: const Icon(
                        Icons.family_restroom_rounded,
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
                              fontSize: 19,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                              color: ParentTheme.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          const Text(
                            "Your child's private auto ride safety is our priority.",
                            style: TextStyle(
                              fontSize: 12.5,
                              color: ParentTheme.textSecondary,
                              height: 1.3,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),

        Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Today's Auto Ride Section
              SectionHeader(
                title: "Today's Auto Ride",
                trailing: StatusPill(
                  label: _isDemoMode
                      ? (_activeDemoRide != null ? 'On Time' : 'No Active Ride')
                      : (view?.journey?.status ?? 'Scheduled'),
                  backgroundColor: ParentTheme.softGreenBg,
                  textColor: ParentTheme.pillGreenText,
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
                  icon: Icons.electric_rickshaw,
                  title: 'No linked auto ride in progress',
                  message:
                      'Complete a one-time Auto Driver link to start automatic daily Morning & Return rides.',
                  actionLabel: 'Link Auto Driver & Assign Stop',
                  onAction: _openBookRideFlow,
                ),
              const SizedBox(height: 14),

              // Primary CTA: One-Time Link Auto Driver & Assign Stop
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: ParentTheme.primaryBlue,
                  padding: const EdgeInsets.symmetric(vertical: 15),
                ),
                onPressed:
                    children.isEmpty ? _openMyChildren : _openBookRideFlow,
                icon: const Icon(Icons.link_rounded),
                label: const Text('Link Auto Driver & Assign Stop'),
              ),
              const SizedBox(height: 18),

              // Navi-style 3x2 Quick Action Cards with Soft Mint (#E6FBF0) icon circles
              const SectionHeader(title: 'Quick Actions'),
              const SizedBox(height: 10),
              GridView.count(
                crossAxisCount: 3,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                childAspectRatio: 0.98,
                children: [
                  _quickTile(
                    icon: Icons.location_on_rounded,
                    label: 'Track My Kid',
                    badgeBg: ParentTheme.mintCircleBg,
                    iconColor: ParentTheme.vibrantMint,
                    onTap: () => setState(() => _tabIndex = 1),
                  ),
                  _quickTile(
                    icon: Icons.child_care_rounded,
                    label: 'My Children',
                    badgeBg: ParentTheme.mintCircleBg,
                    iconColor: ParentTheme.deepPlum,
                    onTap: _openMyChildren,
                  ),
                  _quickTile(
                    icon: Icons.card_giftcard_rounded,
                    label: 'Refer & Earn',
                    badgeBg: ParentTheme.softLavender,
                    iconColor: ParentTheme.deepPlum,
                    onTap: _openReferAndEarn,
                  ),
                  _quickTile(
                    icon: Icons.place_rounded,
                    label: 'Saved Addresses',
                    badgeBg: ParentTheme.mintCircleBg,
                    iconColor: ParentTheme.vibrantMint,
                    onTap: _openSavedAddresses,
                  ),
                  _quickTile(
                    icon: Icons.history_rounded,
                    label: 'Ride History',
                    badgeBg: ParentTheme.mintCircleBg,
                    iconColor: ParentTheme.deepPlum,
                    onTap: _openRideHistory,
                  ),
                  _quickTile(
                    icon: Icons.notifications_active_rounded,
                    label: 'Notifications',
                    badgeBg: ParentTheme.mintCircleBg,
                    iconColor: ParentTheme.vibrantMint,
                    badgeCount: _unreadNotifCount,
                    onTap: () => setState(() => _tabIndex = 2),
                  ),
                ],
              ),
              const SizedBox(height: 14),

              // Soft Lavender Refer & Earn Promo Card (Navi-style reward highlight)
              ParentSurfaceCard(
                color: ParentTheme.softLavender,
                borderColor: ParentTheme.lavenderBorder,
                padding: const EdgeInsets.all(14),
                onTap: _openReferAndEarn,
                child: Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            ParentTheme.goldCoinLight,
                            ParentTheme.goldCoin,
                          ],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.monetization_on_rounded,
                        color: ParentTheme.deepPlum,
                        size: 24,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Refer a Parent, Earn +500 Points',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: ParentTheme.deepPlum,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            'Balance: ${_referralSummary.pointsBalance} pts · Credited once your friend subscribes',
                            style: const TextStyle(
                              fontSize: 11.5,
                              color: ParentTheme.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(
                      Icons.chevron_right_rounded,
                      color: ParentTheme.deepPlum,
                    ),
                  ],
                ),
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
                  message:
                      'Create a child profile to link a verified daily auto driver.',
                  actionLabel: 'Add Child',
                  onAction: _openMyChildren,
                )
              else
                SizedBox(
                  height: 112,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: children.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 10),
                    itemBuilder: (ctx, i) {
                      final c = children[i];
                      final isSelected = _selectedChildId == c.id;
                      return SizedBox(
                        width: 224,
                        child: ParentSurfaceCard(
                          padding: const EdgeInsets.all(12),
                          borderColor: isSelected
                              ? ParentTheme.primaryBlue
                              : ParentTheme.cardBorder,
                          borderWidth: isSelected ? 1.8 : 1,
                          onTap: () {
                            if (_isDemoMode) {
                              setState(() => _selectedDemoChildId = c.id);
                            } else {
                              final live = _liveChildren
                                  .firstWhere((e) => e.id == c.id);
                              _loadLiveChildJourney(live);
                            }
                          },
                          child: Row(
                            children: [
                              CircleAvatar(
                                radius: 22,
                                backgroundColor: isSelected
                                    ? ParentTheme.softBlueBg
                                    : ParentTheme.softGreenBg,
                                child: Text(
                                  c.initials,
                                  style: TextStyle(
                                    color: isSelected
                                        ? ParentTheme.primaryBlue
                                        : ParentTheme.pillGreenText,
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
                                        fontWeight: FontWeight.w800,
                                        color: ParentTheme.textPrimary,
                                      ),
                                    ),
                                    Text(
                                      'Age ${c.ageYears} · ${c.displayCode}',
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 11.5,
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
                                        color: ParentTheme.pillGreenText,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
              const SizedBox(height: 16),

              // Warm Family Safety Footer Banner (Private Auto Rides only)
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFFE8F4FD), Color(0xFFE3F8EE)],
                    begin: Alignment.centerLeft,
                    end: Alignment.centerRight,
                  ),
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: const Color(0xFFCCE7F7)),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(13),
                      ),
                      child: const Icon(
                        Icons.verified_user_rounded,
                        color: ParentTheme.primaryGreen,
                        size: 24,
                      ),
                    ),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Trusted Private Auto Rides',
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w800,
                              color: ParentTheme.primaryBlueDark,
                            ),
                          ),
                          SizedBox(height: 2),
                          Text(
                            'One-time driver link, Student ID Card Scan confirmations & live speed tracking.',
                            style: TextStyle(
                              fontSize: 11.5,
                              color: ParentTheme.textSecondary,
                            ),
                          ),
                        ],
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

  Widget _buildDemoTodayRideCard(ParentRideRecord ride) {
    final isOnBoard = ride.stage.stepNumber >=
            RideStage.childPickupConfirmed.stepNumber &&
        ride.stage.stepNumber < RideStage.rideCompleted.stepNumber;
    final statusHeadline = isOnBoard ? 'On Board / Active' : ride.stage.label;

    return ParentSurfaceCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: ParentTheme.softGreenBg,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.electric_rickshaw,
                  color: ParentTheme.pillGreenText,
                  size: 22,
                ),
              ),
              const SizedBox(width: 11),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${ride.childName} · ${ride.scheduledTimeLabel}',
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: ParentTheme.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${ride.pickupLabel} → ${ride.dropoffLabel}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                        color: ParentTheme.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              const StatusPill(
                label: 'Simulated',
                backgroundColor: ParentTheme.softAmberBg,
                textColor: ParentTheme.amberText,
              ),
            ],
          ),
          const SizedBox(height: 12),

          // Light-mint status strip ("On Board / Active") + arrow (matches parent.png)
          Material(
            color: ParentTheme.mintStripBg,
            borderRadius: BorderRadius.circular(14),
            child: InkWell(
              onTap: () => setState(() => _tabIndex = 1),
              borderRadius: BorderRadius.circular(14),
              child: Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 13, vertical: 11),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: ParentTheme.mintStripBorder),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 38,
                      height: 38,
                      decoration: BoxDecoration(
                        color: const Color(0xFFFEF3C7),
                        borderRadius: BorderRadius.circular(11),
                      ),
                      child: const Icon(
                        Icons.electric_rickshaw_rounded,
                        color: Color(0xFFB45309),
                        size: 22,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            statusHeadline,
                            style: const TextStyle(
                              fontSize: 14.5,
                              fontWeight: FontWeight.w800,
                              color: ParentTheme.primaryGreen,
                            ),
                          ),
                          const SizedBox(height: 1),
                          Text(
                            'Driver: ${ride.driver.name} · ${ride.driver.autoRegistration}',
                            style: const TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF166534),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Icon(
                      Icons.chevron_right_rounded,
                      color: ParentTheme.primaryGreen,
                      size: 24,
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _quickTile({
    required IconData icon,
    required String label,
    required Color badgeBg,
    required Color iconColor,
    int badgeCount = 0,
    required VoidCallback onTap,
  }) {
    return ParentSurfaceCard(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      onTap: onTap,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Badge(
            isLabelVisible: badgeCount > 0,
            backgroundColor: const Color(0xFFDC2626),
            label: Text('$badgeCount'),
            child: Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: badgeBg,
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: iconColor, size: 22),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            label,
            textAlign: TextAlign.center,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w700,
              color: ParentTheme.textPrimary,
            ),
          ),
        ],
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

    return Column(
      children: [
        _buildCompactBlueHeader(
          title: 'Notifications',
          subtitle: 'Ride updates & safety alerts',
          trailing: _isDemoMode && _unreadNotifCount > 0
              ? IconButton(
                  onPressed: () {
                    setState(() {
                      _demoNotifications = _demoNotifications
                          .map((n) => n.copyWith(isRead: true))
                          .toList();
                    });
                  },
                  icon: const Icon(
                    Icons.done_all_rounded,
                    color: Colors.white,
                  ),
                  tooltip: 'Mark all read',
                )
              : null,
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 24),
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
                            onSelected: (_) =>
                                setState(() => _notifFilter = label),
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
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFBFDBFE)),
                ),
                child: const Row(
                  children: [
                    Icon(
                      Icons.lock_outline_rounded,
                      size: 16,
                      color: ParentTheme.primaryBlue,
                    ),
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
                      child: ParentSurfaceCard(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 12,
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              width: 38,
                              height: 38,
                              decoration: BoxDecoration(
                                color: n.category == 'Alerts'
                                    ? ParentTheme.softAmberBg
                                    : ParentTheme.softGreenBg,
                                shape: BoxShape.circle,
                              ),
                              child: Icon(
                                n.category == 'Alerts'
                                    ? Icons.notifications_active_rounded
                                    : Icons.check_circle_rounded,
                                color: n.category == 'Alerts'
                                    ? ParentTheme.amberText
                                    : ParentTheme.pillGreenText,
                                size: 20,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    n.title,
                                    style: TextStyle(
                                      fontWeight: n.isRead
                                          ? FontWeight.w700
                                          : FontWeight.w800,
                                      fontSize: 14,
                                      color: ParentTheme.textPrimary,
                                    ),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    n.body,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: ParentTheme.textSecondary,
                                      height: 1.35,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(
                              Icons.chevron_right_rounded,
                              color: ParentTheme.textMuted,
                              size: 20,
                            ),
                          ],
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
                      child: ParentSurfaceCard(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 12,
                        ),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              width: 38,
                              height: 38,
                              decoration: const BoxDecoration(
                                color: ParentTheme.softGreenBg,
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.check_circle_rounded,
                                color: ParentTheme.pillGreenText,
                                size: 20,
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    n.title,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 14,
                                      color: ParentTheme.textPrimary,
                                    ),
                                  ),
                                  const SizedBox(height: 3),
                                  Text(
                                    n.body,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: ParentTheme.textSecondary,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const Icon(
                              Icons.chevron_right_rounded,
                              color: ParentTheme.textMuted,
                              size: 20,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildProfileTab() {
    final children = _activeChildren;

    return ListView(
      padding: const EdgeInsets.only(bottom: 24),
      children: [
        // Curved Cobalt Blue Top Banner with Overlapping Circular Parent Avatar
        Stack(
          clipBehavior: Clip.none,
          alignment: Alignment.topCenter,
          children: [
            CurvedBlueBanner(
              height: 94,
              curveDepth: 22,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 10, 10, 0),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const KidTEmblemBadge(size: 34),
                    const SizedBox(width: 12),
                    const Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(top: 4),
                        child: Text(
                          'Profile',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 19,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.3,
                          ),
                        ),
                      ),
                    ),
                    IconButton(
                      onPressed: _reportIssue,
                      icon: const Icon(
                        Icons.support_agent_rounded,
                        color: Colors.white,
                      ),
                      tooltip: 'Safety Support',
                    ),
                  ],
                ),
              ),
            ),

            // Overlapping Circular Parent Avatar
            Padding(
              padding: const EdgeInsets.only(top: 52),
              child: Stack(
                children: [
                  Container(
                    width: 72,
                    height: 72,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFFDCFCE7), Color(0xFFDBEAFE)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white, width: 3.5),
                      boxShadow: ParentTheme.cardShadow,
                    ),
                    child: const Icon(
                      Icons.person_rounded,
                      size: 36,
                      color: ParentTheme.primaryBlue,
                    ),
                  ),
                  Positioned(
                    right: 1,
                    bottom: 1,
                    child: Container(
                      width: 22,
                      height: 22,
                      decoration: BoxDecoration(
                        color: ParentTheme.primaryBlue,
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white, width: 2),
                      ),
                      child: const Icon(
                        Icons.verified_rounded,
                        color: Colors.white,
                        size: 12,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),

        const SizedBox(height: 6),
        Text(
          _displayParentName,
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w800,
            color: ParentTheme.textPrimary,
          ),
        ),
        const SizedBox(height: 2),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Text(
            _isDemoMode
                ? '$_demoParentPhone · ${ParentDemoRepository.demoParentEmail}'
                : 'Verified Parent Account (Live API)',
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 11.5,
              color: ParentTheme.textMuted,
            ),
          ),
        ),
        const SizedBox(height: 6),
        Center(
          child: StatusPill(
            label: _isDemoMode
                ? 'Simulated Demo Account'
                : 'Live Parent Account',
            backgroundColor: _isDemoMode
                ? ParentTheme.softAmberBg
                : ParentTheme.softGreenBg,
            textColor: _isDemoMode
                ? ParentTheme.amberText
                : ParentTheme.pillGreenText,
          ),
        ),

        Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Family / Linked Children Summary Card
              ParentSurfaceCard(
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Family / Linked Children',
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: ParentTheme.textPrimary,
                          ),
                        ),
                        InkWell(
                          onTap: _openMyChildren,
                          borderRadius: BorderRadius.circular(12),
                          child: const Padding(
                            padding: EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            child: Text(
                              '+ Add',
                              style: TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                                color: ParentTheme.primaryBlue,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    if (children.isEmpty)
                      const Text(
                        'No children linked yet. Tap + Add to create a profile.',
                        style: TextStyle(
                          fontSize: 12,
                          color: ParentTheme.textMuted,
                        ),
                      )
                    else
                      SingleChildScrollView(
                        scrollDirection: Axis.horizontal,
                        child: Row(
                          children: children.map((c) {
                            return Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: InkWell(
                                onTap: _openMyChildren,
                                borderRadius: BorderRadius.circular(20),
                                child: Container(
                                  padding:
                                      const EdgeInsets.fromLTRB(6, 4, 10, 4),
                                  decoration: BoxDecoration(
                                    color: ParentTheme.surfaceCanvas,
                                    borderRadius: BorderRadius.circular(20),
                                    border: Border.all(
                                        color: ParentTheme.cardBorder),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      CircleAvatar(
                                        radius: 11,
                                        backgroundColor: ParentTheme.softBlueBg,
                                        child: Text(
                                          c.initials,
                                          style: const TextStyle(
                                            fontSize: 9.5,
                                            fontWeight: FontWeight.w800,
                                            color: ParentTheme.primaryBlue,
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 6),
                                      Text(
                                        '${c.fullName} · ${c.ageYears}y',
                                        style: const TextStyle(
                                          fontSize: 11.5,
                                          fontWeight: FontWeight.w700,
                                          color: ParentTheme.textPrimary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                            );
                          }).toList(),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 12),

              // Clean Settings Rows Card
              ParentSurfaceCard(
                padding: EdgeInsets.zero,
                child: Column(
                  children: [
                    _profileSettingsRow(
                      icon: Icons.card_giftcard_rounded,
                      iconBg: ParentTheme.softLavender,
                      iconColor: ParentTheme.deepPlum,
                      title: 'Refer & Earn',
                      subtitle:
                          '${_referralSummary.pointsBalance} Gold Coin pts · +500 per subscription',
                      onTap: _openReferAndEarn,
                    ),
                    const Divider(height: 1, indent: 62),
                    _profileSettingsRow(
                      icon: Icons.child_care_rounded,
                      iconBg: ParentTheme.mintCircleBg,
                      iconColor: ParentTheme.vibrantMint,
                      title: 'My Children',
                      subtitle: '${children.length} registered profiles',
                      onTap: _openMyChildren,
                    ),
                    const Divider(height: 1, indent: 62),
                    _profileSettingsRow(
                      icon: Icons.place_rounded,
                      iconBg: ParentTheme.softGreenBg,
                      iconColor: ParentTheme.pillGreenText,
                      title: 'Saved Addresses',
                      subtitle:
                          '${_savedAddresses.length} authorized locations',
                      onTap: _openSavedAddresses,
                    ),
                    const Divider(height: 1, indent: 62),
                    _profileSettingsRow(
                      icon: Icons.history_rounded,
                      iconBg: ParentTheme.softIndigoBg,
                      iconColor: ParentTheme.indigoText,
                      title: 'Ride History',
                      subtitle: '${_rideHistory.length} completed auto rides',
                      onTap: _openRideHistory,
                    ),
                    const Divider(height: 1, indent: 62),
                    _profileSettingsRow(
                      icon: Icons.support_agent_rounded,
                      iconBg: ParentTheme.softAmberBg,
                      iconColor: ParentTheme.amberText,
                      title: 'Help & Report an Issue',
                      subtitle: 'Kid T Safety Support desk',
                      onTap: _reportIssue,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // Soft Tinted Log Out / Exit Button (matching parent.png)
              FilledButton.tonalIcon(
                style: FilledButton.styleFrom(
                  backgroundColor: ParentTheme.softBlueBg,
                  foregroundColor: ParentTheme.primaryBlue,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                onPressed: _signOut,
                icon: const Icon(Icons.logout_rounded),
                label: Text(_isDemoMode ? 'Exit Simulated Demo' : 'Log Out'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _profileSettingsRow({
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
  }) {
    return ListTile(
      dense: true,
      visualDensity: const VisualDensity(vertical: -1),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 2),
      leading: Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
          color: iconBg,
          shape: BoxShape.circle,
        ),
        child: Icon(icon, color: iconColor, size: 20),
      ),
      title: Text(
        title,
        style: const TextStyle(
          fontSize: 14,
          fontWeight: FontWeight.w700,
          color: ParentTheme.textPrimary,
        ),
      ),
      subtitle: Text(
        subtitle,
        style: const TextStyle(
          fontSize: 11.5,
          color: ParentTheme.textMuted,
        ),
      ),
      trailing: const Icon(
        Icons.chevron_right_rounded,
        color: ParentTheme.textMuted,
      ),
      onTap: onTap,
    );
  }
}
