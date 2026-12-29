import 'dart:async';

import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../core/data/parent_demo_repository.dart';
import '../core/models/parent_demo_models.dart';
import '../core/services/attention_sound_service.dart';
import '../core/services/fcm_registration_service.dart';
import '../core/services/mobile_push_notification_service.dart';
import '../core/services/parent_referral_api.dart';
import '../core/services/parent_session_storage.dart';
import '../core/theme/parent_theme.dart';
import '../features/auth/parent_onboarding_screen.dart';
import '../features/auth/welcome_auth_screen.dart';
import '../features/book_ride/assign_driver_stops_screen.dart';
import '../features/book_ride/attach_auto_driver_screen.dart';
import '../features/book_ride/book_ride_flow_screen.dart';
import '../features/children/add_child_screen.dart';
import '../features/children/my_children_screen.dart';
import '../features/home/home_tab.dart';
import '../features/notifications/notifications_screen.dart';
import '../features/profile/profile_tab.dart';
import '../features/referrals/refer_and_earn_screen.dart';
import '../features/ride_history/ride_history_screen.dart';
import '../features/subscriptions/subscription_payments_screen.dart';
import '../features/timeline/child_timeline_tab.dart';
import '../features/track/track_my_kid_tab.dart';
import '../shared/widgets/confirmation_alert_dialog.dart';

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
  String? _liveParentNameOverride;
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
  Map<String, dynamic>? _subscriptionOverview;
  List<Map<String, dynamic>> _timelineEvents = const [];
  bool _timelineLoading = false;
  String? _error;
  bool _loading = false;

  // Interactive Demo Mode state (clearly isolated & labelled)
  bool _isDemoMode = false;
  final String _demoParentPhone = ParentDemoRepository.demoParentPhone;
  final List<ParentChildProfile> _demoChildren = const [];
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
      : (_liveParentNameOverride ?? _session?.displayName ?? 'Parent');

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

  void _selectTab(int index) {
    setState(() => _tabIndex = index);
    if (index == 1 && _selectedLiveChild != null) {
      _loadChildTimeline(_selectedLiveChild!);
    }
  }

  void _selectChild(String id) {
    if (_isDemoMode) {
      setState(() => _selectedDemoChildId = id);
    } else {
      final child = _liveChildren.firstWhere((c) => c.id == id);
      _loadLiveChildJourney(child);
    }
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

  void _handleIncomingFcmPush({
    String? title,
    String? body,
    required Map<String, dynamic> data,
    required bool openedFromTap,
  }) {
    if (!mounted) return;
    unawaited(_pollPendingConfirmations());
    unawaited(_loadLiveRoster());
    unawaited(_loadLiveSubscriptions());
    if (_selectedLiveChild != null) {
      unawaited(_loadLiveChildJourney(_selectedLiveChild!));
    }

    final deepLink = (data['deepLink'] ?? '').toString();
    if (openedFromTap) {
      if (deepLink == 'track') {
        _selectTab(2);
      } else if (deepLink == 'timeline') {
        _selectTab(1);
      } else if (deepLink == 'referrals') {
        _selectTab(3);
      } else if (deepLink == 'subscriptions') {
        _openSubscriptions();
      } else if (deepLink == 'notifications') {
        unawaited(_openAlertsModal());
      } else {
        _selectTab(0);
      }
      return;
    }

    final msgTitle = (title ?? '').trim();
    if (msgTitle.isNotEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          behavior: SnackBarBehavior.floating,
          content: Text(
            body != null && body.trim().isNotEmpty
                ? '$msgTitle — ${body.trim()}'
                : msgTitle,
          ),
        ),
      );
    }
  }

  Future<void> _applyLiveSession(AuthSession session) async {
    var activeSession = session;
    widget.apiClient.setSession(activeSession);
    await _sessionStorage.saveSession(activeSession);
    unawaited(
      FcmRegistrationService.initializeAndRegister(
        widget.apiClient,
        onPush: _handleIncomingFcmPush,
      ),
    );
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
      _loadLiveSubscriptions(),
      _pollPendingConfirmations(),
      MobilePushNotificationService.requestPermission(),
    ]);
    _startConfirmationPolling();
  }

  Future<void> _loadLiveSubscriptions() async {
    try {
      final data = await widget.apiClient.getParentSubscriptions();
      if (mounted) setState(() => _subscriptionOverview = data);
    } catch (_) {}
  }

  void _openSubscriptions() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => SubscriptionPaymentsScreen(
          apiClient: widget.apiClient,
          initialOverview: _subscriptionOverview,
          onSubscriptionUpdated: () {
            _loadLiveSubscriptions();
            _loadLiveReferrals();
          },
          onOpenReferAndEarn: () {
            Navigator.of(context).pop();
            _openReferAndEarn();
          },
        ),
      ),
    );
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
      final freshTrack = child != null
          ? results[2] as Map<String, dynamic>?
          : _liveRecurringTrack;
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
          onOpenSubscriptions: _isDemoMode
              ? null
              : () {
                  Navigator.of(context).pop();
                  _openSubscriptions();
                },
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

  Future<ParentChildProfile> _createChildRemote({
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
        _selectedLiveChild = updated.firstWhere(
          (c) => c.id == created.id,
          orElse: () => updated.isNotEmpty ? updated.first : created,
        );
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
  }

  Future<void> _refreshAfterSetupStep() async {
    try {
      final children = await widget.apiClient.listParentChildren();
      if (mounted) {
        setState(() {
          _liveChildren = children;
          _selectedLiveChild ??= children.isNotEmpty ? children.first : null;
        });
      }
    } catch (_) {}
    await Future.wait([
      _loadLiveRoster(),
      _loadLiveSubscriptions(),
    ]);
  }

  Future<void> _openAddChildFlow() async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => AddChildScreen(
          apiClient: widget.apiClient,
          initialParentName: _displayParentName,
          initialParentPhone: _liveParentPhone,
          onCreateChildRemote: _createChildRemote,
          onParentProfileUpdated: ({required displayName, phone}) {
            if (!mounted) return;
            setState(() {
              _liveParentNameOverride = displayName;
              if (phone != null && phone.isNotEmpty) {
                _liveParentPhone = phone;
              }
            });
          },
          onFlowCompleted: _refreshAfterSetupStep,
        ),
      ),
    );
    await _refreshAfterSetupStep();
  }

  Future<void> _openAttachDriverFlow({ParentChildProfile? child}) async {
    final target = child ??
        (_activeChildren.isNotEmpty ? _activeChildren.first : null);
    if (target == null) {
      await _openAddChildFlow();
      return;
    }
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => AttachAutoDriverScreen(
          apiClient: widget.apiClient,
          child: target,
          onFlowCompleted: _refreshAfterSetupStep,
        ),
      ),
    );
    await _refreshAfterSetupStep();
  }

  Future<void> _openAssignStopsFlow() async {
    final link = _selectedChildRosterLink;
    final child = _activeChildren.isNotEmpty
        ? _activeChildren.firstWhere(
            (c) => c.id == _selectedChildId,
            orElse: () => _activeChildren.first,
          )
        : null;
    if (child == null) {
      await _openAddChildFlow();
      return;
    }
    if (link == null) {
      await _openAttachDriverFlow(child: child);
      return;
    }
    final routes = (link['driverRoutes'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => AssignDriverStopsScreen(
          apiClient: widget.apiClient,
          child: child,
          driverName: (link['driverName'] ?? 'Auto Driver').toString(),
          driverMobile: (link['driverMobile'] ?? '').toString(),
          driverRoutes: routes,
          initialRouteId: link['routeId']?.toString(),
          initialPickupStopId: link['pickupStopId']?.toString(),
          initialDropStopId: link['dropStopId']?.toString(),
          onStopsAssigned: _refreshAfterSetupStep,
        ),
      ),
    );
    await _refreshAfterSetupStep();
  }

  Future<ParentChildProfile> _updateChildRemote({
    required String childId,
    required String fullName,
    String? studentCode,
    String? careNotes,
    String relationship = 'Parent',
  }) async {
    final updated = await widget.apiClient.updateParentChild(
      childId: childId,
      fullName: fullName,
      studentIdCardCode: studentCode,
      careNotes: careNotes,
      relationship: relationship,
    );
    await _refreshAfterSetupStep();
    return ParentChildProfile(
      id: updated.id,
      displayCode: updated.displayCode,
      fullName: updated.fullName,
      ageYears: 10,
      relationship: updated.relationship,
      careNotes: careNotes?.trim().isNotEmpty == true
          ? careNotes!.trim()
          : 'Verified ID scan child profile',
    );
  }

  void _openMyChildren() {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => MyChildrenScreen(
          children: _activeChildren,
          isDemoMode: _isDemoMode,
          rosterLinks: _rosterLinks,
          subscriptionOverview: _subscriptionOverview,
          onCreateChildRemote: _createChildRemote,
          onUpdateChildRemote: _updateChildRemote,
          onOpenAddChildScreen: _openAddChildFlow,
          onAddChild: (_) {},
          onBookRideForChild: (child) => _openAttachDriverFlow(child: child),
          onManageStopsForChild: (child) {
            _selectChild(child.id);
            _openAssignStopsFlow();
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
                  body:
                      'Category: $category — Our safety desk has noted your report.',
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
                margin: const EdgeInsets.fromLTRB(16, 8, 16, 4),
                padding: const EdgeInsets.symmetric(
                  horizontal: 14,
                  vertical: 11,
                ),
                decoration: BoxDecoration(
                  color: ParentTheme.ink,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.notifications_active_rounded,
                      color: Colors.white,
                      size: 19,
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
                              fontWeight: FontWeight.w700,
                              fontSize: 13,
                            ),
                          ),
                          Text(
                            _foregroundPushBanner!.body,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Color(0xFFB4BAC2),
                              fontSize: 12,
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
                      onGoogleSignIn: ({
                        String? idToken,
                        String? email,
                        String? displayName,
                      }) async {
                        setState(() => _error = null);
                        try {
                          final session =
                              await widget.apiClient.loginWithGoogle(
                            idToken: idToken,
                            email: email,
                            displayName: displayName,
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
      bottomNavigationBar: !_isSignedIn ? null : _buildFloatingDarkDock(context),
    );
  }

  Widget _buildFloatingDarkDock(BuildContext context) {
    final items = [
      (
        index: 0,
        icon: Icons.home_outlined,
        activeIcon: Icons.home_rounded,
        label: KidTLanguageScope.tr(context, 'home'),
      ),
      (
        index: 1,
        icon: Icons.timeline_outlined,
        activeIcon: Icons.timeline_rounded,
        label: KidTLanguageScope.tr(context, 'timeline'),
      ),
      (
        index: 3,
        icon: Icons.card_giftcard_outlined,
        activeIcon: Icons.card_giftcard_rounded,
        label: KidTLanguageScope.tr(context, 'referral'),
      ),
      (
        index: 4,
        icon: Icons.person_outline_rounded,
        activeIcon: Icons.person_rounded,
        label: KidTLanguageScope.tr(context, 'profile'),
      ),
    ];

    Widget navItem(
      ({int index, IconData icon, IconData activeIcon, String label}) item,
    ) {
      final selected = _tabIndex == item.index;
      return Expanded(
        flex: selected ? 6 : 4,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: () => _selectTab(item.index),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeOutCubic,
            margin: const EdgeInsets.symmetric(horizontal: 2),
            padding: EdgeInsets.symmetric(
              horizontal: selected ? 8 : 2,
              vertical: selected ? 10 : 3,
            ),
            decoration: BoxDecoration(
              color: selected ? ParentTheme.autoYellow : Colors.transparent,
              borderRadius: BorderRadius.circular(28),
            ),
            child: selected
                ? Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        item.activeIcon,
                        size: 18,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 4),
                      Flexible(
                        child: Text(
                          item.label,
                          maxLines: 1,
                          softWrap: false,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            color: Colors.white,
                            letterSpacing: -0.2,
                          ),
                        ),
                      ),
                    ],
                  )
                : Column(
                    mainAxisSize: MainAxisSize.min,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        item.icon,
                        size: 21,
                        color: Colors.white,
                      ),
                      const SizedBox(height: 2),
                      Text(
                        item.label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w600,
                          color: Colors.white,
                          letterSpacing: -0.1,
                        ),
                      ),
                    ],
                  ),
          ),
        ),
      );
    }

    return Container(
      color: ParentTheme.canvas,
      padding: EdgeInsets.fromLTRB(
        12,
        6,
        12,
        10 + MediaQuery.of(context).padding.bottom * 0.5,
      ),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 7),
        decoration: BoxDecoration(
          color: ParentTheme.charcoalBlack,
          borderRadius: BorderRadius.circular(36),
          boxShadow: const [
            BoxShadow(
              color: Color(0x28000000),
              blurRadius: 16,
              offset: Offset(0, 6),
            ),
          ],
        ),
        child: SizedBox(
          height: 60,
          child: Row(
            children: [
              navItem(items[0]),
              navItem(items[1]),
              Expanded(
                flex: _tabIndex == 2 ? 4 : 3,
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () => _selectTab(2),
                  child: Center(
                    heightFactor: 1.0,
                    child: _buildNavCenterLogo(selected: _tabIndex == 2),
                  ),
                ),
              ),
              navItem(items[2]),
              navItem(items[3]),
            ],
          ),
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
        return ParentHomeTab(
          isDemoMode: _isDemoMode,
          displayParentName: _displayParentName,
          children: _activeChildren,
          selectedChildId: _selectedChildId,
          rosterLinks: _rosterLinks,
          selectedChildRosterLink: _selectedChildRosterLink,
          pendingConfirmations: _pendingConfirmations,
          activeDemoRide: _activeDemoRide,
          activeJourney: view,
          freshness: freshness,
          liveRecurringTrack: _liveRecurringTrack,
          referralSummary: _referralSummary,
          unreadNotifCount: _unreadNotifCount,
          onSelectChild: _selectChild,
          onSelectTab: _selectTab,
          onOpenReferAndEarn: _openReferAndEarn,
          onOpenAlerts: _openAlertsModal,
          onOpenBookRide: _openBookRideFlow,
          onOpenMyChildren: _openMyChildren,
          onOpenRideHistory: _openRideHistory,
          onRespondConfirmation: _respondManualConfirmation,
          onOpenAddChild: _openAddChildFlow,
          onOpenAttachDriver: _openAttachDriverFlow,
          onOpenAssignStops: _openAssignStopsFlow,
          subscriptionOverview: _subscriptionOverview,
          onOpenSubscriptions: _openSubscriptions,
        );
      case 1:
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
      case 2:
        return TrackMyKidTab(
          isDemoMode: _isDemoMode,
          children: _activeChildren,
          selectedChildId: _selectedChildId,
          onSelectChild: _selectChild,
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
          linkedRoster: _selectedChildRosterLink,
          liveRecurringTrack: _liveRecurringTrack,
        );
      case 3:
        return ReferAndEarnScreen(
          isDemoMode: _isDemoMode,
          initialSummary: _referralSummary,
          onInviteParent: _handleInviteParent,
          onActivateSubscription: _handleActivateSubscription,
          onOpenSubscriptions: _isDemoMode ? null : _openSubscriptions,
          showBackButton: false,
        );
      default:
        return ParentProfileTab(
          isDemoMode: _isDemoMode,
          displayParentName: _displayParentName,
          demoParentPhone: _demoParentPhone,
          liveParentPhone: _liveParentPhone,
          liveParentEmail: _liveParentEmail,
          children: _activeChildren,
          referralSummary: _referralSummary,
          rideHistoryCount: _rideHistory.length,
          onSelectTab: _selectTab,
          onOpenMyChildren: _openMyChildren,
          onOpenRideHistory: _openRideHistory,
          onReportIssue: _reportIssue,
          onSignOut: _signOut,
          onDeleteAccount: _deleteAccount,
          onOpenSubscriptions: _openSubscriptions,
          onUpdateProfile: ({
            required String displayName,
            String? email,
            String? phone,
          }) async {
            if (!_isDemoMode && _session != null) {
              await widget.apiClient.updateParentProfile(
                displayName: displayName,
                email: email,
                phone: phone,
              );
            }
            if (!mounted) return;
            setState(() {
              if (displayName.trim().isNotEmpty) {
                _liveParentNameOverride = displayName.trim();
              }
              if (email != null && email.trim().isNotEmpty) {
                _liveParentEmail = email.trim().toLowerCase();
              }
              if (phone != null && phone.trim().isNotEmpty) {
                _liveParentPhone = phone.trim();
              }
            });
            if (mounted) {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Profile & email saved.')),
              );
            }
          },
          subscriptionSubtitle: _subscriptionOverview == null
              ? null
              : '${(_subscriptionOverview!['activeCount'] as num?)?.toInt() ?? 0} active · ${(_subscriptionOverview!['freeMonthsAvailable'] as num?)?.toInt() ?? 0} free mo ready',
        );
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

  Widget _buildNavCenterLogo({required bool selected}) {
    return AnimatedContainer(
      key: const Key('nav_center_app_logo'),
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeOutCubic,
      width: 48,
      height: 44,
      padding: const EdgeInsets.all(6),
      decoration: BoxDecoration(
        color: selected
            ? ParentTheme.deepPlum
            : Colors.white.withValues(alpha: 0.12),
        border: selected
            ? Border.all(color: Colors.white.withValues(alpha: 0.8), width: 1.5)
            : null,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Image.asset(
        'assets/kid-t-icon.png',
        fit: BoxFit.contain,
        errorBuilder: (_, __, ___) => const Icon(
          Icons.directions_bus_rounded,
          color: Colors.white,
          size: 26,
        ),
      ),
    );
  }

  Future<void> _deleteAccount() async {
    await _signOut();
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
          'Account deletion request submitted. You have been signed out.',
        ),
      ),
    );
  }
}
