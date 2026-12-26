import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../core/services/driver_session_storage.dart';
import '../core/theme/driver_theme.dart';
import 'driver_home_shell.dart';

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
