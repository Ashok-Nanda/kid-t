import 'dart:async';

import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'models/driver_models.dart';
import 'services/driver_demo_controller.dart';
import 'services/driver_session_storage.dart';
import 'services/route_location_service.dart';
import 'services/route_notification_service.dart';
import 'services/student_status_service.dart';
import 'theme/driver_theme.dart';
import 'widgets/driver_alerts_screen.dart';
import 'widgets/driver_auth_screen.dart';
import 'widgets/driver_curved_header.dart';
import 'widgets/driver_home_screen.dart';
import 'widgets/driver_onboarding_screen.dart';
import 'widgets/driver_profile_tab.dart';
import 'widgets/driver_setup_guide_card.dart';
import 'widgets/driver_trip_history_screen.dart';
import 'widgets/route_map_builder_sheet.dart';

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

class DriverApp extends StatefulWidget {
  const DriverApp({
    super.key,
    required this.apiClient,
    required this.offlineQueue,
  });

  final KidTApiClient apiClient;
  final OfflineEventQueueService offlineQueue;

  @override
  State<DriverApp> createState() => _DriverAppState();
}

class _DriverAppState extends State<DriverApp> {
  final KidTLanguageController _langController =
      KidTLanguageController(KidTLang.en);
  final DriverSessionStorage _storage = DriverSessionStorage();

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
        title: 'Kid T — Auto Driver App',
        debugShowCheckedModeBanner: false,
        theme: DriverTheme.buildThemeData(),
        home: DriverHomeScreen(
          apiClient: widget.apiClient,
          offlineQueue: widget.offlineQueue,
        ),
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
  final DriverDemoController _demo = DriverDemoController();
  final DriverSessionStorage _sessionStorage = DriverSessionStorage();

  AuthSession? _session;
  bool _restoringSession = true;
  bool _onboardingComplete = false;
  bool _profileDone = false;
  bool _kycDone = false;
  bool _demoMode = false;
  int _tabIndex = 0;
  final List<Map<String, String>> _driverReferrals = [];
  List<Map<String, dynamic>> _todayTrips = [];
  List<Map<String, dynamic>> _tripHistory = [];
  DateTime? _tripHistoryFilterDate;
  bool _loadingTripHistory = false;
  bool _onDuty = true;
  String? _driverNameOverride;
  String? _driverPhoneOverride;
  String? _driverEmailOverride;
  String? _driverLicenseNumberOverride;
  bool _driverKycVerified = false;
  String? _autoRegOverride;
  List<DriverRoute> _driverRoutes = const [];
  List<Map<String, dynamic>> _rosterLinks = const [];
  String? _activeRouteId;
  String? _activeRecurringRideId;
  DateTime? _tripStartedAt;
  RideDirection _activeDirection = RideDirection.pickup;
  final Set<String> _pendingConfirmationStudentIds = {};
  final Map<
      String,
      ({
        String routeId,
        String stopId,
        String studentId,
        String childCode,
        String childName
      })> _pendingConfirmationTargets = {};
  Timer? _confirmationPollTimer;
  final RouteNotificationService _routeNotificationService =
      RouteNotificationService();
  // Simulated driver starting GPS near Bengaluru center (used by RouteLocationService)
  GeoPoint _driverLocation =
      const GeoPoint(latitude: 12.9685, longitude: 77.5912);

  // Live API state
  List<DriverAssignedJourney> _journeys = const [];
  List<NotificationItem> _notifications = const [];

  String? _error;
  String? _statusNote;
  OverlayEntry? _topToastEntry;
  Timer? _topToastTimer;

  void _showTopToast(String message, {bool isError = false}) {
    _topToastTimer?.cancel();
    _topToastTimer = null;
    _topToastEntry?.remove();
    _topToastEntry = null;
    if (!mounted) return;
    final overlay = Overlay.maybeOf(context);
    if (overlay == null) return;

    late final OverlayEntry entry;
    entry = OverlayEntry(
      builder: (ctx) => Positioned(
        top: MediaQuery.of(ctx).padding.top + 10,
        left: 16,
        right: 16,
        child: Material(
          color: Colors.transparent,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 11),
            decoration: BoxDecoration(
              color:
                  isError ? const Color(0xFF991B1B) : const Color(0xFF0F172A),
              borderRadius: BorderRadius.circular(14),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x33000000),
                  blurRadius: 12,
                  offset: Offset(0, 4),
                ),
              ],
            ),
            child: Row(
              children: [
                Icon(
                  isError
                      ? Icons.error_outline_rounded
                      : Icons.check_circle_rounded,
                  color: isError
                      ? const Color(0xFFFCA5A5)
                      : DriverTheme.vibrantMint,
                  size: 18,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    message,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 12.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    _topToastEntry = entry;
    overlay.insert(entry);

    _topToastTimer = Timer(const Duration(seconds: 3), () {
      if (_topToastEntry == entry) {
        entry.remove();
        _topToastEntry = null;
      }
    });
  }

  @override
  void dispose() {
    _confirmationPollTimer?.cancel();
    _confirmationPollTimer = null;
    _topToastTimer?.cancel();
    _topToastTimer = null;
    _topToastEntry?.remove();
    _topToastEntry = null;
    super.dispose();
  }

  @override
  void initState() {
    super.initState();
    widget.apiClient.onSessionRefreshed = (refreshed) {
      _sessionStorage.saveSession(refreshed);
      if (mounted) setState(() => _session = refreshed);
    };
    widget.apiClient.onSessionRevoked = () {
      _sessionStorage.clearSession();
      if (mounted) {
        setState(() {
          _session = null;
          _error = 'Session ended from another device. Please sign in again.';
        });
      }
    };
    _restorePersistedSession();
  }

  Future<void> _restorePersistedSession() async {
    try {
      final results = await Future.wait([
        _sessionStorage.loadSession(),
        _sessionStorage.isOnboardingComplete(),
        _sessionStorage.loadSetupFlags(),
      ]);
      var saved = results[0] as AuthSession?;
      final onboardingDone = results[1] as bool;
      final setupFlags = results[2] as ({bool profileDone, bool kycDone});

      if (saved == null) {
        saved = await widget.apiClient.restoreSession(role: 'DRIVER');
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
          _profileDone = setupFlags.profileDone;
          _kycDone = setupFlags.kycDone;
          _restoringSession = false;
        });
        await _refreshLiveData();
      } else {
        setState(() {
          _onboardingComplete = onboardingDone;
          _profileDone = setupFlags.profileDone;
          _kycDone = setupFlags.kycDone;
          _restoringSession = false;
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() => _restoringSession = false);
      }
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
      // Only force logout if server explicitly rejected/revoked the refresh token.
      if (e.statusCode == 401) {
        await _sessionStorage.clearSession();
        widget.apiClient.setSession(null);
        if (mounted) {
          setState(() {
            _session = null;
            _error = 'Session ended from another device. Please sign in again.';
          });
        }
      }
      return false;
    } catch (_) {
      // Network hiccup — keep the user logged in!
      return false;
    }
  }

  void _enterDemoMode() {
    _demo.reset();
    setState(() {
      _demoMode = true;
      _driverRoutes = buildDefaultDriverRoutes();
      _session = _demo.createDemoSession();
      _tabIndex = 0;
      _onDuty = true;
      _error = null;
      _statusNote =
          'Simulated Demo Mode active. Accept a ride request to test the full OTP-verified Auto Driver flow.';
    });
  }

  Future<void> _refreshLiveData() async {
    if (_demoMode) return;
    try {
      final results = await Future.wait([
        widget.apiClient.listDriverJourneys(),
        widget.apiClient.listDriverRideRequests(),
        widget.apiClient.listNotifications(limit: 20),
      ]);
      List<DriverRoute>? remoteRoutes;
      List<Map<String, dynamic>> rosterLinks = _rosterLinks;
      Map<String, dynamic>? remoteProfile;
      List<Map<String, dynamic>>? remoteTodayTrips;
      List<Map<String, dynamic>>? remoteTripHistory;
      try {
        rosterLinks = await widget.apiClient.listDriverRosterRequests();
      } catch (_) {
        // Keep current roster links if transient error
      }
      try {
        remoteProfile = await widget.apiClient.fetchDriverProfile();
      } catch (_) {
        // Keep current profile flags if offline/unavailable
      }
      try {
        final rawToday = await widget.apiClient.fetchDriverTodayTrips();
        remoteTodayTrips = rawToday.map(_tripRowFromApiJson).toList();
      } catch (_) {
        // Keep current trips list if endpoint unavailable
      }
      try {
        final filterDate = _tripHistoryFilterDate;
        final rawHistory = await widget.apiClient.fetchDriverTripHistory(
          date: filterDate != null ? _formatYmd(filterDate) : null,
        );
        remoteTripHistory = rawHistory.map(_tripRowFromApiJson).toList();
      } catch (_) {
        // Keep current trip history if endpoint unavailable
      }
      try {
        final rawRoutes = await widget.apiClient.fetchDriverRoutes();
        if (rawRoutes.isNotEmpty) {
          remoteRoutes = rawRoutes
              .map((r) => _driverRouteFromApiJson(r, rosterLinks))
              .toList();
        }
      } catch (_) {
        // Keep current routes if endpoint is unavailable during preview.
      }
      if (remoteProfile != null) {
        if (remoteProfile['profileCompleted'] == true) {
          await _sessionStorage.setProfileDone(true);
        }
        if (remoteProfile['kycCompleted'] == true) {
          await _sessionStorage.setKycDone(true);
        }
      }
      setState(() {
        _journeys = results[0] as List<DriverAssignedJourney>;
        _notifications = results[2] as List<NotificationItem>;
        _rosterLinks = rosterLinks;
        if (remoteTodayTrips != null) {
          _todayTrips = remoteTodayTrips;
        }
        if (remoteTripHistory != null) {
          _tripHistory = remoteTripHistory;
        }
        if (remoteRoutes != null) {
          _driverRoutes = remoteRoutes;
        }
        if (remoteProfile != null) {
          final apiName =
              (remoteProfile['displayName'] ?? '').toString().trim();
          final apiPhone = (remoteProfile['phone'] ?? '').toString().trim();
          final apiEmail = (remoteProfile['email'] ?? '').toString().trim();
          final apiDl =
              (remoteProfile['licenseNumber'] ?? '').toString().trim();
          final apiVeh =
              (remoteProfile['vehicleRegistration'] ?? '').toString().trim();
          if (apiName.isNotEmpty) _driverNameOverride = apiName;
          if (apiPhone.isNotEmpty) _driverPhoneOverride = apiPhone;
          if (apiEmail.isNotEmpty) _driverEmailOverride = apiEmail;
          if (apiDl.isNotEmpty) _driverLicenseNumberOverride = apiDl;
          if (apiVeh.isNotEmpty) _autoRegOverride = apiVeh;
          if (remoteProfile['profileCompleted'] == true) _profileDone = true;
          if (remoteProfile['kycCompleted'] == true) {
            _kycDone = true;
            _driverKycVerified = true;
          }
        }
      });
    } on KidTApiException catch (e) {
      if (e.statusCode == 401) {
        final refreshed = await _trySilentTokenRefresh();
        if (refreshed) {
          await _refreshLiveData();
          return;
        }
      }
      setState(() => _error = e.toString());
    } catch (e) {
      // Keep the driver signed in on transient network errors.
      setState(() => _error = e.toString());
    }
  }

  Map<String, dynamic> _tripRowFromApiJson(Map<String, dynamic> raw) {
    String fmtIso(dynamic iso) {
      final dt = DateTime.tryParse((iso ?? '').toString())?.toLocal();
      if (dt == null) return '--';
      final h = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
      final m = dt.minute.toString().padLeft(2, '0');
      final ap = dt.hour >= 12 ? 'PM' : 'AM';
      return '$h:$m $ap';
    }

    final secs = (raw['durationSeconds'] as num?)?.toInt() ?? 0;
    final mins = secs ~/ 60;
    final rem = secs % 60;
    final durationLabel = '${mins}m ${rem.toString().padLeft(2, '0')}s';
    final totalKids = (raw['totalKids'] as num?)?.toInt() ?? 0;
    final handledKids = (raw['handledKids'] as num?)?.toInt() ?? 0;
    final totalStops = (raw['totalStops'] as num?)?.toInt() ?? 0;
    final completedStops = (raw['completedStops'] as num?)?.toInt() ?? 0;
    final students = (raw['studentSummaries'] as List<dynamic>? ?? const [])
        .whereType<Map>()
        .map((e) => Map<String, dynamic>.from(e))
        .toList();

    final dtStart = DateTime.tryParse((raw['startedAt'] ?? '').toString())?.toLocal();
    return {
      'id': (raw['id'] ?? '').toString(),
      'tripNumber': raw['tripNumber'],
      'tripDate': (raw['tripDate'] ??
              (dtStart != null ? _formatYmd(dtStart) : _formatYmd(DateTime.now())))
          .toString(),
      'startedAtIso': (raw['startedAt'] ?? '').toString(),
      'routeName': (raw['routeName'] ?? 'Route').toString(),
      'direction': (raw['direction'] ?? 'Pickup').toString(),
      'startTime': fmtIso(raw['startedAt']),
      'endTime': fmtIso(raw['completedAt']),
      'duration': durationLabel,
      'kids': '$handledKids/$totalKids',
      'handledKids': handledKids,
      'totalKids': totalKids,
      'stops': '$completedStops/$totalStops',
      'idScanCount': (raw['idScanCount'] as num?)?.toInt() ?? 0,
      'manualConfirmCount': (raw['manualConfirmCount'] as num?)?.toInt() ?? 0,
      'studentSummaries': students,
    };
  }

  String _formatYmd(DateTime d) {
    final y = d.year.toString().padLeft(4, '0');
    final m = d.month.toString().padLeft(2, '0');
    final day = d.day.toString().padLeft(2, '0');
    return '$y-$m-$day';
  }

  Future<void> _selectTripHistoryDate(DateTime? date) async {
    setState(() {
      _tripHistoryFilterDate = date;
      if (!_demoMode && _session != null) {
        _loadingTripHistory = true;
      }
    });
    if (_demoMode || _session == null) return;
    try {
      final raw = await widget.apiClient.fetchDriverTripHistory(
        date: date != null ? _formatYmd(date) : null,
      );
      if (!mounted) return;
      setState(() {
        _tripHistory = raw.map(_tripRowFromApiJson).toList();
      });
    } catch (_) {
      // Keep cached trips if offline
    } finally {
      if (mounted) setState(() => _loadingTripHistory = false);
    }
  }

  DriverRoute _driverRouteFromApiJson(
    Map<String, dynamic> json, [
    List<Map<String, dynamic>> rosterLinks = const [],
  ]) {
    final routeId = (json['id'] ?? '').toString();
    final acceptedLinks =
        rosterLinks.where((l) => l['status'] == 'ACCEPTED').toList();
    final rawStops = (json['stops'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();
    final stops = rawStops.asMap().entries.map((entry) {
      final s = entry.value;
      final stopId = (s['id'] ?? 'stop-${entry.key + 1}').toString();
      final isLast = entry.key == rawStops.length - 1;
      final stopStudents = acceptedLinks.where((l) {
        final assignedRouteId = l['routeId']?.toString();
        final assignedStop = l['pickupStopId']?.toString();
        if (assignedRouteId == routeId && assignedStop != null) {
          return assignedStop == stopId;
        }
        // If child was accepted and not yet assigned a specific stop, attach to Stop 1
        return entry.key == 0 && assignedRouteId == null;
      }).map((l) {
        final firstStopName = rawStops.isNotEmpty
            ? (rawStops.first['name'] ?? 'Start Stop').toString()
            : 'Start Stop';
        final lastStopName = rawStops.isNotEmpty
            ? (rawStops.last['name'] ?? 'Destination').toString()
            : 'Destination';
        return RouteStudent(
          id: (l['childId'] ?? '').toString(),
          childName: (l['childName'] ?? 'Child').toString(),
          childCode: (l['childCode'] ?? 'KID').toString(),
          parentName: (l['parentName'] ?? 'Parent').toString(),
          stopId: stopId,
          pickupStopName: (l['pickupStopName'] ?? firstStopName).toString(),
          dropStopName: (l['dropStopName'] ?? lastStopName).toString(),
        );
      }).toList();
      return DriverRouteStop(
        id: stopId,
        stopOrder: ((s['sequence'] ?? entry.key + 1) as num).toInt(),
        name: (s['name'] ?? 'Stop ${entry.key + 1}').toString(),
        scheduledTime: '${(s['sequence'] ?? entry.key + 1)}',
        etaMinutes: 2 * (entry.key + 1),
        latitude: ((s['latitude'] ?? 12.9716) as num).toDouble(),
        longitude: ((s['longitude'] ?? 77.5946) as num).toDouble(),
        isDropStop: isLast,
        students: stopStudents,
      );
    }).toList();
    return DriverRoute(
      id: routeId,
      name: (json['name'] ?? 'Saved Route').toString(),
      timeWindow: 'Daily Route',
      stops: stops,
    );
  }

  Future<void> _flushQueue() async {
    setState(() => _error = null);
    if (widget.offlineQueue.pendingCount == 0) {
      setState(() => _statusNote = 'All events are already synced.');
      return;
    }
    if (_demoMode) {
      final count = widget.offlineQueue.pendingCount;
      await widget.offlineQueue.flush((_) async {});
      setState(
        () => _statusNote =
            'Simulated sync complete: $count queued event(s) flushed.',
      );
      return;
    }
    try {
      final flushed = await widget.offlineQueue.flush(
        widget.apiClient.recordPickupDrop,
      );
      setState(
        () => _statusNote =
            'Confirmed & synced $flushed event(s). Parent notified.',
      );
    } catch (e) {
      setState(
        () => _error =
            'Offline — ${widget.offlineQueue.pendingCount} event(s) queued safely for retry.',
      );
    }
  }

  Future<void> _reportIncident(String? journeyId) async {
    final submitted = await showDialog<bool>(
      context: context,
      builder: (_) => IncidentReportDialog(
        onSubmit: ({required category, required summary}) async {
          if (_demoMode) {
            _demo.reportDemoIncident(category: category, summary: summary);
          } else {
            await widget.apiClient.reportIncident(
              journeyId: journeyId,
              category: category,
              summary: summary,
            );
          }
        },
      ),
    );
    if (submitted == true) {
      setState(() {
        _statusNote = _demoMode
            ? 'Incident logged in Simulated Demo Mode Alerts.'
            : 'Incident reported to Kid T safety support.';
      });
      if (!_demoMode) {
        await _refreshLiveData();
      }
    }
  }

  Future<void> _signOut() async {
    if (!_demoMode) {
      await widget.apiClient.logout();
    }
    await _sessionStorage.clearSession();
    setState(() {
      _session = null;
      _demoMode = false;
      _journeys = const [];
      _notifications = const [];
      _driverRoutes = const [];
      _todayTrips = [];
      _tripHistory = [];
      _tripHistoryFilterDate = null;
      _statusNote = null;
      _error = null;
      _tabIndex = 0;
    });
  }

  String _screenTitleForTab() {
    switch (_tabIndex) {
      case 1:
        return 'Trip History';
      case 2:
        return 'Refer & Earn';
      case 3:
        return 'Driver & Auto Details';
      default:
        return 'Kid T — Driver';
    }
  }

  int get _notificationBadgeCount {
    final alerts = _demoMode ? _demo.notifications : _notifications;
    return alerts.length + widget.offlineQueue.pendingCount;
  }

  @override
  Widget build(BuildContext context) {
    if (_restoringSession) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    if (_session == null && !_onboardingComplete) {
      return DriverOnboardingScreen(
        onFinished: () async {
          await _sessionStorage.setOnboardingComplete();
          if (mounted) setState(() => _onboardingComplete = true);
        },
      );
    }

    final isHomeSignedIn = _session != null && _tabIndex == 0;
    return Scaffold(
      body: SafeArea(
        top: !isHomeSignedIn,
        child: isHomeSignedIn
            ? _buildHomeTab()
            : Column(
                children: [
                  if (_session != null)
                    DriverCurvedHeader(
                      isSignedIn: _session != null,
                      screenTitle: _screenTitleForTab(),
                      notificationCount: _notificationBadgeCount,
                      onBackToHome: () => setState(() => _tabIndex = 0),
                      onOpenAlerts: _openAlertsModal,
                    ),
                  if (_session != null && _demoMode) _buildDemoModeBanner(),
                  Expanded(
                    child: _session == null
                        ? _buildSignInView()
                        : _buildActiveTabContent(),
                  ),
                ],
              ),
      ),
      bottomNavigationBar: _session == null
          ? null
          : NavigationBar(
              selectedIndex: _tabIndex,
              onDestinationSelected: (i) {
                setState(() => _tabIndex = i);
                if (i == 1 && !_demoMode && _session != null) {
                  _selectTripHistoryDate(_tripHistoryFilterDate);
                }
              },
              destinations: [
                NavigationDestination(
                  icon: const Icon(Icons.home_outlined),
                  selectedIcon: const Icon(Icons.home_rounded),
                  label: KidTLanguageScope.tr(context, 'home'),
                ),
                NavigationDestination(
                  icon: const Icon(Icons.electric_rickshaw_outlined),
                  selectedIcon: const Icon(Icons.electric_rickshaw_rounded),
                  label: KidTLanguageScope.tr(context, 'ride'),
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
    );
  }

  Widget _buildDemoModeBanner() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
      color: const Color(0xFFFEF3C7),
      child: Row(
        children: [
          const Icon(
            Icons.science_outlined,
            size: 18,
            color: Color(0xFF92400E),
          ),
          const SizedBox(width: 8),
          const Expanded(
            child: Text(
              'Simulated Demo Mode — Sample rides & simulated GPS (not live)',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w700,
                color: Color(0xFF92400E),
              ),
            ),
          ),
          TextButton(
            onPressed: _enterDemoMode,
            style: TextButton.styleFrom(
              foregroundColor: const Color(0xFF92400E),
              visualDensity: VisualDensity.compact,
              padding: const EdgeInsets.symmetric(horizontal: 8),
            ),
            child: const Text('Reset'),
          ),
        ],
      ),
    );
  }

  Future<bool> _handleSendOtp(String mobileNumber) async {
    setState(() {
      _error = null;
      _statusNote = null;
    });
    try {
      final res = await widget.apiClient.sendOtp(
        phone: mobileNumber,
        role: 'DRIVER',
      );
      return res['isNewUser'] == true;
    } catch (e) {
      setState(() => _error = 'Could not send OTP: $e');
      return false;
    }
  }

  Future<void> _handleMobileOtpAuth({
    required String mobileNumber,
    required String otpCode,
  }) async {
    setState(() {
      _error = null;
      _statusNote = null;
    });
    try {
      final session = await widget.apiClient.verifyOtp(
        phone: mobileNumber,
        otp: otpCode,
        role: 'DRIVER',
      );
      widget.apiClient.setSession(session);
      await _sessionStorage.saveSession(session);
      setState(() {
        _demoMode = false;
        _session = session;
        _tabIndex = 0;
        _statusNote = 'Signed in with $mobileNumber.';
      });
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Future<void> _handleGoogleAuth({
    required String email,
  }) async {
    setState(() {
      _error = null;
      _statusNote = null;
    });
    try {
      final session = await widget.apiClient.loginWithGoogle(
        email: email,
        role: 'DRIVER',
      );
      widget.apiClient.setSession(session);
      await _sessionStorage.saveSession(session);
      setState(() {
        _demoMode = false;
        _session = session;
        _tabIndex = 0;
        _statusNote = 'Signed in with Google ($email).';
      });
      await _refreshLiveData();
    } catch (e) {
      setState(() => _error = e.toString());
    }
  }

  Widget _buildSignInView() {
    return DriverAuthScreen(
      onSendOtp: _handleSendOtp,
      onMobileOtpAuthenticated: _handleMobileOtpAuth,
      onGoogleAuthenticated: _handleGoogleAuth,
      onReplayIntro: () => setState(() => _onboardingComplete = false),
      errorMessage: _error,
    );
  }

  Widget _buildActiveTabContent() {
    switch (_tabIndex) {
      case 0:
        return _buildHomeTab();
      case 1:
        return _buildRideHubTab();
      case 2:
        return _buildReferralTab();
      case 3:
        return _buildProfileTab();
      default:
        return _buildHomeTab();
    }
  }

  Future<void> _openAlertsModal() async {
    await Navigator.of(context).push<void>(
      MaterialPageRoute<void>(
        builder: (_) => DriverAlertsScreen(
          notifications: _demoMode ? _demo.notifications : _notifications,
          offlineQueue: widget.offlineQueue,
          isDemoMode: _demoMode,
          initialStatusNote: _statusNote,
          initialError: _error,
          onRefreshNotifications: () async {
            if (!_demoMode) {
              await _refreshLiveData();
            }
            return _demoMode ? _demo.notifications : _notifications;
          },
          onSyncQueue: () async {
            await _flushQueue();
            return _statusNote;
          },
          onReportIncident: () async {
            await _reportIncident(null);
            return _demoMode ? _demo.notifications : _notifications;
          },
        ),
      ),
    );
  }

  Widget _buildRideHubTab() {
    return DriverTripHistoryScreen(
      trips: _tripHistory.isNotEmpty ? _tripHistory : _todayTrips,
      selectedDate: _tripHistoryFilterDate,
      loading: _loadingTripHistory,
      onSelectDate: _selectTripHistoryDate,
      onRefresh: () => _selectTripHistoryDate(_tripHistoryFilterDate),
    );
  }

  void _handleStartRoute(DriverRoute route, RideDirection direction) {
    // 1. Location service: order stops forward (pickup) or reversed (drop),
    //    then calculate real Haversine ETA from driver's current GPS location.
    final orderedStops = RouteLocationService.orderStopsForDirection(
      stops: route.stops,
      direction: direction,
    );
    final stopsWithEta = RouteLocationService.recalculateStopsEtaFromDriver(
      stops: orderedStops,
      driverLat: _driverLocation.latitude,
      driverLng: _driverLocation.longitude,
    );
    final startedRoute = route.copyWith(stops: stopsWithEta);

    // 2. Notification service: alert every parent that route started + ETA to their stop.
    final sent = _routeNotificationService.notifyRouteStarted(
      route: startedRoute,
      direction: direction,
    );

    final firstEta =
        stopsWithEta.isNotEmpty ? stopsWithEta.first.etaMinutes : 0;

    setState(() {
      _activeDirection = direction;
      _activeRouteId = startedRoute.id;
      _tripStartedAt = DateTime.now();
      _driverRoutes = _driverRoutes
          .map((r) => r.id == startedRoute.id ? startedRoute : r)
          .toList();
      _statusNote =
          '${direction == RideDirection.drop ? 'Drop' : 'Pickup'} route "${startedRoute.name}" started — ETA to Stop 1: $firstEta min (${sent.length} parent alert(s) sent).';
    });

    _showTopToast(
      '${direction == RideDirection.drop ? 'Drop' : 'Pickup'} route started · ID scanner active',
    );

    if (!_demoMode && _session != null) {
      widget.apiClient
          .startRecurringRide(
        routeId: startedRoute.id,
        direction:
            direction == RideDirection.drop ? 'TO_HOME' : 'TO_DESTINATION',
      )
          .then((res) {
        if (mounted) {
          final rideId = res['id']?.toString();
          _activeRecurringRideId = rideId;
          if (rideId != null) {
            widget.apiClient
                .updateRecurringRideLocation(
                  rideId: rideId,
                  latitude: _driverLocation.latitude,
                  longitude: _driverLocation.longitude,
                  speedKmh: 28,
                  etaSecondsToNextStop: (firstEta * 60).clamp(30, 3600),
                )
                .catchError((_) => <String, dynamic>{});
          }
        }
      }).catchError((_) {});
    }
  }

  void _pushActiveRecurringLocation(GeoPoint pt, {int? etaSeconds}) {
    final rideId = _activeRecurringRideId;
    if (_demoMode || rideId == null) return;
    int? computedEta = etaSeconds;
    if (computedEta == null && _activeRouteId != null) {
      for (final r in _driverRoutes) {
        if (r.id == _activeRouteId && r.stops.isNotEmpty) {
          final upcoming = r.stops.firstWhere(
            (s) => !s.geofenceReached,
            orElse: () => r.stops.first,
          );
          final distMeters = RouteLocationService.calculateDistanceMeters(
            lat1: pt.latitude,
            lng1: pt.longitude,
            lat2: upcoming.latitude,
            lng2: upcoming.longitude,
          );
          final mins = RouteLocationService.estimateEtaMinutes(
            distanceMeters: distMeters,
          );
          computedEta = (mins * 60).clamp(15, 3600);
          break;
        }
      }
    }
    widget.apiClient
        .updateRecurringRideLocation(
          rideId: rideId,
          latitude: pt.latitude,
          longitude: pt.longitude,
          speedKmh: 28,
          etaSecondsToNextStop: computedEta,
        )
        .catchError((_) => <String, dynamic>{});
  }

  void _handleEndRoute() {
    final activeId = _activeRouteId;
    DriverRoute? finishedRoute;
    if (activeId != null) {
      for (final r in _driverRoutes) {
        if (r.id == activeId) finishedRoute = r;
      }
    }
    final startedAt = _tripStartedAt ?? DateTime.now();
    final endedAt = DateTime.now();
    final elapsed = endedAt.difference(startedAt);
    final mins = elapsed.inMinutes;
    final secs = elapsed.inSeconds % 60;
    final durationLabel = '${mins}m ${secs.toString().padLeft(2, '0')}s';
    String fmtTime(DateTime dt) {
      final h = dt.hour % 12 == 0 ? 12 : dt.hour % 12;
      final m = dt.minute.toString().padLeft(2, '0');
      final ap = dt.hour >= 12 ? 'PM' : 'AM';
      return '$h:$m $ap';
    }

    final totalKids = finishedRoute?.totalStudents ?? 0;
    final totalStops = finishedRoute?.stops.length ?? 0;
    final isDropDirection = _activeDirection == RideDirection.drop;
    final studentSummaries = <Map<String, dynamic>>[];
    if (finishedRoute != null) {
      final firstStop = finishedRoute.stops.isNotEmpty
          ? finishedRoute.stops.first.name
          : 'Start Stop';
      final lastStop = finishedRoute.stops.isNotEmpty
          ? finishedRoute.stops.last.name
          : 'Drop Gate';
      for (final stop in finishedRoute.stops) {
        for (final st in stop.students) {
          final done = isDropDirection ? st.droppedOff : st.pickedUp;
          final pickLoc =
              st.pickupStopName ?? (isDropDirection ? firstStop : stop.name);
          final dropLoc =
              st.dropStopName ?? (isDropDirection ? stop.name : lastStop);
          final pickTm = st.pickupTimeLabel ??
              (!isDropDirection && done ? st.statusTimeLabel : null);
          final dropTm = st.dropTimeLabel ??
              (isDropDirection && done ? st.statusTimeLabel : null);
          studentSummaries.add({
            'childId': st.id,
            'childName': st.childName,
            'childCode': st.childCode,
            'stopName': stop.name,
            'pickupLocation': pickLoc,
            'dropLocation': dropLoc,
            'pickupTime': pickTm,
            'dropTime': dropTm,
            'pickupRecordedLat': st.pickupRecordedLat,
            'pickupRecordedLng': st.pickupRecordedLng,
            'dropRecordedLat': st.dropRecordedLat,
            'dropRecordedLng': st.dropRecordedLng,
            'eventType': isDropDirection ? 'DROP' : 'PICKUP',
            'onboardType': done ? (st.onboardType ?? 'ID_SCAN') : 'PENDING',
            'status': done ? 'COMPLETED' : 'PENDING',
            'timeLabel': st.statusTimeLabel ?? pickTm ?? dropTm,
          });
        }
      }
    }
    final handledKids =
        studentSummaries.where((s) => s['status'] == 'COMPLETED').length;
    final idScanCount = studentSummaries
        .where(
            (s) => s['status'] == 'COMPLETED' && s['onboardType'] == 'ID_SCAN')
        .length;
    final manualConfirmCount = studentSummaries
        .where(
          (s) => s['status'] == 'COMPLETED' && s['onboardType'] == 'LIST_CHECK',
        )
        .length;
    final completedStops = finishedRoute == null
        ? 0
        : finishedRoute.stops
            .where((s) => s.students.isEmpty
                ? s.geofenceReached
                : s.students.every(
                    (st) => isDropDirection ? st.droppedOff : st.pickedUp,
                  ))
            .length;
    final directionLabel = isDropDirection ? 'Drop' : 'Pickup';

    setState(() {
      if (finishedRoute != null) {
        final newTripRow = <String, dynamic>{
          'tripNumber': _tripHistory.length + 1,
          'tripDate': _formatYmd(startedAt),
          'startedAtIso': startedAt.toIso8601String(),
          'routeName': finishedRoute.name,
          'direction': directionLabel,
          'startTime': fmtTime(startedAt),
          'endTime': fmtTime(endedAt),
          'duration': durationLabel,
          'kids': '$handledKids/$totalKids',
          'handledKids': handledKids,
          'totalKids': totalKids,
          'stops': '$completedStops/$totalStops',
          'idScanCount': idScanCount,
          'manualConfirmCount': manualConfirmCount,
          'studentSummaries': studentSummaries,
        };
        _todayTrips.insert(0, newTripRow);
        _tripHistory.insert(0, newTripRow);
      }
      _activeRouteId = null;
      _tripStartedAt = null;
      _pendingConfirmationStudentIds.clear();
      _pendingConfirmationTargets.clear();
      _confirmationPollTimer?.cancel();
      _confirmationPollTimer = null;
      _statusNote = 'Route completed safely.';
    });

    final rideIdToComplete = _activeRecurringRideId;
    _activeRecurringRideId = null;
    if (!_demoMode && rideIdToComplete != null) {
      widget.apiClient
          .completeRecurringRide(
            rideIdToComplete,
            totalKids: totalKids,
            handledKids: handledKids,
            totalStops: totalStops,
            completedStops: completedStops,
            studentSummaries: studentSummaries,
          )
          .then((_) => _refreshLiveData())
          .catchError((_) {});
    }

    if (finishedRoute != null && mounted) {
      showDialog<void>(
        context: context,
        builder: (ctx) => AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(22),
          ),
          title: Row(
            children: [
              Icon(
                Icons.check_circle_rounded,
                color: DriverTheme.inkDark,
                size: 26,
              ),
              const SizedBox(width: 8),
              Text(
                KidTLanguageScope.tr(context, 'trip_completed'),
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                '${finishedRoute!.name} ($directionLabel)',
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w700,
                  color: DriverTheme.inkBody,
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: _tripSummaryMetric(
                      KidTLanguageScope.tr(context, 'trip_time'),
                      durationLabel,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _tripSummaryMetric(
                      KidTLanguageScope.tr(context, 'kids_label'),
                      '$handledKids / $totalKids',
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _tripSummaryMetric(
                      KidTLanguageScope.tr(context, 'stops'),
                      '$completedStops / $totalStops',
                    ),
                  ),
                ],
              ),
              if (studentSummaries.isNotEmpty) ...[
                const SizedBox(height: 12),
                Text(
                  'Student Summary',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
                const SizedBox(height: 6),
                ConstrainedBox(
                  constraints: const BoxConstraints(maxHeight: 160),
                  child: SingleChildScrollView(
                    child: Column(
                      children: studentSummaries.map((st) {
                        final done = st['status'] == 'COMPLETED';
                        final onboard = st['onboardType'] == 'ID_SCAN'
                            ? 'ID Scan'
                            : (st['onboardType'] == 'LIST_CHECK'
                                ? 'Confirm'
                                : 'Pending');
                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 3),
                          child: Row(
                            children: [
                              Icon(
                                done
                                    ? Icons.check_circle_rounded
                                    : Icons.schedule,
                                size: 14,
                                color: done
                                    ? DriverTheme.active.success
                                    : DriverTheme.inkMuted,
                              ),
                              const SizedBox(width: 6),
                              Expanded(
                                child: Text(
                                  '${st['childName']} · ${st['stopName']}',
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              Text(
                                onboard,
                                style: TextStyle(
                                  fontSize: 10.5,
                                  color: DriverTheme.inkMuted,
                                ),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
                  ),
                ),
              ],
            ],
          ),
          actions: [
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: DriverTheme.vibrantMint,
                foregroundColor: DriverTheme.onPrimary,
                shape: DriverTheme.pillShape,
              ),
              onPressed: () => Navigator.of(ctx).pop(),
              child: Text(
                KidTLanguageScope.tr(context, 'done'),
                style: const TextStyle(fontWeight: FontWeight.w900),
              ),
            ),
          ],
        ),
      );
    }
  }

  Widget _tripSummaryMetric(String label, String value) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
      decoration: BoxDecoration(
        color: DriverTheme.cardElevated,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: DriverTheme.cardBorder),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: DriverTheme.inkDark,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w600,
              color: DriverTheme.inkMuted,
            ),
          ),
        ],
      ),
    );
  }

  void _handleStudentIdScanned(String scannedCode) {
    final activeId = _activeRouteId;
    if (activeId == null) return;
    final normalized = scannedCode.trim().toUpperCase();

    for (final route in _driverRoutes) {
      if (route.id != activeId) continue;
      for (final stop in route.stops) {
        for (final st in stop.students) {
          if (st.childCode.toUpperCase() == normalized ||
              st.id.toUpperCase() == normalized) {
            _handleToggleStudentStatus(
              route.id,
              stop.id,
              st.id,
              onboardType: 'ID_SCAN',
            );
            return;
          }
        }
      }
    }
    _showTopToast('Scanned ID: $normalized (no match on this route)',
        isError: true);
  }

  Future<void> _handleAddRoute(DriverRoute newRoute) async {
    setState(() {
      _driverRoutes = [..._driverRoutes, newRoute];
      _statusNote =
          'Saved "${newRoute.name}" with ${newRoute.stops.length} pinned stop(s) (50m radius).';
    });

    if (_demoMode || _session == null) return;

    try {
      final saved = await widget.apiClient.createDriverRoute(
        name: newRoute.name,
        stops: newRoute.stops
            .map(
              (s) => {
                'name': s.name,
                'latitude': s.latitude,
                'longitude': s.longitude,
              },
            )
            .toList(),
      );
      final synced = _driverRouteFromApiJson(saved);
      if (mounted) {
        setState(() {
          _driverRoutes = _driverRoutes
              .map((r) => r.id == newRoute.id ? synced : r)
              .toList();
          _statusNote =
              'Saved "${synced.name}" (${synced.stops.length} stops).';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _error = 'Could not save route. Please try again.');
      }
    }
  }

  Future<void> _handleUpdateRoute(DriverRoute updatedRoute) async {
    setState(() {
      _driverRoutes = _driverRoutes
          .map((r) => r.id == updatedRoute.id ? updatedRoute : r)
          .toList();
      _statusNote =
          'Updated "${updatedRoute.name}" (${updatedRoute.stops.length} stop(s), 50m radius).';
    });

    if (_demoMode || _session == null) return;

    try {
      final saved = await widget.apiClient.updateDriverRoute(
        routeId: updatedRoute.id,
        name: updatedRoute.name,
        stops: updatedRoute.stops
            .map(
              (s) => {
                'name': s.name,
                'latitude': s.latitude,
                'longitude': s.longitude,
              },
            )
            .toList(),
      );
      final synced = _driverRouteFromApiJson(saved);
      if (mounted) {
        setState(() {
          _driverRoutes = _driverRoutes
              .map((r) => r.id == updatedRoute.id ? synced : r)
              .toList();
          _statusNote =
              'Updated "${synced.name}" (${synced.stops.length} stops).';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _error = 'Could not update route. Please try again.');
      }
    }
  }

  void _handleSimulateEnterStopGeofence(DriverRouteStop reachedStop) {
    final activeId = _activeRouteId;
    if (activeId == null) return;

    // Move simulated driver GPS onto the stop coordinates (0m distance <= 50m radius)
    _driverLocation = GeoPoint(
      latitude: reachedStop.latitude,
      longitude: reachedStop.longitude,
    );

    final currentRoute = _driverRoutes.firstWhere((r) => r.id == activeId);
    final updatedStops = RouteLocationService.recalculateStopsEtaFromDriver(
      stops: currentRoute.stops,
      driverLat: _driverLocation.latitude,
      driverLng: _driverLocation.longitude,
    );
    final geofenceStop = RouteLocationService.findStopWithinGeofence(
      stops: updatedStops,
      driverLat: _driverLocation.latitude,
      driverLng: _driverLocation.longitude,
      radiusMeters: kStopGeofenceRadiusMeters,
    );

    final alerts = <RouteParentNotification>[];
    if (geofenceStop != null) {
      alerts.addAll(
        _routeNotificationService.notifyStopGeofenceReached(
          stop: geofenceStop,
          direction: _activeDirection,
        ),
      );
      final nextStop = RouteLocationService.findNextStop(
        stops: updatedStops,
        currentStopId: geofenceStop.id,
      );
      if (nextStop != null && nextStop.students.isNotEmpty) {
        alerts.addAll(
          _routeNotificationService.notifyNextStopParents(
            nextStop: nextStop,
            direction: _activeDirection,
            etaMinutes: nextStop.etaMinutes,
          ),
        );
      }
    }

    setState(() {
      _driverRoutes = _driverRoutes
          .map(
            (r) => r.id == activeId ? r.copyWith(stops: updatedStops) : r,
          )
          .toList();
      _statusNote =
          'Entered 50m radius of "${reachedStop.name}" — ${alerts.length} stop & next-stop alert(s) sent.';
    });

    _pushActiveRecurringLocation(_driverLocation, etaSeconds: 90);

    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: DriverTheme.vibrantMint,
          content: Text(
            'Arrived within 50m of ${reachedStop.name}! Notified parents (${alerts.length}).',
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
      );
    }
  }

  Future<GeoPoint> _resolveCurrentDriverLocation(
      DriverRouteStop fallbackStop) async {
    try {
      final permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.always ||
          permission == LocationPermission.whileInUse) {
        final pos = await Geolocator.getCurrentPosition(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.high,
            timeLimit: Duration(seconds: 3),
          ),
        );
        final pt = GeoPoint(latitude: pos.latitude, longitude: pos.longitude);
        _driverLocation = pt;
        return pt;
      }
    } catch (_) {}
    if (_driverLocation.latitude != 0 || _driverLocation.longitude != 0) {
      return _driverLocation;
    }
    return GeoPoint(
      latitude: fallbackStop.latitude,
      longitude: fallbackStop.longitude,
    );
  }

  Future<void> _requestManualConfirmationForStudent(
    String routeId,
    String stopId,
    String studentId,
  ) async {
    final routeIdx = _driverRoutes.indexWhere((r) => r.id == routeId);
    if (routeIdx < 0) return;
    final route = _driverRoutes[routeIdx];
    final stopIdx = route.stops.indexWhere((s) => s.id == stopId);
    if (stopIdx < 0) return;
    final stop = route.stops[stopIdx];
    final stIdx = stop.students.indexWhere((s) => s.id == studentId);
    if (stIdx < 0) return;
    final student = stop.students[stIdx];

    final alreadyDone = stop.isDropStop ? student.droppedOff : student.pickedUp;
    if (alreadyDone) {
      _showTopToast('${student.childName} already marked completed.');
      return;
    }

    if (_demoMode || _session == null) {
      setState(() {
        _pendingConfirmationStudentIds.add(student.id);
        _statusNote =
            'Sent ${stop.isDropStop ? 'drop' : 'pickup'} confirmation alert to parent of ${student.childName}.';
      });
      _showTopToast(
        'Confirmation alert sent to parent of ${student.childName}',
      );
      _demo.notifications = [
        NotificationItem(
          id: 'manual-confirm-${DateTime.now().millisecondsSinceEpoch}',
          eventType: stop.isDropStop
              ? 'CONFIRM_DROP_REQUEST'
              : 'CONFIRM_PICKUP_REQUEST',
          title:
              'Confirm ${stop.isDropStop ? 'Drop' : 'Pickup'}: ${student.childName}',
          body: 'Sent map location at ${stop.name} to parent for confirmation.',
          createdAt: DateTime.now(),
        ),
        ..._demo.notifications,
      ];
      return;
    }

    setState(() {
      _pendingConfirmationStudentIds.add(student.id);
    });
    _showTopToast(
      'Sending alert to parent of ${student.childName}...',
    );

    try {
      var rideId = _activeRecurringRideId;
      if (rideId == null) {
        final started = await widget.apiClient.startRecurringRide(
          routeId: route.id,
          direction: _activeDirection == RideDirection.drop
              ? 'TO_HOME'
              : 'TO_DESTINATION',
        );
        rideId = started['id']?.toString();
        if (mounted) _activeRecurringRideId = rideId;
      }
      if (rideId == null) {
        throw Exception('Active ride ID unavailable.');
      }

      final pt = await _resolveCurrentDriverLocation(stop);
      final resp = await widget.apiClient.requestManualConfirmation(
        rideId: rideId,
        studentIdCardCode: student.childCode,
        eventType: stop.isDropStop ? 'DROP' : 'PICKUP',
        stopName: stop.name,
        latitude: pt.latitude,
        longitude: pt.longitude,
      );
      final childIdKey = (resp['childId'] ?? student.id).toString();
      _pendingConfirmationTargets[childIdKey] = (
        routeId: routeId,
        stopId: stopId,
        studentId: student.id,
        childCode: student.childCode,
        childName: student.childName,
      );
      _startConfirmationPolling();
      if (mounted) {
        _showTopToast(
          'Alert sent to parent of ${student.childName} · waiting confirmation',
        );
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _pendingConfirmationStudentIds.remove(student.id);
        });
        _showTopToast(
          'Could not send confirmation alert: $e',
          isError: true,
        );
      }
    }
  }

  void _startConfirmationPolling() {
    _confirmationPollTimer?.cancel();
    _confirmationPollTimer = Timer.periodic(
      const Duration(seconds: 4),
      (_) => _pollDriverConfirmations(),
    );
  }

  Future<void> _pollDriverConfirmations() async {
    final rideId = _activeRecurringRideId;
    if (_demoMode ||
        rideId == null ||
        _pendingConfirmationTargets.isEmpty ||
        !mounted) {
      if (_pendingConfirmationTargets.isEmpty) {
        _confirmationPollTimer?.cancel();
        _confirmationPollTimer = null;
      }
      return;
    }

    try {
      final rows = await widget.apiClient.listDriverRideConfirmations(rideId);
      if (!mounted) return;
      for (final row in rows) {
        final childId = (row['childId'] ?? '').toString();
        final status = (row['status'] ?? '').toString().toUpperCase();
        final target = _pendingConfirmationTargets[childId];
        if (target == null) continue;

        if (status == 'CONFIRMED') {
          _pendingConfirmationTargets.remove(childId);
          _pendingConfirmationStudentIds.remove(target.studentId);
          final recLat = (row['latitude'] as num?)?.toDouble();
          final recLng = (row['longitude'] as num?)?.toDouble();
          _applyStudentStatusCompletion(
            target.routeId,
            target.stopId,
            target.studentId,
            persistRemote: false,
            onboardType: 'LIST_CHECK',
            recordedLatitude: recLat,
            recordedLongitude: recLng,
          );
          _showTopToast(
            'Parent confirmed ${target.childName}!',
          );
        } else if (status == 'DECLINED') {
          _pendingConfirmationTargets.remove(childId);
          setState(() {
            _pendingConfirmationStudentIds.remove(target.studentId);
          });
          _showTopToast(
            'Parent declined ${target.childName} — please verify!',
            isError: true,
          );
        }
      }
      if (_pendingConfirmationTargets.isEmpty) {
        _confirmationPollTimer?.cancel();
        _confirmationPollTimer = null;
      }
    } catch (_) {}
  }

  void _handleToggleStudentStatus(
    String routeId,
    String stopId,
    String studentId, {
    String onboardType = 'LIST_CHECK',
  }) {
    if (onboardType == 'LIST_CHECK') {
      _requestManualConfirmationForStudent(routeId, stopId, studentId);
      return;
    }
    _applyStudentStatusCompletion(
      routeId,
      stopId,
      studentId,
      persistRemote: true,
      onboardType: onboardType,
    );
  }

  Future<void> _applyStudentStatusCompletion(
    String routeId,
    String stopId,
    String studentId, {
    bool persistRemote = true,
    String onboardType = 'ID_SCAN',
    double? recordedLatitude,
    double? recordedLongitude,
  }) async {
    final now = TimeOfDay.now();
    final hh = now.hourOfPeriod == 0 ? 12 : now.hourOfPeriod;
    final mm = now.minute.toString().padLeft(2, '0');
    final suffix = now.period == DayPeriod.am ? 'AM' : 'PM';
    final timeLabel = '$hh:$mm $suffix';

    final currentRoute = _driverRoutes.firstWhere((r) => r.id == routeId);
    final stopObj = currentRoute.stops.firstWhere((s) => s.id == stopId);
    var recLat = recordedLatitude;
    var recLng = recordedLongitude;
    if (recLat == null || recLng == null) {
      final pt = await _resolveCurrentDriverLocation(stopObj);
      recLat = pt.latitude;
      recLng = pt.longitude;
    }
    if (!mounted) return;
    final result = StudentStatusService.updateStudentPickupOrDrop(
      route: currentRoute,
      stopId: stopId,
      studentId: studentId,
      direction: _activeDirection,
      timeLabel: timeLabel,
      notificationService: _routeNotificationService,
      onboardType: onboardType,
      recordedLatitude: recLat,
      recordedLongitude: recLng,
    );

    setState(() {
      _driverRoutes = _driverRoutes
          .map((r) => r.id == routeId ? result.updatedRoute : r)
          .toList();
      if (result.isNowCompleted) {
        final nextNote = result.nextStopNotified != null
            ? ' Next stop parents (${result.nextStopNotified!.name}) alerted: "Next stop is yours!"'
            : '';
        _statusNote =
            '${result.updatedStudent.childName} ${_activeDirection == RideDirection.drop ? 'dropped' : 'picked up'} ($timeLabel).$nextNote';
      }
    });

    if (result.isNowCompleted && mounted) {
      _showTopToast(
        '${result.updatedStudent.childName} ${_activeDirection == RideDirection.drop ? 'dropped' : 'picked up'} at $timeLabel',
      );
      final rideId = _activeRecurringRideId;
      if (persistRemote && !_demoMode && rideId != null) {
        widget.apiClient
            .scanOrCheckStudentId(
              rideId: rideId,
              studentIdCardCode: result.updatedStudent.childCode,
              eventType:
                  _activeDirection == RideDirection.drop ? 'DROP' : 'PICKUP',
              locationLabel: stopObj.name,
              onboardType: onboardType,
              recordedLatitude: recLat,
              recordedLongitude: recLng,
            )
            .catchError((_) => <String, dynamic>{});
      }
    }
  }

  Future<void> _saveDriverProfile({
    required String fullName,
    required String phone,
    required String email,
    required String emergencyContact,
    required String language,
  }) async {
    if (!_demoMode && _session != null) {
      await widget.apiClient.updateDriverProfile(
        displayName: fullName.isNotEmpty ? fullName : null,
        phone: phone.isNotEmpty ? phone : null,
        email: email.isNotEmpty ? email : null,
        emergencyContact: emergencyContact.isNotEmpty ? emergencyContact : null,
        preferredLanguage: language,
      );
    }
    await _sessionStorage.setProfileDone(true);
    if (!mounted) return;
    setState(() {
      if (fullName.isNotEmpty) _driverNameOverride = fullName;
      if (phone.isNotEmpty) _driverPhoneOverride = phone;
      if (email.isNotEmpty) _driverEmailOverride = email;
      _profileDone = true;
    });
    _showTopToast('Profile saved ✓');
  }

  Future<void> _saveDriverKyc({
    required String aadhaarMasked,
    required String panNumber,
    required String licenseNumber,
    required String licenseExpiry,
  }) async {
    if (!_demoMode && _session != null) {
      await widget.apiClient.submitDriverKyc(
        licenseNumber: licenseNumber,
        aadhaarMasked: aadhaarMasked,
        panNumber: panNumber,
        licenseExpiry: licenseExpiry,
      );
    }
    await _sessionStorage.setKycDone(true);
    if (!mounted) return;
    setState(() {
      _driverLicenseNumberOverride = licenseNumber;
      _driverKycVerified = true;
      _kycDone = true;
    });
    _showTopToast('KYC submitted & verified ✓');
  }

  Future<void> _handleAcceptChildRequest(String linkId) async {
    try {
      await widget.apiClient.acceptDriverRosterRequest(linkId);
      _showTopToast('Child request accepted! Parent notified.');
      await _refreshLiveData();
    } catch (e) {
      _showTopToast('Could not accept request: $e', isError: true);
    }
  }

  Widget _buildHomeTab() {
    final pendingRequests = _rosterLinks
        .where((l) => l['status'] == 'PENDING_DRIVER_ACCEPT')
        .map(
          (l) => {
            'id': (l['id'] ?? '').toString(),
            'childName': (l['childName'] ?? 'Child').toString(),
            'childCode': (l['childCode'] ?? '').toString(),
            'parentName': (l['parentName'] ?? 'Parent').toString(),
          },
        )
        .toList();

    return DriverHomeTab(
      driverName: _driverNameOverride ??
          _session?.displayName ??
          DriverDemoController.demoDriverName,
      autoRegistration:
          _autoRegOverride ?? _demo.autoDetails.registrationNumber,
      notificationCount: _notificationBadgeCount,
      onDuty: _onDuty,
      onToggleDuty: (v) => setState(() => _onDuty = v),
      onOpenAlerts: _openAlertsModal,
      onOpenProfile: () => setState(() => _tabIndex = 3),
      onOpenReferrals: () => setState(() => _tabIndex = 2),
      demoMode: _demoMode,
      routes: _driverRoutes,
      activeRouteId: _activeRouteId,
      activeDirection: _activeDirection,
      onStartRoute: _handleStartRoute,
      onEndRoute: _handleEndRoute,
      onToggleStudentStatus: _handleToggleStudentStatus,
      onAddRoute: _handleAddRoute,
      onDriverLocationUpdated: (pt) {
        if (mounted) setState(() => _driverLocation = pt);
        _pushActiveRecurringLocation(pt);
      },
      onSimulateEnterStopGeofence: _handleSimulateEnterStopGeofence,
      onStudentIdScanned: _handleStudentIdScanned,
      newChildRequests: pendingRequests,
      onAcceptChildRequest: _handleAcceptChildRequest,
      pendingConfirmationStudentIds: _pendingConfirmationStudentIds,
      todayTrips: _todayTrips,
      demoBanner: _demoMode ? _buildDemoModeBanner() : null,
      statusBanner: null,
      setupGuideBanner: (!_profileDone || !_kycDone || _driverRoutes.isEmpty)
          ? DriverSetupGuideCard(
              profileDone: _profileDone,
              kycDone: _kycDone,
              routeDone: _driverRoutes.isNotEmpty,
              onCompleteProfile: () => showDriverProfileUpdateDrawer(
                context: context,
                initialName: _driverNameOverride ??
                    _session?.displayName ??
                    'Kid T Driver',
                initialPhone: _driverPhoneOverride ?? '',
                initialEmail: _driverEmailOverride ?? '',
                initialEmergencyContact: '+91 98765 00011',
                initialLanguage: 'English',
                onSave: _saveDriverProfile,
              ),
              onCompleteKyc: () => showDriverKycDrawer(
                context: context,
                initialAadhaarMasked: 'XXXX-XXXX-4821',
                initialPanNumber: 'ABCDE1234F',
                initialLicenseNumber: _driverLicenseNumberOverride ?? '',
                initialLicenseExpiry: '12/2029',
                onSave: _saveDriverKyc,
              ),
              onCreateRoute: () {
                Navigator.of(context).push(
                  MaterialPageRoute<void>(
                    builder: (_) => RouteMapBuilderScreen(
                      initialRouteName: 'Route ${_driverRoutes.length + 1}',
                      onDriverLocationUpdated: (pt) {
                        if (mounted) setState(() => _driverLocation = pt);
                      },
                      onSaveRoute: _handleAddRoute,
                    ),
                  ),
                );
              },
            )
          : null,
    );
  }

  // ===========================================================================
  // TAB 2: DEDICATED REFERRAL & ₹11/CHILD REWARDS SCREEN
  // ===========================================================================
  Widget _buildReferralTab() {
    final totalKidsCount = _demoMode
        ? (_demo.rides.length + 10)
        : _driverRoutes.fold<int>(0, (sum, r) => sum + r.totalStudents);
    final monthlyBonus = totalKidsCount * 11;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        // Navi Lavender + Gold Hero Referral Card
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF18181D), Color(0xFF2B2208)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: DriverTheme.mintBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.cardElevated,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      'Driver Rewards',
                      style: TextStyle(
                        color: DriverTheme.vibrantMint,
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.vibrantMint,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      '₹11 / Child / Mo',
                      style: TextStyle(
                        color: DriverTheme.onPrimary,
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Text(
                'Refer Fellow Auto Drivers & Earn Extra Every Month',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w900,
                  color: DriverTheme.vibrantMint,
                  height: 1.2,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'You earn ₹11/- per subscribed child every month (currently ₹$monthlyBonus/mo for $totalKidsCount kids), plus referral bonuses when invited auto drivers join Kid T.',
                style: TextStyle(
                  fontSize: 12,
                  color: DriverTheme.headerSubtitle,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // Personal Driver Referral Code Card
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: DriverTheme.deepPlum,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Your Driver Referral Code',
                      style: TextStyle(
                        color: DriverTheme.headerSubtitle,
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    SizedBox(height: 4),
                    Text(
                      'KIDT-DRV-4821',
                      style: TextStyle(
                        color: Color(0xFFFACC15),
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.2,
                      ),
                    ),
                  ],
                ),
              ),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: DriverTheme.vibrantMint,
                  foregroundColor: DriverTheme.onPrimary,
                  shape: DriverTheme.pillShape,
                ),
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      backgroundColor: DriverTheme.vibrantMint,
                      content: Text(
                        'Referral code KIDT-DRV-4821 copied ✓ Share with fellow auto drivers!',
                        style: TextStyle(
                          color: DriverTheme.onPrimary,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  );
                },
                icon: const Icon(Icons.copy_rounded, size: 16),
                label: const Text(
                  'Copy',
                  style: TextStyle(fontWeight: FontWeight.w800),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // Invite Another Driver CTA
        FilledButton.icon(
          key: const Key('btn_invite_driver'),
          style: FilledButton.styleFrom(
            backgroundColor: DriverTheme.headerStart,
            foregroundColor: DriverTheme.vibrantMint,
            minimumSize: const Size.fromHeight(52),
            shape: DriverTheme.pillShape,
          ),
          onPressed: _openInviteDriverDialog,
          icon: Icon(
            Icons.person_add_alt_1_rounded,
            color: DriverTheme.vibrantMint,
          ),
          label: const Text(
            'Invite an Auto Driver',
            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
          ),
        ),
        const SizedBox(height: 20),

        // Invited Drivers List
        Text(
          'Your Invited Drivers (${_driverReferrals.length})',
          style: TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w800,
            color: DriverTheme.deepPlum,
          ),
        ),
        const SizedBox(height: 10),
        ..._driverReferrals.map(
          (ref) => Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: DriverTheme.cardDecoration(radius: 16),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: DriverTheme.softMint,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.electric_rickshaw_rounded,
                    color: DriverTheme.deepPlum,
                    size: 20,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        ref['name'] ?? '',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: DriverTheme.inkDark,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${ref['auto']} · ${ref['status']}',
                        style: TextStyle(
                          fontSize: 12,
                          color: DriverTheme.inkMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: ref['bonus'] == 'Pending'
                        ? const Color(0xFFFEF3C7)
                        : DriverTheme.softMint,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    ref['bonus'] ?? '',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: ref['bonus'] == 'Pending'
                          ? const Color(0xFF92400E)
                          : DriverTheme.mintDark,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Future<void> _openInviteDriverDialog() async {
    final nameCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final result = await showDialog<Map<String, String>>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Invite Auto Driver'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: nameCtrl,
              decoration: const InputDecoration(
                labelText: 'Driver Name',
                prefixIcon: Icon(Icons.person_outline),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: phoneCtrl,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                labelText: 'Mobile Number',
                prefixIcon: Icon(Icons.phone_outlined),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              final name = nameCtrl.text.trim();
              final phone = phoneCtrl.text.trim();
              if (name.isEmpty || phone.isEmpty) return;
              Navigator.of(ctx).pop({
                'name': name,
                'auto': phone,
                'status': 'Invited · Waiting',
                'bonus': 'Pending',
              });
            },
            child: const Text('Send Invite'),
          ),
        ],
      ),
    );
    nameCtrl.dispose();
    phoneCtrl.dispose();

    if (result != null && mounted) {
      setState(() => _driverReferrals.insert(0, result));
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: DriverTheme.vibrantMint,
          content: Text(
            'Invite sent to ${result['name']} ✓',
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
      );
    }
  }

  // ===========================================================================
  // TAB 3: PROFILE (Verification + Account/KYC/Bank/UPI/Route/Auto Updates)
  // ===========================================================================
  Widget _buildProfileTab() {
    final profile = _demoMode
        ? _demo.profile
        : DriverProfileInfo(
            driverId: _session?.userId ?? 'DRV-LIVE',
            fullName: _driverNameOverride ??
                _session?.displayName ??
                'Verified Auto Driver',
            phone: _driverPhoneOverride ?? 'Verified Mobile Account',
            email: _driverEmailOverride ?? '',
            verificationState: _driverKycVerified
                ? DriverVerificationState.approved
                : DriverVerificationState.pending,
            identityVerified: true,
            licenseNumber:
                _driverLicenseNumberOverride ?? 'Verified with Kid T',
            licenseVerified: _driverKycVerified,
            rating: 4.9,
            totalCompletedRides: _journeys.length,
          );

    return DriverProfileTab(
      profile: profile,
      autoDetails: _demo.autoDetails,
      earnings: _demo.earnings,
      demoMode: _demoMode,
      routes: _driverRoutes,
      onAddRoute: _handleAddRoute,
      onUpdateRoute: _handleUpdateRoute,
      onDriverLocationUpdated: (pt) {
        if (mounted) setState(() => _driverLocation = pt);
        _pushActiveRecurringLocation(pt);
      },
      onLoadSessions: widget.apiClient.listSessions,
      onRevokeSession: widget.apiClient.revokeSession,
      onRevokeOtherSessions: widget.apiClient.revokeOtherSessions,
      onSignOut: _signOut,
      onOpenAlerts: _openAlertsModal,
      onOpenReferrals: () => setState(() => _tabIndex = 2),
      onProfileNameChanged: (name) =>
          setState(() => _driverNameOverride = name),
      onAutoRegChanged: (reg) => setState(() => _autoRegOverride = reg),
      onProfileSaved: _saveDriverProfile,
      onKycSaved: _saveDriverKyc,
    );
  }

}
