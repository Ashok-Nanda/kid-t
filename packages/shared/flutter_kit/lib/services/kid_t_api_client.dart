import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/journey_models.dart';
import 'offline_event_queue_service.dart';

class KidTApiException implements Exception {
  const KidTApiException(this.statusCode, this.message);
  final int statusCode;
  final String message;

  @override
  String toString() => 'KidTApiException($statusCode): $message';
}

/// Reusable API client shared across Parent App and Driver App.
class KidTApiClient {
  KidTApiClient({required this.baseUrl, http.Client? httpClient})
    : _http = httpClient ?? http.Client();

  final String baseUrl;
  final http.Client _http;
  String? _accessToken;
  String? _refreshToken;
  Future<AuthSession?>? _refreshInFlight;

  void Function(AuthSession session)? onSessionRefreshed;
  void Function()? onSessionRevoked;

  String? get accessToken => _accessToken;
  String? get refreshToken => _refreshToken;
  http.Client get httpClient => _http;

  void setAccessToken(String? token) {
    _accessToken = token;
  }

  void setSession(AuthSession? session) {
    _accessToken = session?.accessToken;
    _refreshToken = session?.refreshToken;
  }

  Map<String, String> _headers() => {
    'Content-Type': 'application/json',
    if (_accessToken != null) 'Authorization': 'Bearer $_accessToken',
  };

  Future<AuthSession?> ensureFreshSession() async {
    final token = _refreshToken;
    if (token == null || token.isEmpty) return null;
    if (_refreshInFlight != null) {
      return _refreshInFlight;
    }
    final completer = _performRefresh(token);
    _refreshInFlight = completer;
    try {
      return await completer;
    } finally {
      if (identical(_refreshInFlight, completer)) {
        _refreshInFlight = null;
      }
    }
  }

  Future<AuthSession?> _performRefresh(String token) async {
    try {
      final session = await refreshSession(token);
      onSessionRefreshed?.call(session);
      return session;
    } on KidTApiException catch (e) {
      if (e.statusCode == 401) {
        _accessToken = null;
        _refreshToken = null;
        onSessionRevoked?.call();
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  Future<http.Response> _sendAuthed(
    Future<http.Response> Function() send,
  ) async {
    var res = await send();
    if (res.statusCode == 401 &&
        _refreshToken != null &&
        _refreshToken!.isNotEmpty) {
      final refreshed = await ensureFreshSession();
      if (refreshed != null) {
        res = await send();
      }
    }
    return res;
  }

  Future<dynamic> _decode(http.Response res) async {
    final body = res.body.isEmpty ? null : jsonDecode(res.body);
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return body;
    }
    final msg = body is Map<String, dynamic> && body['message'] != null
        ? body['message'].toString()
        : 'Request failed (${res.statusCode})';
    throw KidTApiException(res.statusCode, msg);
  }

  Future<AuthSession> login({
    required String email,
    required String password,
    String? organizationSlug,
  }) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: _headers(),
      body: jsonEncode({
        'email': email,
        'password': password,
        if (organizationSlug != null && organizationSlug.isNotEmpty)
          'organizationSlug': organizationSlug,
      }),
    );
    final data = await _decode(res) as Map<String, dynamic>;
    final session = AuthSession.fromJson(data);
    setSession(session);
    return session;
  }

  Future<Map<String, dynamic>> sendOtp({
    required String phone,
    String role = 'GUARDIAN',
  }) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/auth/otp/send'),
      headers: _headers(),
      body: jsonEncode({'phone': phone, 'role': role}),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<AuthSession> verifyOtp({
    required String phone,
    required String otp,
    String role = 'GUARDIAN',
    String? displayName,
  }) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/auth/otp/verify'),
      headers: _headers(),
      body: jsonEncode({
        'phone': phone,
        'otp': otp,
        'role': role,
        if (displayName != null && displayName.isNotEmpty)
          'displayName': displayName,
      }),
    );
    final data = await _decode(res) as Map<String, dynamic>;
    final session = AuthSession.fromJson(data);
    setSession(session);
    return session;
  }

  Future<AuthSession> loginWithGoogle({
    String? idToken,
    String? email,
    String role = 'GUARDIAN',
    String? displayName,
  }) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/auth/google'),
      headers: _headers(),
      body: jsonEncode({
        if (idToken != null && idToken.isNotEmpty) 'idToken': idToken,
        if (email != null && email.isNotEmpty) 'email': email,
        'role': role,
        if (displayName != null && displayName.isNotEmpty)
          'displayName': displayName,
      }),
    );
    final data = await _decode(res) as Map<String, dynamic>;
    final session = AuthSession.fromJson(data);
    setSession(session);
    return session;
  }

  Future<AuthSession> refreshSession(String refreshToken) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/auth/refresh'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({'refreshToken': refreshToken}),
    );
    final data = await _decode(res) as Map<String, dynamic>;
    final session = AuthSession.fromJson(data);
    setSession(session);
    return session;
  }

  Future<AuthSession?> restoreSession({required String role}) async {
    try {
      final res = await _http.post(
        Uri.parse('$baseUrl/auth/session/restore'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'role': role}),
      );
      if (res.statusCode >= 200 &&
          res.statusCode < 300 &&
          res.body.isNotEmpty) {
        final data = jsonDecode(res.body) as Map<String, dynamic>;
        final session = AuthSession.fromJson(data);
        if (session.accessToken.isNotEmpty) {
          setSession(session);
          return session;
        }
      }
    } catch (_) {
      // Backend unreachable or no active session stored
    }
    return null;
  }

  Future<void> logout() async {
    try {
      await _sendAuthed(
        () =>
            _http.post(Uri.parse('$baseUrl/auth/logout'), headers: _headers()),
      );
    } catch (_) {
      // Always clear local tokens even if offline during logout
    } finally {
      _accessToken = null;
      _refreshToken = null;
    }
  }

  /// Lists all active logged-in devices/sessions for the signed-in user.
  Future<List<Map<String, dynamic>>> listSessions() async {
    final res = await _sendAuthed(
      () => _http.get(Uri.parse('$baseUrl/auth/sessions'), headers: _headers()),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  /// Remotely logs out a specific device session by ID.
  Future<void> revokeSession(String sessionId) async {
    final res = await _sendAuthed(
      () => _http.delete(
        Uri.parse('$baseUrl/auth/sessions/$sessionId'),
        headers: _headers(),
      ),
    );
    await _decode(res);
  }

  /// Logs out every other device except the current session.
  Future<int> revokeOtherSessions() async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/auth/sessions/revoke-others'),
        headers: _headers(),
      ),
    );
    final data = await _decode(res) as Map<String, dynamic>;
    return (data['revokedCount'] as num?)?.toInt() ?? 0;
  }

  // --- Parent APIs ---

  Future<List<ChildSummary>> listParentChildren() async {
    final res = await _sendAuthed(
      () =>
          _http.get(Uri.parse('$baseUrl/parent/children'), headers: _headers()),
    );
    final list = await _decode(res) as List<dynamic>;
    return list
        .map((e) => ChildSummary.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<ParentActiveJourneyView> getChildActiveJourney(String childId) async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/parent/children/$childId/active-journey'),
        headers: _headers(),
      ),
    );
    final data = await _decode(res) as Map<String, dynamic>;
    return ParentActiveJourneyView.fromJson(data);
  }

  // --- Driver APIs ---

  Future<List<DriverAssignedJourney>> listDriverJourneys() async {
    final res = await _sendAuthed(
      () =>
          _http.get(Uri.parse('$baseUrl/driver/journeys'), headers: _headers()),
    );
    final list = await _decode(res) as List<dynamic>;
    return list
        .map((e) => DriverAssignedJourney.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> startJourney(String journeyId) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/journeys/$journeyId/start'),
        headers: _headers(),
      ),
    );
    await _decode(res);
  }

  Future<void> submitLocation({
    required String journeyId,
    required double latitude,
    required double longitude,
    double? accuracyMeters,
    DateTime? recordedAt,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/journeys/$journeyId/location'),
        headers: _headers(),
        body: jsonEncode({
          'latitude': latitude,
          'longitude': longitude,
          if (accuracyMeters != null) 'accuracyMeters': accuracyMeters,
          'recordedAt': (recordedAt ?? DateTime.now())
              .toUtc()
              .toIso8601String(),
        }),
      ),
    );
    await _decode(res);
  }

  Future<void> recordPickupDrop(QueuedPickupDropEvent event) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/journeys/${event.journeyId}/events'),
        headers: _headers(),
        body: jsonEncode(event.toJson()),
      ),
    );
    await _decode(res);
  }

  Future<void> completeJourney(String journeyId) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/journeys/$journeyId/complete'),
        headers: _headers(),
      ),
    );
    await _decode(res);
  }

  // --- Shared Incident / Exception Reporting ---

  Future<void> reportIncident({
    String? journeyId,
    required String category,
    required String summary,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/incidents'),
        headers: _headers(),
        body: jsonEncode({
          if (journeyId != null) 'journeyId': journeyId,
          'category': category,
          'summary': summary,
        }),
      ),
    );
    await _decode(res);
  }

  Future<void> registerDeviceToken({
    required String token,
    String platform = 'android',
  }) async {
    await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/notifications/devices'),
        headers: _headers(),
        body: jsonEncode({
          'token': token,
          'platform': platform.trim().toLowerCase(),
        }),
      ),
    );
  }

  Future<List<NotificationItem>> listNotifications({int limit = 20}) async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/notifications?limit=$limit'),
        headers: _headers(),
      ),
    );
    final list = await _decode(res) as List<dynamic>;
    return list
        .map((e) => NotificationItem.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  // --- Direct Parent <-> Auto Driver Rides (10-Stage + OTP Gates) ---

  Future<DirectRideView> requestAutoRide({
    required String childId,
    required String pickupAddress,
    required String dropoffAddress,
    String? instructions,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/parent/rides'),
        headers: _headers(),
        body: jsonEncode({
          'childId': childId,
          'pickupAddress': pickupAddress,
          'dropoffAddress': dropoffAddress,
          if (instructions != null && instructions.isNotEmpty)
            'instructions': instructions,
        }),
      ),
    );
    return DirectRideView.fromJson(await _decode(res) as Map<String, dynamic>);
  }

  Future<List<DirectRideView>> listParentRides() async {
    final res = await _sendAuthed(
      () => _http.get(Uri.parse('$baseUrl/parent/rides'), headers: _headers()),
    );
    final list = await _decode(res) as List<dynamic>;
    return list
        .map((e) => DirectRideView.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<DirectRideView>> listDriverRideRequests() async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/driver/ride-requests'),
        headers: _headers(),
      ),
    );
    final list = await _decode(res) as List<dynamic>;
    return list
        .map((e) => DirectRideView.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<DirectRideView> acceptRide(String rideId) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/rides/$rideId/accept'),
        headers: _headers(),
      ),
    );
    return DirectRideView.fromJson(await _decode(res) as Map<String, dynamic>);
  }

  Future<void> declineRide(String rideId) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/rides/$rideId/decline'),
        headers: _headers(),
      ),
    );
    await _decode(res);
  }

  Future<DirectRideView> advanceRideStage(
    String rideId,
    String actionPath,
  ) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/rides/$rideId/$actionPath'),
        headers: _headers(),
      ),
    );
    return DirectRideView.fromJson(await _decode(res) as Map<String, dynamic>);
  }

  Future<DirectRideView> verifyRideCode(
    String rideId,
    String endpoint,
    String code,
  ) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/rides/$rideId/$endpoint'),
        headers: _headers(),
        body: jsonEncode({'code': code}),
      ),
    );
    return DirectRideView.fromJson(await _decode(res) as Map<String, dynamic>);
  }

  Future<void> submitDirectRideLocation({
    required String rideId,
    required double latitude,
    required double longitude,
    double? accuracyMeters,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/rides/$rideId/location'),
        headers: _headers(),
        body: jsonEncode({
          'latitude': latitude,
          'longitude': longitude,
          if (accuracyMeters != null) 'accuracyMeters': accuracyMeters,
        }),
      ),
    );
    await _decode(res);
  }

  /// Fetches all active DB-persisted routes & ordered stops for the driver.
  Future<List<Map<String, dynamic>>> fetchDriverRoutes() async {
    final res = await _sendAuthed(
      () => _http.get(Uri.parse('$baseUrl/driver/routes'), headers: _headers()),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  /// Persists a new driver route & ordered stops in the database.
  Future<Map<String, dynamic>> createDriverRoute({
    required String name,
    required List<Map<String, dynamic>> stops,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/routes'),
        headers: _headers(),
        body: jsonEncode({'name': name, 'stops': stops}),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  /// Updates an existing driver route & stops (including inserted stops) in the database.
  Future<Map<String, dynamic>> updateDriverRoute({
    required String routeId,
    required String name,
    required List<Map<String, dynamic>> stops,
  }) async {
    final res = await _sendAuthed(
      () => _http.put(
        Uri.parse('$baseUrl/driver/routes/$routeId'),
        headers: _headers(),
        body: jsonEncode({'name': name, 'stops': stops}),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  /// Inserts a new stop between 2 existing stops and re-sequences all stops in DB.
  Future<Map<String, dynamic>> insertRouteStop({
    required String routeId,
    required String name,
    required double latitude,
    required double longitude,
    required int insertAtSequence,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/routes/$routeId/stops'),
        headers: _headers(),
        body: jsonEncode({
          'name': name,
          'latitude': latitude,
          'longitude': longitude,
          'insertAtSequence': insertAtSequence,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  // --- Parent Child, Driver Linking, Roster Acceptance & 7-Day Timeline ---

  Future<ChildSummary> createParentChild({
    required String fullName,
    String? studentIdCardCode,
    String? careNotes,
    String relationship = 'Parent',
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/parent/children'),
        headers: _headers(),
        body: jsonEncode({
          'fullName': fullName.trim(),
          if (studentIdCardCode != null && studentIdCardCode.trim().isNotEmpty)
            'studentIdCardCode': studentIdCardCode.trim(),
          if (careNotes != null && careNotes.trim().isNotEmpty)
            'careNotes': careNotes.trim(),
          'relationship': relationship,
        }),
      ),
    );
    final data = await _decode(res) as Map<String, dynamic>;
    return ChildSummary.fromJson(data);
  }

  Future<ChildSummary> updateParentChild({
    required String childId,
    required String fullName,
    String? studentIdCardCode,
    String? careNotes,
    String relationship = 'Parent',
  }) async {
    final res = await _sendAuthed(
      () => _http.put(
        Uri.parse('$baseUrl/parent/children/$childId'),
        headers: _headers(),
        body: jsonEncode({
          'fullName': fullName.trim(),
          if (studentIdCardCode != null && studentIdCardCode.trim().isNotEmpty)
            'studentIdCardCode': studentIdCardCode.trim(),
          if (careNotes != null) 'careNotes': careNotes.trim(),
          'relationship': relationship,
        }),
      ),
    );
    final data = await _decode(res) as Map<String, dynamic>;
    return ChildSummary.fromJson(data);
  }

  Future<List<Map<String, dynamic>>> listParentRoster() async {
    final res = await _sendAuthed(
      () => _http.get(Uri.parse('$baseUrl/parent/roster'), headers: _headers()),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> linkDriverByMobile({
    required String childId,
    required String studentIdCardCode,
    required String driverMobileNumber,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/parent/link-driver'),
        headers: _headers(),
        body: jsonEncode({
          'childId': childId,
          'studentIdCardCode': studentIdCardCode,
          'driverMobileNumber': driverMobileNumber,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> assignChildStops({
    required String childId,
    required String routeId,
    required String pickupStopId,
    required String dropStopId,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/parent/children/$childId/assign-stop'),
        headers: _headers(),
        body: jsonEncode({
          'routeId': routeId,
          'pickupStopId': pickupStopId,
          'dropStopId': dropStopId,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> getChildTimeline({
    required String childId,
    int days = 7,
  }) async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/parent/children/$childId/timeline?days=$days'),
        headers: _headers(),
      ),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> getParentLiveTrack(String childId) async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/parent/children/$childId/live-track'),
        headers: _headers(),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> listDriverRosterRequests() async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/driver/roster/requests'),
        headers: _headers(),
      ),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> acceptDriverRosterRequest(String linkId) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/roster/$linkId/accept'),
        headers: _headers(),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> startRecurringRide({
    required String routeId,
    required String direction,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/recurring-rides/start'),
        headers: _headers(),
        body: jsonEncode({'routeId': routeId, 'direction': direction}),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateRecurringRideLocation({
    required String rideId,
    required double latitude,
    required double longitude,
    required double speedKmh,
    int? etaSecondsToNextStop,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/recurring-rides/$rideId/location'),
        headers: _headers(),
        body: jsonEncode({
          'latitude': latitude,
          'longitude': longitude,
          'speedKmh': speedKmh,
          if (etaSecondsToNextStop != null)
            'etaSecondsToNextStop': etaSecondsToNextStop,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> scanOrCheckStudentId({
    required String rideId,
    required String studentIdCardCode,
    required String eventType,
    required String locationLabel,
    String onboardType = 'ID_SCAN',
    double? recordedLatitude,
    double? recordedLongitude,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/recurring-rides/$rideId/scan-id'),
        headers: _headers(),
        body: jsonEncode({
          'studentIdCardCode': studentIdCardCode,
          'eventType': eventType,
          'locationLabel': locationLabel,
          'onboardType': onboardType,
          if (recordedLatitude != null) 'recordedLatitude': recordedLatitude,
          if (recordedLongitude != null) 'recordedLongitude': recordedLongitude,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> completeRecurringRide(
    String rideId, {
    int? totalKids,
    int? handledKids,
    int? totalStops,
    int? completedStops,
    List<Map<String, dynamic>>? studentSummaries,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/driver/recurring-rides/$rideId/complete'),
        headers: _headers(),
        body: jsonEncode({
          if (totalKids != null) 'totalKids': totalKids,
          if (handledKids != null) 'handledKids': handledKids,
          if (totalStops != null) 'totalStops': totalStops,
          if (completedStops != null) 'completedStops': completedStops,
          if (studentSummaries != null) 'studentSummaries': studentSummaries,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> fetchDriverTodayTrips() async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/driver/trips/today'),
        headers: _headers(),
      ),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> fetchDriverTripHistory({
    String? date,
  }) async {
    final query = (date != null && date.trim().isNotEmpty)
        ? '?date=${Uri.encodeQueryComponent(date.trim())}'
        : '';
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/driver/trips/history$query'),
        headers: _headers(),
      ),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  /// Fetches dynamic hero advertisement & campaign slides for the Driver Home screen.
  Future<List<Map<String, dynamic>>> fetchDriverPromotions() async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/driver/promotions'),
        headers: _headers(),
      ),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  /// Driver clicks student in list (no ID scan) -> sends confirmation alert + GPS to Parent.
  Future<Map<String, dynamic>> requestManualConfirmation({
    required String rideId,
    String? childId,
    String? studentIdCardCode,
    required String eventType,
    required String stopName,
    required double latitude,
    required double longitude,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse(
          '$baseUrl/driver/recurring-rides/$rideId/request-confirmation',
        ),
        headers: _headers(),
        body: jsonEncode({
          if (childId != null) 'childId': childId,
          if (studentIdCardCode != null) 'studentIdCardCode': studentIdCardCode,
          'eventType': eventType,
          'stopName': stopName,
          'latitude': latitude,
          'longitude': longitude,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> listDriverRideConfirmations(
    String rideId,
  ) async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/driver/recurring-rides/$rideId/confirmations'),
        headers: _headers(),
      ),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> listParentPendingConfirmations() async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/parent/confirmations/pending'),
        headers: _headers(),
      ),
    );
    final data = await _decode(res) as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> respondManualConfirmation({
    required String requestId,
    required String status,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/parent/confirmations/$requestId/respond'),
        headers: _headers(),
        body: jsonEncode({'status': status}),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchDriverProfile() async {
    final res = await _sendAuthed(
      () =>
          _http.get(Uri.parse('$baseUrl/driver/profile'), headers: _headers()),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fetchParentProfile() async {
    final res = await _sendAuthed(
      () =>
          _http.get(Uri.parse('$baseUrl/parent/profile'), headers: _headers()),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateParentProfile({
    String? displayName,
    String? phone,
    String? email,
  }) async {
    final res = await _sendAuthed(
      () => _http.put(
        Uri.parse('$baseUrl/parent/profile'),
        headers: _headers(),
        body: jsonEncode({
          if (displayName != null && displayName.trim().isNotEmpty)
            'displayName': displayName.trim(),
          if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
          if (email != null && email.trim().isNotEmpty)
            'email': email.trim().toLowerCase(),
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> lookupDriverByMobile(String mobile) async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse(
          '$baseUrl/parent/drivers/lookup?mobile=${Uri.encodeQueryComponent(mobile)}',
        ),
        headers: _headers(),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateDriverProfile({
    String? displayName,
    String? phone,
    String? email,
    String? emergencyContact,
    String? preferredLanguage,
  }) async {
    final res = await _sendAuthed(
      () => _http.put(
        Uri.parse('$baseUrl/driver/profile'),
        headers: _headers(),
        body: jsonEncode({
          if (displayName != null) 'displayName': displayName,
          if (phone != null) 'phone': phone,
          if (email != null) 'email': email,
          if (emergencyContact != null) 'emergencyContact': emergencyContact,
          if (preferredLanguage != null) 'preferredLanguage': preferredLanguage,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> submitDriverKyc({
    required String licenseNumber,
    String? aadhaarMasked,
    String? panNumber,
    String? licenseExpiry,
  }) async {
    final res = await _sendAuthed(
      () => _http.put(
        Uri.parse('$baseUrl/driver/kyc'),
        headers: _headers(),
        body: jsonEncode({
          'licenseNumber': licenseNumber,
          if (aadhaarMasked != null) 'aadhaarMasked': aadhaarMasked,
          if (panNumber != null) 'panNumber': panNumber,
          if (licenseExpiry != null) 'licenseExpiry': licenseExpiry,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  // --- Parent ₹29/mo Subscriptions, Razorpay & Referral Free Months ---

  Future<Map<String, dynamic>> getParentSubscriptions() async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('$baseUrl/parent/subscriptions'),
        headers: _headers(),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> createSubscriptionOrder({
    required String childId,
    int months = 1,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/parent/subscriptions/orders'),
        headers: _headers(),
        body: jsonEncode({
          'childId': childId,
          'months': months,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> verifySubscriptionPayment({
    required String razorpayOrderId,
    required String razorpayPaymentId,
    required String razorpaySignature,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/parent/subscriptions/verify'),
        headers: _headers(),
        body: jsonEncode({
          'razorpayOrderId': razorpayOrderId,
          'razorpayPaymentId': razorpayPaymentId,
          'razorpaySignature': razorpaySignature,
        }),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> redeemReferralSubscription({
    required String childId,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('$baseUrl/parent/subscriptions/redeem-referral'),
        headers: _headers(),
        body: jsonEncode({'childId': childId}),
      ),
    );
    return await _decode(res) as Map<String, dynamic>;
  }
}
