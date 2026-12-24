import 'dart:async';

import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import 'data/parent_demo_repository.dart';
import 'models/parent_demo_models.dart';
import 'screens/book_ride_flow_screen.dart';
import 'screens/child_timeline_tab.dart';
import 'screens/confirmation_alert_dialog.dart';
import 'screens/my_children_screen.dart';
import 'screens/notifications_screen.dart';
import 'screens/parent_onboarding_screen.dart';
import 'screens/refer_and_earn_screen.dart';
import 'screens/ride_history_screen.dart';
import 'screens/track_my_kid_tab.dart';
import 'screens/welcome_auth_screen.dart';
import 'services/attention_sound_service.dart';
import 'services/mobile_push_notification_service.dart';
import 'services/parent_referral_api.dart';
import 'services/parent_session_storage.dart';
import 'theme/parent_theme.dart';
import 'widgets/stop_arrival_countdown_card.dart';

void main() {
  const apiUrl = String.fromEnvironment(
    'KID_T_API_URL',
    defaultValue: 'http://localhost:4000/api/v1',
  );
  debugPrint('Kid T Parent API URL: $apiUrl');
  runApp(ParentApp(apiClient: KidTApiClient(baseUrl: apiUrl)));
}

class ParentApp extends StatefulWidget {
  const ParentApp({
    super.key,
    required this.apiClient,
    this.freshnessService = const LocationFreshnessService(),
  });

  final KidTApiClient apiClient;
  final LocationFreshnessService freshnessService;

  @override
  State<ParentApp> createState() => _ParentAppState();
}

class _ParentAppState extends State<ParentApp> {
  final KidTLanguageController _langController =
      KidTLanguageController(KidTLang.en);
  final ParentSessionStorage _storage = ParentSessionStorage();

  @override
  void initState() {
    super.initState();
    _langController.addListener(_persistLanguage);
    _loadLanguage();
  }

  Future<void> _loadLanguage() async {
    final code = await _storage.loadLanguageCode();
    _langController.setLanguageByCode(code);
  }

  void _persistLanguage() {
    _storage.saveLanguageCode(_langController.code);
  }

  @override
  void dispose() {
    _langController.removeListener(_persistLanguage);
    _langController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return KidTLanguageScope(
      controller: _langController,
      child: MaterialApp(
        title: 'Kid T — Parent App',
        debugShowCheckedModeBanner: false,
        theme: ParentTheme.buildTheme(),
        home: ParentHomeScreen(
          apiClient: widget.apiClient,
          freshnessService: widget.freshnessService,
        ),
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
  final ParentSessionStorage _sessionStorage = ParentSessionStorage();

  // Live API state
  AuthSession? _session;
  bool _restoringSession = true;
  bool _onboardingComplete = false;
  List<ChildSummary> _liveChildren = const [];
  ChildSummary? _selectedLiveChild;
  ParentActiveJourneyView? _activeJourney;
  List<DirectRideView> _directRides = const [];
  List<NotificationItem> _liveNotifications = const [];
  List<Map<String, dynamic>> _rosterLinks = const [];
  String? _liveParentPhone;
  String? _liveParentEmail;
  List<Map<String, dynamic>> _pendingConfirmations = const [];
  final Set<String> _alertedConfirmationIds = {};
  final Set<String> _seenNotificationIds = {};
  final Set<String> _alertedCountdownRideIds = {};
  bool _initialNotifsSeeded = false;
  ({String title, String body})? _foregroundPushBanner;
  bool _confirmationDialogOpen = false;
  Timer? _confirmationPollTimer;
  Map<String, dynamic>? _liveRecurringTrack;
  List<Map<String, dynamic>> _timelineEvents = const [];
  bool _timelineLoading = false;
  String? _error;
  bool _loading = false;

  // Interactive Demo Mode state (clearly isolated & labelled)
  bool _isDemoMode = false;
  String _demoParentPhone = ParentDemoRepository.demoParentPhone;
  List<ParentChildProfile> _demoChildren = const [];
  String? _selectedDemoChildId;
  ParentRideRecord? _activeDemoRide;
  List<ParentRideRecord> _rideHistory = const [];
  List<ParentNotificationRecord> _demoNotifications = const [];

  // Navigation & UI state
  int _tabIndex = 0;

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
    widget.apiClient.onSessionRefreshed = (refreshed) {
      _sessionStorage.saveSession(refreshed);
      if (mounted) setState(() => _session = refreshed);
    };
    widget.apiClient.onSessionRevoked = () {
      _sessionStorage.clearSession();
      if (mounted) {
        setState(() {
          _session = null;
          _error = 'Session expired. Please sign in again.';
        });
      }
    };
    _restorePersistedSession();
  }

  @override
  void dispose() {
    _confirmationPollTimer?.cancel();
    _confirmationPollTimer = null;
    AttentionSoundService.stopAttentionAlert();
    super.dispose();
  }

  Future<void> _restorePersistedSession() async {
    try {
      final results = await Future.wait([
        _sessionStorage.loadSession(),
        _sessionStorage.isOnboardingComplete(),
      ]);
      var saved = results[0] as AuthSession?;
      final onboardingDone = results[1] as bool;
      if (saved == null) {
        saved = await widget.apiClient.restoreSession(role: 'GUARDIAN');
        if (saved != null) {
          await _sessionStorage.saveSession(saved);
        }
      }
      if (!mounted) return;
      if (saved != null) {
        widget.apiClient.setSession(saved);
        setState(() {
          _session = saved;
          _onboardingComplete = true;
          _restoringSession = false;
        });
        await _applyLiveSession(saved);
      } else {
        setState(() {
          _onboardingComplete = onboardingDone;
          _restoringSession = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _restoringSession = false);
    }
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

  Map<String, dynamic>? get _selectedChildRosterLink {
    final childId = _selectedChildId;
    if (childId == null) {
      return _rosterLinks.isNotEmpty ? _rosterLinks.first : null;
    }
    for (final link in _rosterLinks) {
      if (link['childId'] == childId) return link;
    }
    return null;
  }

  Future<bool> _trySilentTokenRefresh() async {
    final current = _session;
    if (current == null || current.refreshToken.isEmpty) return false;
    try {
      final refreshed =
          await widget.apiClient.refreshSession(current.refreshToken);
      await _sessionStorage.saveSession(refreshed);
      if (mounted) setState(() => _session = refreshed);
      return true;
    } on KidTApiException catch (e) {
      if (e.statusCode == 401) {
        await _sessionStorage.clearSession();
        widget.apiClient.setSession(null);
        if (mounted) {
          setState(() {
            _session = null;
            _error = 'Session expired. Please sign in again.';
          });
        }
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  Future<void> _applyLiveSession(AuthSession session) async {
    var activeSession = session;
    widget.apiClient.setSession(activeSession);
    await _sessionStorage.saveSession(activeSession);
    List<ChildSummary> children = const [];
    try {
      children = await widget.apiClient.listParentChildren();
    } on KidTApiException catch (e) {
      if (e.statusCode == 401) {
        final refreshed = await _trySilentTokenRefresh();
        if (refreshed) {
          activeSession = _session ?? activeSession;
          try {
            children = await widget.apiClient.listParentChildren();
          } catch (_) {}
        }
      }
    } catch (_) {
      // Keep parent logged in even if children list call fails transiently
    }
    if (!mounted) return;
    setState(() {
      _isDemoMode = false;
      _session = _session ?? activeSession;
      _onboardingComplete = true;
      _tabIndex = 0;
      _liveChildren = children;
      _selectedLiveChild = children.isNotEmpty ? children.first : null;
    });
    if (_selectedLiveChild != null) {
      await _loadLiveChildJourney(_selectedLiveChild!);
    }
    await Future.wait([
      _loadLiveReferrals(),
      _loadLiveRoster(),
      _loadLiveParentProfile(),
      _pollPendingConfirmations(),
      MobilePushNotificationService.requestPermission(),
    ]);
    _startConfirmationPolling();
  }

  Future<void> _loadLiveParentProfile() async {
    try {
      final profile = await widget.apiClient.fetchParentProfile();
      if (!mounted) return;
      final ph = (profile['phone'] ?? '').toString().trim();
      final em = (profile['email'] ?? '').toString().trim();
      setState(() {
        if (ph.isNotEmpty && !ph.startsWith('v1:')) _liveParentPhone = ph;
        if (em.isNotEmpty && !em.startsWith('v1:')) _liveParentEmail = em;
      });
    } catch (_) {}
  }

  void _startConfirmationPolling() {
    _confirmationPollTimer?.cancel();
    _confirmationPollTimer = Timer.periodic(
      const Duration(seconds: 5),
      (_) => _pollPendingConfirmations(),
    );
  }

  Future<void> _handleIncomingPushAlerts(
    List<NotificationItem> freshNotifs,
    Map<String, dynamic>? liveTrack,
  ) async {
    if (!_initialNotifsSeeded) {
      for (final n in freshNotifs) {
        _seenNotificationIds.add(n.id);
      }
      _initialNotifsSeeded = true;
    } else {
      for (final n in freshNotifs) {
        if (_seenNotificationIds.add(n.id)) {
          await MobilePushNotificationService.showPushNotification(
            id: n.id.hashCode & 0x7fffffff,
            title: n.title,
            body: n.body,
          );
          if (n.eventType == 'ARRIVING_SOON' && liveTrack?['rideId'] != null) {
            _alertedCountdownRideIds.add(liveTrack!['rideId'].toString());
          }
          if (mounted) {
            setState(() {
              _foregroundPushBanner = (title: n.title, body: n.body);
            });
          }
        }
      }
    }

    if (liveTrack != null && liveTrack['status'] == 'ACTIVE') {
      final rideId = (liveTrack['rideId'] ?? '').toString();
      final etaSec = (liveTrack['etaSecondsToNextStop'] as num?)?.toInt();
      final countdownActive = liveTrack['countdownActive'] == true ||
          (etaSec != null && etaSec <= 120);
      if (countdownActive &&
          rideId.isNotEmpty &&
          _alertedCountdownRideIds.add(rideId)) {
        const title = 'Auto arriving in ~2 minutes!';
        const body =
            'Your fixed daily auto driver is approaching your stop. Please be ready!';
        await MobilePushNotificationService.showPushNotification(
          id: rideId.hashCode & 0x7fffffff,
          title: title,
          body: body,
        );
        if (mounted) {
          setState(() {
            _foregroundPushBanner = (title: title, body: body);
          });
        }
      }
    }
  }

  Future<void> _pollPendingConfirmations() async {
    if (_isDemoMode || _session == null || !mounted) return;
    try {
      final child = _selectedLiveChild;
      final results = await Future.wait<dynamic>([
        widget.apiClient.listParentPendingConfirmations(),
        widget.apiClient.listNotifications(),
        if (child != null) _loadLiveTrackSafe(child.id),
      ]);
      final pending = results[0] as List<Map<String, dynamic>>;
      final freshNotifs = results[1] as List<NotificationItem>;
      final freshTrack =
          child != null ? results[2] as Map<String, dynamic>? : _liveRecurringTrack;
      if (!mounted) return;
      setState(() {
        _pendingConfirmations = pending;
        _liveNotifications = freshNotifs;
        if (child != null) {
          _liveRecurringTrack = freshTrack;
        }
      });
      await _handleIncomingPushAlerts(freshNotifs, freshTrack);
      if (pending.isNotEmpty && !_confirmationDialogOpen) {
        final nextReq = pending.firstWhere(
          (r) => !_alertedConfirmationIds.contains((r['id'] ?? '').toString()),
          orElse: () => const <String, dynamic>{},
        );
        final reqId = (nextReq['id'] ?? '').toString();
        if (reqId.isNotEmpty) {
          _alertedConfirmationIds.add(reqId);
          _confirmationDialogOpen = true;
          await MobilePushNotificationService.showPushNotification(
            id: reqId.hashCode & 0x7fffffff,
            title: 'Child Boarding Confirmation Needed',
            body:
                'Tap to confirm ${(nextReq['childName'] ?? 'your child').toString()} at ${(nextReq['stopName'] ?? 'the stop').toString()}.',
          );
          if (!mounted) return;
          await showManualConfirmationDialog(
            context: context,
            request: nextReq,
            onRespond: _respondManualConfirmation,
          );
          if (mounted) {
            _confirmationDialogOpen = false;
          }
        }
      }
    } catch (_) {}
  }

  Future<void> _respondManualConfirmation(
    String requestId,
    String status,
  ) async {
    await widget.apiClient.respondManualConfirmation(
      requestId: requestId,
      status: status,
    );
    if (!mounted) return;
    setState(() {
      _pendingConfirmations = _pendingConfirmations
          .where((r) => (r['id'] ?? '').toString() != requestId)
          .toList();
    });
    if (_selectedLiveChild != null) {
      await _loadLiveChildJourney(_selectedLiveChild!);
    }
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: status == 'CONFIRMED'
            ? ParentTheme.vibrantMint
            : const Color(0xFF991B1B),
        content: Text(
          status == 'CONFIRMED'
              ? 'Confirmed! Updated child ride timeline & notified Auto Driver.'
              : 'Declined confirmation & alerted Auto Driver immediately.',
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
      ),
    );
  }

  Future<void> _loadLiveRoster() async {
    try {
      final list = await widget.apiClient.listParentRoster();
      if (mounted) setState(() => _rosterLinks = list);
      if (_selectedLiveChild != null) {
        final track = await _loadLiveTrackSafe(_selectedLiveChild!.id);
        if (mounted) setState(() => _liveRecurringTrack = track);
      }
    } catch (_) {
      // Keep current roster links
    }
  }

  Future<Map<String, dynamic>?> _loadLiveTrackSafe(String childId) async {
    try {
      return await widget.apiClient.getParentLiveTrack(childId);
    } catch (_) {
      return null;
    }
  }

  Future<void> _loadChildTimeline(ChildSummary child) async {
    setState(() => _timelineLoading = true);
    try {
      final rows = await widget.apiClient.getChildTimeline(
        childId: child.id,
        days: 7,
      );
      if (mounted) setState(() => _timelineEvents = rows);
    } catch (_) {
      // Keep current timeline if transient error
    } finally {
      if (mounted) setState(() => _timelineLoading = false);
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
        widget.apiClient.getChildTimeline(childId: child.id, days: 7),
        _loadLiveTrackSafe(child.id),
      ]);
      setState(() {
        _activeJourney = results[0] as ParentActiveJourneyView;
        _liveNotifications = results[1] as List<NotificationItem>;
        _directRides = results[2] as List<DirectRideView>;
        _timelineEvents = results[3] as List<Map<String, dynamic>>;
        _liveRecurringTrack = results[4] as Map<String, dynamic>?;
      });
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openBookRideFlow({ParentChildProfile? initialChild}) async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute(
        builder: (_) => BookRideFlowScreen(
          children: _activeChildren,
          initialRoster: _rosterLinks,
          initialChild: initialChild,
          onLinkDriver: ({
            required String childId,
            required String studentIdCardCode,
            required String driverMobileNumber,
          }) =>
              widget.apiClient.linkDriverByMobile(
            childId: childId,
            studentIdCardCode: studentIdCardCode,
            driverMobileNumber: driverMobileNumber,
          ),
          onRefreshRoster: () async {
            final updated = await widget.apiClient.listParentRoster();
            if (mounted) setState(() => _rosterLinks = updated);
            return updated;
          },
          onAssignStops: ({
            required String childId,
            required String routeId,
            required String pickupStopId,
            required String dropStopId,
          }) async {
            await widget.apiClient.assignChildStops(
              childId: childId,
              routeId: routeId,
              pickupStopId: pickupStopId,
              dropStopId: dropStopId,
            );
            await _loadLiveRoster();
          },
        ),
      ),
    );
    await _loadLiveRoster();
  }

  void _openMyChildren() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => MyChildrenScreen(
          children: _activeChildren,
          isDemoMode: _isDemoMode,
          onCreateChildRemote: ({
            required String fullName,
            String? studentCode,
            String? careNotes,
            String relationship = 'Parent',
          }) async {
            final created = await widget.apiClient.createParentChild(
              fullName: fullName,
              studentIdCardCode: studentCode,
              careNotes: careNotes,
              relationship: relationship,
            );
            final updated = await widget.apiClient.listParentChildren();
            if (mounted) {
              setState(() {
                _liveChildren = updated;
                _selectedLiveChild ??=
                    updated.isNotEmpty ? updated.first : created;
              });
            }
            return ParentChildProfile(
              id: created.id,
              displayCode: created.displayCode,
              fullName: created.fullName,
              ageYears: 8,
              careNotes: created.gradeOrGroup ??
                  'Confirm boarding & drop-off via Student ID Card Scan.',
              relationship: created.relationship,
            );
          },
          onAddChild: (_) {},
          onBookRideForChild: (child) => _openBookRideFlow(initialChild: child),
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
      dropoffTimestamp: nextStage == RideStage.rideCompleted
          ? (current.dropoffTimestamp ?? now)
          : current.dropoffTimestamp,
    );

    setState(() {
      _activeDemoRide = updated;
      _demoNotifications = [
        ParentNotificationRecord(
          id: 'notif-stage-${now.millisecondsSinceEpoch}',
          category: nextStage == RideStage.arrivedAtPickup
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
    _confirmationPollTimer?.cancel();
    _confirmationPollTimer = null;
    await AttentionSoundService.stopAttentionAlert();
    if (_isDemoMode) {
      setState(() {
        _isDemoMode = false;
        _tabIndex = 0;
        _activeDemoRide = null;
      });
      return;
    }
    await widget.apiClient.logout();
    await _sessionStorage.clearSession();
    setState(() {
      _session = null;
      _liveChildren = const [];
      _selectedLiveChild = null;
      _activeJourney = null;
      _liveNotifications = const [];
      _pendingConfirmations = const [];
      _alertedConfirmationIds.clear();
      _seenNotificationIds.clear();
      _alertedCountdownRideIds.clear();
      _initialNotifsSeeded = false;
      _foregroundPushBanner = null;
      _directRides = const [];
      _rosterLinks = const [];
      _liveRecurringTrack = null;
      _tabIndex = 0;
    });
  }

  int get _unreadNotifCount {
    if (_isDemoMode) {
      return _demoNotifications.where((n) => !n.isRead).length;
    }
    return _pendingConfirmations.isNotEmpty
        ? _pendingConfirmations.length
        : _liveNotifications.length;
  }

  @override
  Widget build(BuildContext context) {
    if (_restoringSession) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    if (!_isSignedIn && !_onboardingComplete) {
      return ParentOnboardingScreen(
        onFinished: () async {
          await _sessionStorage.setOnboardingComplete();
          if (mounted) setState(() => _onboardingComplete = true);
        },
      );
    }

    final view = _activeJourney;
    final freshness = view == null
        ? LocationFreshness.unavailable
        : widget.freshnessService.classify(view.location?.recordedAt);

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            if (_isDemoMode) SimulatedDemoBanner(onExitDemo: _signOut),
            if (_foregroundPushBanner != null && _isSignedIn)
              Container(
                key: const Key('banner_mobile_push_alert'),
                margin: const EdgeInsets.fromLTRB(12, 8, 12, 4),
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 10,
                ),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [ParentTheme.deepPlum, ParentTheme.deepPlumSoft],
                  ),
                  borderRadius: BorderRadius.circular(14),
                  boxShadow: ParentTheme.cardShadow,
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.notifications_active_rounded,
                      color: ParentTheme.vibrantMint,
                      size: 20,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _foregroundPushBanner!.title,
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w800,
                              fontSize: 12.5,
                            ),
                          ),
                          Text(
                            _foregroundPushBanner!.body,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Color(0xFFE9D5FF),
                              fontSize: 11.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      visualDensity: VisualDensity.compact,
                      onPressed: () =>
                          setState(() => _foregroundPushBanner = null),
                      icon: const Icon(
                        Icons.close_rounded,
                        color: Colors.white70,
                        size: 18,
                      ),
                    ),
                  ],
                ),
              ),
            Expanded(
              child: !_isSignedIn
                  ? WelcomeAuthScreen(
                      onSendOtp: (phone) async {
                        setState(() => _error = null);
                        try {
                          final res = await widget.apiClient.sendOtp(
                            phone: phone,
                            role: 'GUARDIAN',
                          );
                          return res['isNewUser'] == true;
                        } catch (e) {
                          setState(() => _error = 'Could not send OTP: $e');
                          rethrow;
                        }
                      },
                      onVerifyOtp: (phone, otp) async {
                        setState(() => _error = null);
                        try {
                          final session = await widget.apiClient.verifyOtp(
                            phone: phone,
                            otp: otp,
                            role: 'GUARDIAN',
                          );
                          await _applyLiveSession(session);
                        } catch (e) {
                          setState(() => _error = e.toString());
                        }
                      },
                      onGoogleSignIn: (email) async {
                        setState(() => _error = null);
                        try {
                          final session =
                              await widget.apiClient.loginWithGoogle(
                            email: email,
                            role: 'GUARDIAN',
                          );
                          await _applyLiveSession(session);
                        } catch (e) {
                          setState(() => _error = e.toString());
                        }
                      },
                      onReplayIntro: () =>
                          setState(() => _onboardingComplete = false),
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
                onDestinationSelected: (i) {
                  setState(() => _tabIndex = i);
                  if (i == 2 && _selectedLiveChild != null) {
                    _loadChildTimeline(_selectedLiveChild!);
                  }
                },
                destinations: [
                  NavigationDestination(
                    icon: const Icon(Icons.home_outlined),
                    selectedIcon: const Icon(Icons.home_rounded),
                    label: KidTLanguageScope.tr(context, 'home'),
                  ),
                  NavigationDestination(
                    icon: const Icon(Icons.location_on_outlined),
                    selectedIcon: const Icon(Icons.location_on_rounded),
                    label: KidTLanguageScope.tr(context, 'track'),
                  ),
                  NavigationDestination(
                    icon: const Icon(Icons.timeline_outlined),
                    selectedIcon: const Icon(Icons.timeline_rounded),
                    label: KidTLanguageScope.tr(context, 'timeline'),
                  ),
                  NavigationDestination(
                    icon: const Icon(Icons.card_giftcard_outlined),
                    selectedIcon: const Icon(Icons.card_giftcard_rounded),
                    label: KidTLanguageScope.tr(context, 'referral'),
                  ),
                  NavigationDestination(
                    icon: const Icon(Icons.person_outline_rounded),
                    selectedIcon: const Icon(Icons.person_rounded),
                    label: KidTLanguageScope.tr(context, 'profile'),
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
                linkedRoster: _selectedChildRosterLink,
                liveRecurringTrack: _liveRecurringTrack,
              ),
            ),
          ],
        );
      case 2:
        return ChildTimelineTab(
          children: _activeChildren,
          selectedChildId: _selectedChildId,
          onSelectChild: (id) {
            final child = _liveChildren.firstWhere((c) => c.id == id);
            _loadLiveChildJourney(child);
          },
          events: _timelineEvents,
          loading: _timelineLoading,
          onRefresh: () async {
            if (_selectedLiveChild != null) {
              await _loadChildTimeline(_selectedLiveChild!);
            }
          },
        );
      case 3:
        return ReferAndEarnScreen(
          isDemoMode: _isDemoMode,
          initialSummary: _referralSummary,
          onInviteParent: _handleInviteParent,
          onActivateSubscription: _handleActivateSubscription,
          showBackButton: false,
        );
      default:
        return _buildProfileTab();
    }
  }

  Future<void> _openAlertsModal() async {
    if (!_isDemoMode && _session != null) {
      try {
        final results = await Future.wait([
          widget.apiClient.listNotifications(),
          widget.apiClient.listParentPendingConfirmations(),
        ]);
        if (mounted) {
          setState(() {
            _liveNotifications = results[0] as List<NotificationItem>;
            _pendingConfirmations = results[1] as List<Map<String, dynamic>>;
          });
        }
      } catch (_) {}
    }
    if (!mounted) return;
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => ParentNotificationsScreen(
          isDemoMode: _isDemoMode,
          demoNotifications: _demoNotifications,
          liveNotifications: _liveNotifications,
          pendingConfirmations: _pendingConfirmations,
          onRespondConfirmation: _respondManualConfirmation,
          onRefreshLive: () async {
            final fresh = await widget.apiClient.listNotifications();
            if (mounted) {
              setState(() => _liveNotifications = fresh);
            }
            return fresh;
          },
          onMarkAllDemoRead: () {
            if (!mounted) return;
            setState(() {
              _demoNotifications = _demoNotifications
                  .map((n) => n.copyWith(isRead: true))
                  .toList();
            });
          },
        ),
      ),
    );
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
    final selectedLink = _selectedChildRosterLink;
    final hasAttachedDriver = selectedLink != null;
    final recurringActive =
        !_isDemoMode && _liveRecurringTrack?['status'] == 'ACTIVE';
    final liveEtaSec =
        (_liveRecurringTrack?['etaSecondsToNextStop'] as num?)?.toInt();
    final showHomeCountdown =
        (_isDemoMode && _activeDemoRide?.stage == RideStage.driverEnRoute) ||
            (recurringActive &&
                (_liveRecurringTrack?['countdownActive'] == true ||
                    (liveEtaSec != null && liveEtaSec <= 120)));
    final linkAccepted = selectedLink?['status'] == 'ACCEPTED';
    final stopsAssigned = selectedLink?['routeId'] != null &&
        selectedLink?['pickupStopId'] != null &&
        selectedLink?['dropStopId'] != null;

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
                      onPressed: _openAlertsModal,
                      tooltip: KidTLanguageScope.tr(context, 'notifications_title'),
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
                            '${KidTLanguageScope.tr(context, 'hello')}, $firstName!',
                            style: const TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.3,
                              color: ParentTheme.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            KidTLanguageScope.tr(context, 'safety_priority'),
                            style: const TextStyle(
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
              // Urgent Confirmation Alerts (when driver tapped student in list without ID scan)
              if (_pendingConfirmations.isNotEmpty) ...[
                ..._pendingConfirmations.map((req) {
                  final childName = (req['childName'] ?? 'Child').toString();
                  final stopName = (req['stopName'] ?? 'Stop').toString();
                  final eventType =
                      (req['eventType'] ?? 'PICKUP').toString().toUpperCase();
                  final isDrop = eventType == 'DROP';
                  return Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFFFEF2F2), Color(0xFFFFFBEB)],
                      ),
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(
                        color: const Color(0xFFDC2626),
                        width: 1.5,
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            const CircleAvatar(
                              radius: 16,
                              backgroundColor: Color(0xFFDC2626),
                              child: Icon(
                                Icons.notifications_active_rounded,
                                color: Colors.white,
                                size: 18,
                              ),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                'Your child ($childName) ${isDrop ? 'drop' : 'pickup'} — can you confirm?',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 13.5,
                                  color: Color(0xFF7F1D1D),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Requested at $stopName · Tap below to inspect location on map & confirm.',
                          style: const TextStyle(
                            fontSize: 12,
                            color: Color(0xFF991B1B),
                          ),
                        ),
                        const SizedBox(height: 10),
                        FilledButton.icon(
                          style: FilledButton.styleFrom(
                            backgroundColor: const Color(0xFFDC2626),
                            foregroundColor: Colors.white,
                            shape: const StadiumBorder(),
                          ),
                          onPressed: () async {
                            await AttentionSoundService.playAttentionAlert();
                            if (!mounted) return;
                            await showManualConfirmationDialog(
                              context: context,
                              request: req,
                              onRespond: _respondManualConfirmation,
                            );
                          },
                          icon: const Icon(Icons.map_rounded, size: 18),
                          label: const Text('Show Location on Map & Confirm'),
                        ),
                      ],
                    ),
                  );
                }),
              ],

              // Today's Auto Ride Section
              SectionHeader(
                title: KidTLanguageScope.tr(context, 'todays_auto_ride'),
                trailing: StatusPill(
                  label: _isDemoMode
                      ? (_activeDemoRide != null ? 'On Time' : 'No Active Ride')
                      : (recurringActive
                          ? 'Active'
                          : (view?.journey?.status ??
                              (hasAttachedDriver
                                  ? (linkAccepted
                                      ? (stopsAssigned
                                          ? 'Scheduled'
                                          : 'Assign Stops')
                                      : 'Pending')
                                  : 'Scheduled'))),
                  backgroundColor: ParentTheme.softGreenBg,
                  textColor: ParentTheme.pillGreenText,
                ),
              ),
              const SizedBox(height: 10),
              if (showHomeCountdown) ...[
                StopArrivalCountdownCard(
                  pickupLabel: _isDemoMode
                      ? (_activeDemoRide?.pickupLabel ??
                          'Authorized Pickup Stop')
                      : 'Authorized Pickup Stop',
                  speedKmh: _isDemoMode
                      ? (_activeDemoRide?.speedKmh ?? 32)
                      : ((_liveRecurringTrack?['speedKmh'] as num?)?.round() ??
                          0),
                  isDemoMode: _isDemoMode,
                  initialSeconds: _isDemoMode ? 118 : (liveEtaSec ?? 118),
                  onTap: () => setState(() => _tabIndex = 1),
                ),
                const SizedBox(height: 12),
              ],
              if (_rosterLinks.isNotEmpty) ...[
                ..._rosterLinks.map((link) {
                  final accepted = link['status'] == 'ACCEPTED';
                  final hasStops = link['routeId'] != null &&
                      link['pickupStopId'] != null &&
                      link['dropStopId'] != null;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: ParentSurfaceCard(
                      color: accepted
                          ? ParentTheme.softGreenBg
                          : ParentTheme.softAmberBg,
                      padding: const EdgeInsets.all(13),
                      onTap: _openBookRideFlow,
                      child: Row(
                        children: [
                          Icon(
                            accepted
                                ? Icons.check_circle_rounded
                                : Icons.hourglass_top_rounded,
                            color: accepted
                                ? ParentTheme.pillGreenText
                                : ParentTheme.amberText,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  accepted
                                      ? KidTLanguageScope.tr(
                                          context, 'driver_accepted')
                                      : KidTLanguageScope.tr(
                                          context, 'waiting_driver_accept'),
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w800,
                                    color: accepted
                                        ? ParentTheme.pillGreenText
                                        : ParentTheme.amberText,
                                  ),
                                ),
                                Text(
                                  '${link['childName'] ?? ''} · ${link['driverName'] ?? ''}'
                                  '${(link['driverMobile'] ?? '').toString().isNotEmpty ? ' (${link['driverMobile']})' : ''}'
                                  '${accepted ? (hasStops ? ' · Stops assigned' : ' · Tap to assign stops') : ''}',
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    color: ParentTheme.textSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const Icon(Icons.chevron_right_rounded),
                        ],
                      ),
                    ),
                  );
                }),
              ],
              if (_isDemoMode && _activeDemoRide != null)
                _buildDemoTodayRideCard(_activeDemoRide!)
              else if (!_isDemoMode && view?.journey != null)
                JourneyStatusCard(
                  journey: view!.journey!,
                  freshness: freshness,
                  lastLocationAt: view.location?.recordedAt,
                )
              else if (recurringActive)
                _buildLiveRecurringRideCard(
                  _liveRecurringTrack!,
                  selectedLink,
                )
              else if (!_isDemoMode && hasAttachedDriver) ...[
                if (linkAccepted && stopsAssigned)
                  ParentSurfaceCard(
                    padding: const EdgeInsets.all(14),
                    onTap: () => setState(() => _tabIndex = 1),
                    child: Row(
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
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Daily Auto Ride Scheduled',
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                  color: ParentTheme.textPrimary,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                'Waiting for ${selectedLink['driverName'] ?? 'your Auto Driver'} to start today\'s ride.',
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
                        ),
                      ],
                    ),
                  ),
              ] else
                EmptyStateCard(
                  icon: Icons.electric_rickshaw,
                  title: 'No linked auto ride in progress',
                  message:
                      'Complete a one-time Auto Driver link to start automatic daily Morning & Return rides.',
                  actionLabel: KidTLanguageScope.tr(context, 'link_driver_stop'),
                  onAction:
                      children.isEmpty ? _openMyChildren : _openBookRideFlow,
                ),
              const SizedBox(height: 18),

              // Navi-style 3x2 Quick Action Cards with Soft Mint (#E6FBF0) icon circles
              SectionHeader(
                title: KidTLanguageScope.tr(context, 'quick_actions'),
              ),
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
                    label: KidTLanguageScope.tr(context, 'track_my_kid'),
                    badgeBg: ParentTheme.mintCircleBg,
                    iconColor: ParentTheme.vibrantMint,
                    onTap: () => setState(() => _tabIndex = 1),
                  ),
                  _quickTile(
                    icon: Icons.child_care_rounded,
                    label: KidTLanguageScope.tr(context, 'my_children'),
                    badgeBg: ParentTheme.mintCircleBg,
                    iconColor: ParentTheme.deepPlum,
                    onTap: _openMyChildren,
                  ),
                  _quickTile(
                    icon: Icons.timeline_rounded,
                    label: KidTLanguageScope.tr(context, 'timeline'),
                    badgeBg: ParentTheme.softLavender,
                    iconColor: ParentTheme.deepPlum,
                    onTap: () {
                      setState(() => _tabIndex = 2);
                      if (_selectedLiveChild != null) {
                        _loadChildTimeline(_selectedLiveChild!);
                      }
                    },
                  ),
                  _quickTile(
                    icon: Icons.card_giftcard_rounded,
                    label: KidTLanguageScope.tr(context, 'referral'),
                    badgeBg: ParentTheme.softLavender,
                    iconColor: ParentTheme.deepPlum,
                    onTap: () => setState(() => _tabIndex = 3),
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
                    label: KidTLanguageScope.tr(context, 'alerts'),
                    badgeBg: ParentTheme.mintCircleBg,
                    iconColor: ParentTheme.vibrantMint,
                    badgeCount: _unreadNotifCount,
                    onTap: _openAlertsModal,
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

  Widget _buildLiveRecurringRideCard(
    Map<String, dynamic> liveTrack,
    Map<String, dynamic>? link,
  ) {
    final directionLabel = liveTrack['direction'] == 'TO_HOME'
        ? 'Return Ride'
        : 'Morning Ride';
    final driverName = link?['driverName']?.toString() ?? 'Auto Driver';
    final speedKmh = (liveTrack['speedKmh'] as num?)?.round();

    return ParentSurfaceCard(
      padding: const EdgeInsets.all(14),
      onTap: () => setState(() => _tabIndex = 1),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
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
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$directionLabel in Progress',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: ParentTheme.primaryGreen,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  speedKmh != null
                      ? '$driverName · $speedKmh km/h · Tap to track live'
                      : '$driverName · Tap to track live',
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
            color: ParentTheme.primaryGreen,
          ),
        ],
      ),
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
                : [
                    if ((_liveParentPhone ?? '').isNotEmpty) _liveParentPhone!,
                    if ((_liveParentEmail ?? '').isNotEmpty) _liveParentEmail!,
                  ].isNotEmpty
                    ? [
                        if ((_liveParentPhone ?? '').isNotEmpty)
                          _liveParentPhone!,
                        if ((_liveParentEmail ?? '').isNotEmpty)
                          _liveParentEmail!,
                      ].join(' · ')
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

              // 6-Language Selector Card (matches Driver App)
              ParentSurfaceCard(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(
                          Icons.translate_rounded,
                          size: 18,
                          color: ParentTheme.deepPlum,
                        ),
                        const SizedBox(width: 8),
                        Text(
                          KidTLanguageScope.tr(context, 'select_language'),
                          style: const TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w800,
                            color: ParentTheme.textPrimary,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: KidTLocalizations.languageOptions.map((opt) {
                        final code = opt['code']!;
                        final currentCode =
                            KidTLanguageScope.maybeOf(context)?.code ?? 'en';
                        return ChoiceChip(
                          label: Text(opt['native'] ?? code),
                          selected: currentCode == code,
                          onSelected: (_) => KidTLanguageScope.maybeOf(context)
                              ?.setLanguageByCode(code),
                        );
                      }).toList(),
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
                      title: KidTLanguageScope.tr(context, 'referral'),
                      subtitle:
                          '${_referralSummary.pointsBalance} Gold Coin pts · +500 per subscription',
                      onTap: () => setState(() => _tabIndex = 3),
                    ),
                    const Divider(height: 1, indent: 62),
                    _profileSettingsRow(
                      icon: Icons.child_care_rounded,
                      iconBg: ParentTheme.mintCircleBg,
                      iconColor: ParentTheme.vibrantMint,
                      title: KidTLanguageScope.tr(context, 'my_children'),
                      subtitle: '${children.length} registered profiles',
                      onTap: _openMyChildren,
                    ),
                    const Divider(height: 1, indent: 62),
                    _profileSettingsRow(
                      icon: Icons.timeline_rounded,
                      iconBg: ParentTheme.softLavender,
                      iconColor: ParentTheme.deepPlum,
                      title: KidTLanguageScope.tr(
                        context,
                        'last_7_days_timeline',
                      ),
                      subtitle: KidTLanguageScope.tr(
                        context,
                        'timeline_subtitle',
                      ),
                      onTap: () {
                        setState(() => _tabIndex = 2);
                        if (_selectedLiveChild != null) {
                          _loadChildTimeline(_selectedLiveChild!);
                        }
                      },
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

              // Soft Tinted Log Out Button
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
                label: Text(KidTLanguageScope.tr(context, 'sign_out')),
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
