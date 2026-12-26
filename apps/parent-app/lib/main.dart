import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import 'app/parent_app.dart';

export 'app/parent_app.dart';

String _resolveApiUrl() {
  const configured = String.fromEnvironment('KID_T_API_URL');
  if (configured.isNotEmpty) return configured;
  if (kIsWeb && Uri.base.host.isNotEmpty) {
    if (Uri.base.host.endsWith('ashoknanda.online') ||
        Uri.base.host.endsWith('github.io')) {
      return 'https://api.kidt.ashoknanda.online/api/v1';
    }
    final scheme = Uri.base.scheme == 'https' ? 'https' : 'http';
    return '$scheme://${Uri.base.host}:4000/api/v1';
  }
  return 'http://localhost:4000/api/v1';
}

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  final apiUrl = _resolveApiUrl();
  debugPrint('Kid T Parent API URL: $apiUrl');
  runApp(ParentApp(apiClient: KidTApiClient(baseUrl: apiUrl)));
}
