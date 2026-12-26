import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/theme/parent_theme.dart';
import '../../shared/widgets/parent_toast.dart';
import 'assign_driver_stops_screen.dart';

/// Screen 6 — Attach Auto Driver (Step 2 of 3):
/// - Compact, top-aligned layout with 3-step onboarding progress
/// - Clean +91 Indian 10-digit mobile input with numeric keyboard & inline validation
/// - Driver Result Card shown only after valid match (name, mobile, verification, route count)
/// - Clear error & empty states (no driver found, invalid number, unverified, network error)
class AttachAutoDriverScreen extends StatefulWidget {
  const AttachAutoDriverScreen({
    super.key,
    required this.apiClient,
    required this.child,
    required this.onFlowCompleted,
  });

  final KidTApiClient apiClient;
  final ParentChildProfile child;
  final Future<void> Function() onFlowCompleted;

  @override
  State<AttachAutoDriverScreen> createState() => _AttachAutoDriverScreenState();
}

class _AttachAutoDriverScreenState extends State<AttachAutoDriverScreen> {
  static final RegExp _indianMobileRegex = RegExp(r'^[6-9]\d{9}$');

  final _driverMobileCtrl = TextEditingController();
  bool _searching = false;
  bool _attaching = false;
  Map<String, dynamic>? _foundDriver;
  String? _lastLookedUpDigits;

  @override
  void initState() {
    super.initState();
    _driverMobileCtrl.addListener(_onMobileChanged);
  }

  @override
  void dispose() {
    _driverMobileCtrl.removeListener(_onMobileChanged);
    _driverMobileCtrl.dispose();
    super.dispose();
  }

  void _onMobileChanged() {
    final digits = _driverMobileCtrl.text.replaceAll(RegExp(r'\D'), '');
    if (digits.length < 10) {
      _lastLookedUpDigits = null;
      if (_foundDriver != null) {
        setState(() => _foundDriver = null);
      }
      if (digits.length == 1 && !RegExp(r'^[6-9]').hasMatch(digits)) {
        ParentToast.showWarning(
          context,
          'Indian mobile number must start with 6, 7, 8, or 9.',
        );
      }
      return;
    }
    if (!_indianMobileRegex.hasMatch(digits)) {
      setState(() => _foundDriver = null);
      ParentToast.showWarning(
        context,
        'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
      );
      return;
    }
    if (_lastLookedUpDigits != digits) {
      _lastLookedUpDigits = digits;
      _lookupDriver(digits);
    }
  }

  Future<void> _lookupDriver(String digits) async {
    setState(() {
      _searching = true;
      _foundDriver = null;
    });
    try {
      final res = await widget.apiClient.lookupDriverByMobile('+91$digits');
      if (!mounted) return;
      if (res['found'] == true && res['driver'] is Map<String, dynamic>) {
        setState(() => _foundDriver = res['driver'] as Map<String, dynamic>);
      } else {
        setState(() => _foundDriver = null);
        ParentToast.showWarning(
          context,
          (res['message'] ??
                  'No registered driver found for +91 $digits. Check the number.')
              .toString(),
        );
      }
    } on KidTApiException catch (e) {
      if (mounted) {
        setState(() => _foundDriver = null);
        ParentToast.showError(context, e.message);
      }
    } catch (_) {
      if (mounted) {
        setState(() => _foundDriver = null);
        ParentToast.showError(
          context,
          'Could not reach Kid-T right now. Check your internet and try again.',
        );
      }
    } finally {
      if (mounted) setState(() => _searching = false);
    }
  }

  Future<void> _selectAndAttachDriver() async {
    final driver = _foundDriver;
    final digits = _driverMobileCtrl.text.replaceAll(RegExp(r'\D'), '');
    if (driver == null || !_indianMobileRegex.hasMatch(digits)) return;

    setState(() => _attaching = true);
    try {
      await widget.apiClient.linkDriverByMobile(
        childId: widget.child.id,
        studentIdCardCode: widget.child.displayCode,
        driverMobileNumber: '+91$digits',
      );
      await widget.onFlowCompleted();
      if (!mounted) return;
      ParentToast.showSuccess(
        context,
        'Driver attached! Now select your pickup & drop stops.',
      );

      final routes = (driver['routes'] as List<dynamic>? ?? const [])
          .whereType<Map<String, dynamic>>()
          .toList();

      await Navigator.of(context).pushReplacement<void, void>(
        MaterialPageRoute<void>(
          builder: (_) => AssignDriverStopsScreen(
            apiClient: widget.apiClient,
            child: widget.child,
            driverName: (driver['displayName'] ?? 'Auto Driver').toString(),
            driverMobile: (driver['mobile'] ?? '+91$digits').toString(),
            driverRoutes: routes,
            onStopsAssigned: widget.onFlowCompleted,
          ),
        ),
      );
    } catch (e) {
      if (mounted) {
        ParentToast.showError(context, e.toString());
      }
    } finally {
      if (mounted) setState(() => _attaching = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final driver = _foundDriver;
    final routesCount =
        ((driver?['routes'] as List<dynamic>?) ?? const []).length;
    final verificationStatus =
        (driver?['verificationStatus'] ?? 'PENDING').toString().toUpperCase();
    final isVerified = verificationStatus == 'APPROVED' ||
        verificationStatus == 'VERIFIED';

    return Scaffold(
      backgroundColor: ParentTheme.canvas,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.only(bottom: 32),
          children: [
            EditorialHeader(
              title: 'Attach Auto Driver',
              subtitle: 'Step 2 of 3 · ${widget.child.fullName}',
              leading: IconButton(
                onPressed: () => Navigator.of(context).pop(),
                constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
                icon: const Icon(
                  Icons.arrow_back_rounded,
                  color: ParentTheme.ink,
                ),
                tooltip: 'Back',
              ),
            ),

            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // 3-Step Onboarding Strip
                  Row(
                    children: [
                      _stepPill('1', 'Add Child', done: true),
                      const SizedBox(width: 8),
                      _stepPill('2', 'Auto Driver', active: true),
                      const SizedBox(width: 8),
                      _stepPill('3', 'Route Stops'),
                    ],
                  ),
                  const SizedBox(height: 20),

                  const Text(
                    'Driver Mobile Number',
                    style: ParentTheme.inputLabelStyle,
                  ),
                  const SizedBox(height: 8),

                  // Compact +91 Indian 10-digit mobile input
                  Container(
                    height: 54,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(
                      color: ParentTheme.surface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: driver != null
                            ? ParentTheme.positive
                            : ParentTheme.border,
                        width: 1.4,
                      ),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: ParentTheme.surfaceMuted,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Text(
                            '+91',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w700,
                              color: ParentTheme.ink,
                              fontFeatures: ParentTheme.tabularFigures,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: TextField(
                            key: const Key('field_attach_driver_mobile'),
                            controller: _driverMobileCtrl,
                            enabled: !_attaching,
                            keyboardType: TextInputType.number,
                            maxLength: 10,
                            inputFormatters: [
                              FilteringTextInputFormatter.digitsOnly,
                              LengthLimitingTextInputFormatter(10),
                            ],
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 1.1,
                              color: ParentTheme.ink,
                              fontFeatures: ParentTheme.tabularFigures,
                            ),
                            decoration: const InputDecoration(
                              counterText: '',
                              isDense: true,
                              hintText: '9876543210',
                              border: InputBorder.none,
                              enabledBorder: InputBorder.none,
                              focusedBorder: InputBorder.none,
                              filled: false,
                              contentPadding: EdgeInsets.zero,
                            ),
                          ),
                        ),
                        if (_searching)
                          const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Driver Result Card (only shown after valid matching driver found)
                  if (driver != null) ...[
                    const SizedBox(height: 8),
                    ParentSurfaceCard(
                      key: const Key('card_found_driver_profile'),
                      padding: const EdgeInsets.all(20),
                      borderColor: ParentTheme.deepPlum,
                      borderWidth: 1.4,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            children: [
                              Container(
                                width: 46,
                                height: 46,
                                decoration: BoxDecoration(
                                  color: ParentTheme.softLavender,
                                  borderRadius: BorderRadius.circular(14),
                                ),
                                child: const Icon(
                                  Icons.electric_rickshaw_rounded,
                                  color: ParentTheme.deepPlum,
                                  size: 24,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      (driver['displayName'] ?? 'Auto Driver')
                                          .toString(),
                                      style: ParentTheme.cardTitleStyle,
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      (driver['mobile'] ?? '').toString(),
                                      style: ParentTheme.subheadStyle.copyWith(
                                        fontFeatures:
                                            ParentTheme.tabularFigures,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              SemanticDotLabel(
                                label: isVerified ? 'Verified' : 'Pending KYC',
                                color: isVerified
                                    ? ParentTheme.positive
                                    : ParentTheme.warning,
                              ),
                            ],
                          ),
                          const SizedBox(height: 14),
                          const Divider(height: 1),
                          const SizedBox(height: 12),
                          Row(
                            children: [
                              const Icon(
                                Icons.alt_route_rounded,
                                size: 18,
                                color: ParentTheme.inkSecondary,
                              ),
                              const SizedBox(width: 8),
                              Text(
                                routesCount == 0
                                    ? 'No routes pinned yet'
                                    : '$routesCount ${routesCount == 1 ? 'route' : 'routes'} available',
                                style: ParentTheme.subheadStyle,
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          FilledButton(
                            key: const Key('btn_select_driver_profile'),
                            onPressed:
                                _attaching ? null : _selectAndAttachDriver,
                            child: _attaching
                                ? const SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : const Text('Select Driver & View Routes'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _stepPill(
    String step,
    String label, {
    bool active = false,
    bool done = false,
  }) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
        decoration: BoxDecoration(
          color: active
              ? ParentTheme.deepPlum
              : done
                  ? ParentTheme.softLavender
                  : ParentTheme.surface,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: active
                ? ParentTheme.deepPlum
                : done
                    ? ParentTheme.lavenderBorder
                    : ParentTheme.border,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              done ? Icons.check_circle_rounded : Icons.circle,
              size: done ? 14 : 6,
              color: active
                  ? Colors.white
                  : done
                      ? ParentTheme.deepPlum
                      : ParentTheme.inkMuted,
            ),
            const SizedBox(width: 5),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: active
                      ? Colors.white
                      : done
                          ? ParentTheme.deepPlum
                          : ParentTheme.inkSecondary,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
