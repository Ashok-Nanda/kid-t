import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../models/parent_demo_models.dart';

/// Parent Refer & Earn API client targeting:
/// - GET  /api/v1/parent/referrals
/// - POST /api/v1/parent/referrals/invite
/// - POST /api/v1/parent/referrals/:referralId/activate-subscription
class ParentReferralApi {
  ParentReferralApi({
    required this.apiClient,
    http.Client? httpClient,
  }) : _http = httpClient ?? apiClient.httpClient;

  final KidTApiClient apiClient;
  final http.Client _http;

  Map<String, String> _headers() => {
        'Content-Type': 'application/json',
        if (apiClient.accessToken != null)
          'Authorization': 'Bearer ${apiClient.accessToken}',
      };

  dynamic _decode(http.Response res) {
    final body = res.body.isEmpty ? null : jsonDecode(res.body);
    if (res.statusCode >= 200 && res.statusCode < 300) {
      return body;
    }
    final msg = body is Map<String, dynamic> && body['message'] != null
        ? body['message'].toString()
        : 'Referral request failed (${res.statusCode})';
    throw KidTApiException(res.statusCode, msg);
  }

  Future<http.Response> _sendAuthed(
    Future<http.Response> Function() send,
  ) async {
    var res = await send();
    if (res.statusCode == 401) {
      final refreshed = await apiClient.ensureFreshSession();
      if (refreshed != null) {
        res = await send();
      }
    }
    return res;
  }

  Future<ParentReferralSummary> getSummary() async {
    final res = await _sendAuthed(
      () => _http.get(
        Uri.parse('${apiClient.baseUrl}/parent/referrals'),
        headers: _headers(),
      ),
    );
    final data = _decode(res) as Map<String, dynamic>;
    return ParentReferralSummary.fromJson(data);
  }

  Future<ParentReferralRecord> inviteParent({
    required String referredName,
    required String referredContact,
  }) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse('${apiClient.baseUrl}/parent/referrals/invite'),
        headers: _headers(),
        body: jsonEncode({
          'referredName': referredName.trim(),
          'referredContact': referredContact.trim(),
        }),
      ),
    );
    final data = _decode(res) as Map<String, dynamic>;
    return ParentReferralRecord.fromJson(data);
  }

  Future<ParentReferralRecord> activateSubscription(String referralId) async {
    final res = await _sendAuthed(
      () => _http.post(
        Uri.parse(
          '${apiClient.baseUrl}/parent/referrals/$referralId/activate-subscription',
        ),
        headers: _headers(),
      ),
    );
    final data = _decode(res) as Map<String, dynamic>;
    final raw = data['referral'] is Map<String, dynamic>
        ? data['referral'] as Map<String, dynamic>
        : data;
    return ParentReferralRecord.fromJson(raw);
  }
}
