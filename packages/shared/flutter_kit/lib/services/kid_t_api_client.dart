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
  KidTApiClient({
    required this.baseUrl,
    http.Client? httpClient,
  }) : _http = httpClient ?? http.Client();

  final String baseUrl;
  final http.Client _http;
  String? _accessToken;

  String? get accessToken => _accessToken;

  void setAccessToken(String? token) {
    _accessToken = token;
  }

  Map<String, String> _headers() => {
        'Content-Type': 'application/json',
        if (_accessToken != null) 'Authorization': 'Bearer $_accessToken',
      };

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
    _accessToken = session.accessToken;
    return session;
  }

  Future<void> logout() async {
    try {
      await _http.post(
        Uri.parse('$baseUrl/auth/logout'),
        headers: _headers(),
      );
    } finally {
      _accessToken = null;
    }
  }

  // --- Parent APIs ---

  Future<List<ChildSummary>> listParentChildren() async {
    final res = await _http.get(
      Uri.parse('$baseUrl/parent/children'),
      headers: _headers(),
    );
    final list = await _decode(res) as List<dynamic>;
    return list
        .map((e) => ChildSummary.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<ParentActiveJourneyView> getChildActiveJourney(String childId) async {
    final res = await _http.get(
      Uri.parse('$baseUrl/parent/children/$childId/active-journey'),
      headers: _headers(),
    );
    final data = await _decode(res) as Map<String, dynamic>;
    return ParentActiveJourneyView.fromJson(data);
  }

  // --- Driver APIs ---

  Future<List<DriverAssignedJourney>> listDriverJourneys() async {
    final res = await _http.get(
      Uri.parse('$baseUrl/driver/journeys'),
      headers: _headers(),
    );
    final list = await _decode(res) as List<dynamic>;
    return list
        .map((e) => DriverAssignedJourney.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> startJourney(String journeyId) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/driver/journeys/$journeyId/start'),
      headers: _headers(),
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
    final res = await _http.post(
      Uri.parse('$baseUrl/driver/journeys/$journeyId/location'),
      headers: _headers(),
      body: jsonEncode({
        'latitude': latitude,
        'longitude': longitude,
        if (accuracyMeters != null) 'accuracyMeters': accuracyMeters,
        'recordedAt': (recordedAt ?? DateTime.now()).toUtc().toIso8601String(),
      }),
    );
    await _decode(res);
  }

  Future<void> recordPickupDrop(QueuedPickupDropEvent event) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/driver/journeys/${event.journeyId}/events'),
      headers: _headers(),
      body: jsonEncode(event.toJson()),
    );
    await _decode(res);
  }

  Future<void> completeJourney(String journeyId) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/driver/journeys/$journeyId/complete'),
      headers: _headers(),
    );
    await _decode(res);
  }

  // --- Shared Incident / Exception Reporting ---

  Future<void> reportIncident({
    String? journeyId,
    required String category,
    required String summary,
  }) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/incidents'),
      headers: _headers(),
      body: jsonEncode({
        if (journeyId != null) 'journeyId': journeyId,
        'category': category,
        'summary': summary,
      }),
    );
    await _decode(res);
  }

  Future<List<NotificationItem>> listNotifications({int limit = 20}) async {
    final res = await _http.get(
      Uri.parse('$baseUrl/notifications?limit=$limit'),
      headers: _headers(),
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
    final res = await _http.post(
      Uri.parse('$baseUrl/parent/rides'),
      headers: _headers(),
      body: jsonEncode({
        'childId': childId,
        'pickupAddress': pickupAddress,
        'dropoffAddress': dropoffAddress,
        if (instructions != null && instructions.isNotEmpty)
          'instructions': instructions,
      }),
    );
    return DirectRideView.fromJson(await _decode(res) as Map<String, dynamic>);
  }

  Future<List<DirectRideView>> listParentRides() async {
    final res = await _http.get(
      Uri.parse('$baseUrl/parent/rides'),
      headers: _headers(),
    );
    final list = await _decode(res) as List<dynamic>;
    return list
        .map((e) => DirectRideView.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<DirectRideView>> listDriverRideRequests() async {
    final res = await _http.get(
      Uri.parse('$baseUrl/driver/ride-requests'),
      headers: _headers(),
    );
    final list = await _decode(res) as List<dynamic>;
    return list
        .map((e) => DirectRideView.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<DirectRideView> acceptRide(String rideId) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/driver/rides/$rideId/accept'),
      headers: _headers(),
    );
    return DirectRideView.fromJson(await _decode(res) as Map<String, dynamic>);
  }

  Future<void> declineRide(String rideId) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/driver/rides/$rideId/decline'),
      headers: _headers(),
    );
    await _decode(res);
  }

  Future<DirectRideView> advanceRideStage(String rideId, String actionPath) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/driver/rides/$rideId/$actionPath'),
      headers: _headers(),
    );
    return DirectRideView.fromJson(await _decode(res) as Map<String, dynamic>);
  }

  Future<DirectRideView> verifyRideCode(
    String rideId,
    String endpoint,
    String code,
  ) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/driver/rides/$rideId/$endpoint'),
      headers: _headers(),
      body: jsonEncode({'code': code}),
    );
    return DirectRideView.fromJson(await _decode(res) as Map<String, dynamic>);
  }

  Future<void> submitDirectRideLocation({
    required String rideId,
    required double latitude,
    required double longitude,
    double? accuracyMeters,
  }) async {
    final res = await _http.post(
      Uri.parse('$baseUrl/driver/rides/$rideId/location'),
      headers: _headers(),
      body: jsonEncode({
        'latitude': latitude,
        'longitude': longitude,
        if (accuracyMeters != null) 'accuracyMeters': accuracyMeters,
      }),
    );
    await _decode(res);
  }
}
