import 'dart:convert';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Persists Driver session & setup progress across web page refreshes and mobile
/// app restarts. Session is cleared ONLY on explicit manual logout or revocation.
class DriverSessionStorage {
  static const String _sessionKey = 'kid_t_driver_session_v1';
  static const String _onboardingKey = 'kid_t_driver_onboarding_done_v1';
  static const String _profileDoneKey = 'kid_t_driver_setup_profile_done_v1';
  static const String _kycDoneKey = 'kid_t_driver_setup_kyc_done_v1';
  static const String _langKey = 'kid_t_driver_lang_v1';

  Future<String> loadLanguageCode() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_langKey) ?? 'en';
  }

  Future<void> saveLanguageCode(String code) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_langKey, code);
  }

  Future<void> saveSession(AuthSession session) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_sessionKey, jsonEncode(session.toJson()));
    await prefs.setBool(_onboardingKey, true);
  }

  Future<AuthSession?> loadSession() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_sessionKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      final session = AuthSession.fromJson(decoded);
      if (session.accessToken.isEmpty) return null;
      return session;
    } catch (_) {
      return null;
    }
  }

  Future<void> clearSession() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_sessionKey);
  }

  Future<bool> isOnboardingComplete() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_onboardingKey) ?? false;
  }

  Future<void> setOnboardingComplete() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_onboardingKey, true);
  }

  Future<({bool profileDone, bool kycDone})> loadSetupFlags() async {
    final prefs = await SharedPreferences.getInstance();
    return (
      profileDone: prefs.getBool(_profileDoneKey) ?? false,
      kycDone: prefs.getBool(_kycDoneKey) ?? false,
    );
  }

  Future<void> setProfileDone(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_profileDoneKey, value);
  }

  Future<void> setKycDone(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_kycDoneKey, value);
  }
}
