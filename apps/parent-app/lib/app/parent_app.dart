import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../core/services/parent_session_storage.dart';
import '../core/theme/parent_theme.dart';
import 'parent_home_shell.dart';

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
