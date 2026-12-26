import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../../core/models/parent_demo_models.dart';
import '../../core/theme/parent_theme.dart';

class BookRideSubmission {
  const BookRideSubmission({
    required this.child,
    required this.pickup,
    required this.dropoff,
    required this.driver,
    required this.scheduledTimeLabel,
    required this.driverMobileNumber,
    this.instructions,
  });

  final ParentChildProfile child;
  final SavedAddress pickup;
  final SavedAddress dropoff;
  final VerifiedAutoDriver driver;
  final String scheduledTimeLabel;
  final String driverMobileNumber;
  final String? instructions;
}

/// 100% DB-driven 3-step Auto Driver Link & Stop Assignment Screen:
/// 1. Select registered child
/// 2. Enter registered Auto Driver mobile number -> sends request to Driver App
/// 3. Once Driver accepts -> displays Driver's real DB route stops to assign Pickup & Drop
class BookRideFlowScreen extends StatefulWidget {
  const BookRideFlowScreen({
    super.key,
    required this.children,
    required this.initialRoster,
    required this.onLinkDriver,
    required this.onRefreshRoster,
    required this.onAssignStops,
    this.initialChild,
    // Kept optional for compatibility without any fake fallback usage
    this.addresses = const [],
    this.drivers = const [],
    this.isDemoMode = false,
  });

  final List<ParentChildProfile> children;
  final List<Map<String, dynamic>> initialRoster;
  final Future<Map<String, dynamic>> Function({
    required String childId,
    required String studentIdCardCode,
    required String driverMobileNumber,
  }) onLinkDriver;
  final Future<List<Map<String, dynamic>>> Function() onRefreshRoster;
  final Future<void> Function({
    required String childId,
    required String routeId,
    required String pickupStopId,
    required String dropStopId,
  }) onAssignStops;
  final ParentChildProfile? initialChild;
  final List<SavedAddress> addresses;
  final List<VerifiedAutoDriver> drivers;
  final bool isDemoMode;

  @override
  State<BookRideFlowScreen> createState() => _BookRideFlowScreenState();
}

class _BookRideFlowScreenState extends State<BookRideFlowScreen> {
  final _driverMobileCtrl = TextEditingController();
  ParentChildProfile? _selectedChild;
  List<Map<String, dynamic>> _roster = const [];
  String? _selectedRouteId;
  String? _pickupStopId;
  String? _dropStopId;
  bool _busy = false;
  String? _error;
  String? _statusMsg;

  @override
  void initState() {
    super.initState();
    _roster = widget.initialRoster;
    _selectedChild = widget.initialChild ??
        (widget.children.isNotEmpty ? widget.children.first : null);
    _syncSelectedRouteStops();
  }

  @override
  void dispose() {
    _driverMobileCtrl.dispose();
    super.dispose();
  }

  Map<String, dynamic>? get _currentChildLink {
    final childId = _selectedChild?.id;
    if (childId == null) return null;
    for (final l in _roster) {
      if (l['childId'] == childId) return l;
    }
    return null;
  }

  void _syncSelectedRouteStops() {
    final link = _currentChildLink;
    if (link == null) return;
    final routes =
        (link['driverRoutes'] as List<dynamic>? ?? const []).cast<Map<String, dynamic>>();
    if (routes.isNotEmpty) {
      _selectedRouteId ??= link['routeId']?.toString() ?? routes.first['id']?.toString();
      final route = routes.firstWhere(
        (r) => r['id'] == _selectedRouteId,
        orElse: () => routes.first,
      );
      _selectedRouteId = route['id']?.toString();
      final stops =
          (route['stops'] as List<dynamic>? ?? const []).cast<Map<String, dynamic>>();
      if (stops.isNotEmpty) {
        _pickupStopId ??= link['pickupStopId']?.toString() ?? stops.first['id']?.toString();
        _dropStopId ??= link['dropStopId']?.toString() ?? stops.last['id']?.toString();
      }
    }
  }

  Future<void> _sendDriverLink() async {
    final child = _selectedChild;
    if (child == null) {
      setState(() => _error = 'Please add/select a child first.');
      return;
    }
    final digits = _driverMobileCtrl.text.replaceAll(RegExp(r'\D'), '');
    if (digits.length < 10) {
      setState(() => _error = 'Enter a valid 10-digit Auto Driver mobile number.');
      return;
    }
    final phone = '+91${digits.substring(digits.length - 10)}';

    setState(() {
      _busy = true;
      _error = null;
      _statusMsg = null;
    });
    try {
      await widget.onLinkDriver(
        childId: child.id,
        studentIdCardCode: child.displayCode,
        driverMobileNumber: phone,
      );
      final updated = await widget.onRefreshRoster();
      if (!mounted) return;
      setState(() {
        _roster = updated;
        _statusMsg =
            'Link request sent! Waiting for Auto Driver ($phone) to accept in Driver App.';
      });
      _syncSelectedRouteStops();
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _refreshStatus() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final updated = await widget.onRefreshRoster();
      if (!mounted) return;
      setState(() {
        _roster = updated;
        _syncSelectedRouteStops();
      });
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _saveStopAssignment() async {
    final child = _selectedChild;
    if (child == null ||
        _selectedRouteId == null ||
        _pickupStopId == null ||
        _dropStopId == null) {
      setState(() => _error = 'Select route, pickup stop, and drop stop.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.onAssignStops(
        childId: child.id,
        routeId: _selectedRouteId!,
        pickupStopId: _pickupStopId!,
        dropStopId: _dropStopId!,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          backgroundColor: ParentTheme.vibrantMint,
          content: Text('Stops assigned and saved ✓'),
        ),
      );
      Navigator.of(context).pop();
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final link = _currentChildLink;
    final status = link?['status']?.toString();
    final driverRoutes =
        (link?['driverRoutes'] as List<dynamic>? ?? const [])
            .cast<Map<String, dynamic>>();

    Map<String, dynamic>? activeRoute;
    if (driverRoutes.isNotEmpty) {
      activeRoute = driverRoutes.firstWhere(
        (r) => r['id'] == _selectedRouteId,
        orElse: () => driverRoutes.first,
      );
    }
    final stops = (activeRoute?['stops'] as List<dynamic>? ?? const [])
        .cast<Map<String, dynamic>>();

    return Scaffold(
      appBar: AppBar(
        title: Text(KidTLanguageScope.tr(context, 'link_driver_stop')),
        actions: [
          IconButton(
            onPressed: _busy ? null : _refreshStatus,
            icon: const Icon(Icons.refresh_rounded),
            tooltip: KidTLanguageScope.tr(context, 'refresh'),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (_error != null)
            Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: ParentTheme.softRedBg,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                _error!,
                style: const TextStyle(
                  color: ParentTheme.redText,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          if (_statusMsg != null)
            Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: ParentTheme.softGreenBg,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                _statusMsg!,
                style: const TextStyle(
                  color: ParentTheme.pillGreenText,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),

          // 1. Choose Child
          SectionHeader(title: KidTLanguageScope.tr(context, 'my_children')),
          const SizedBox(height: 8),
          if (widget.children.isEmpty)
            const EmptyStateCard(
              icon: Icons.child_care,
              title: 'No child added yet',
              message: 'Add a child profile first before linking an auto driver.',
            )
          else
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: widget.children
                  .map(
                    (c) => ChoiceChip(
                      label: Text('${c.fullName} (${c.displayCode})'),
                      selected: _selectedChild?.id == c.id,
                      onSelected: (_) {
                        setState(() {
                          _selectedChild = c;
                          _selectedRouteId = null;
                          _pickupStopId = null;
                          _dropStopId = null;
                          _syncSelectedRouteStops();
                        });
                      },
                    ),
                  )
                  .toList(),
            ),
          const SizedBox(height: 20),

          // 2. Link by Auto Driver Mobile Number
          SectionHeader(title: KidTLanguageScope.tr(context, 'driver_mobile')),
          const SizedBox(height: 8),
          TextField(
            key: const Key('field_driver_mobile_link'),
            controller: _driverMobileCtrl,
            keyboardType: TextInputType.phone,
            enabled: !_busy,
            decoration: InputDecoration(
              labelText: KidTLanguageScope.tr(context, 'driver_mobile'),
              prefixText: '+91 ',
              prefixIcon: const Icon(Icons.electric_rickshaw_rounded),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
              ),
            ),
          ),
          const SizedBox(height: 12),
          FilledButton.icon(
            key: const Key('btn_send_driver_link_request'),
            style: FilledButton.styleFrom(
              backgroundColor: ParentTheme.deepPlum,
              minimumSize: const Size.fromHeight(50),
              shape: const StadiumBorder(),
            ),
            onPressed: _busy ? null : _sendDriverLink,
            icon: const Icon(Icons.send_rounded),
            label: Text(KidTLanguageScope.tr(context, 'link_to_driver')),
          ),
          const SizedBox(height: 20),

          // 3. Live Driver Acceptance Status & Stop Assignment
          if (link != null) ...[
            ParentSurfaceCard(
              color: status == 'ACCEPTED'
                  ? ParentTheme.softGreenBg
                  : ParentTheme.softAmberBg,
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  Icon(
                    status == 'ACCEPTED'
                        ? Icons.check_circle_rounded
                        : Icons.hourglass_top_rounded,
                    color: status == 'ACCEPTED'
                        ? ParentTheme.pillGreenText
                        : ParentTheme.amberText,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          status == 'ACCEPTED'
                              ? KidTLanguageScope.tr(
                                  context, 'driver_accepted')
                              : KidTLanguageScope.tr(
                                  context, 'waiting_driver_accept'),
                          style: TextStyle(
                            fontSize: 13.5,
                            fontWeight: FontWeight.w800,
                            color: status == 'ACCEPTED'
                                ? ParentTheme.pillGreenText
                                : ParentTheme.amberText,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '${link['driverName'] ?? 'Auto Driver'} (${link['driverMobileNormalized'] ?? ''})',
                          style: const TextStyle(
                            fontSize: 12,
                            color: ParentTheme.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  TextButton(
                    onPressed: _busy ? null : _refreshStatus,
                    child: Text(KidTLanguageScope.tr(context, 'refresh')),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
          ],

          if (status == 'ACCEPTED' && driverRoutes.isNotEmpty) ...[
            SectionHeader(title: KidTLanguageScope.tr(context, 'assign_stops')),
            const SizedBox(height: 8),
            DropdownButtonFormField<String>(
              key: ValueKey('route_$_selectedRouteId'),
              initialValue: _selectedRouteId,
              decoration: const InputDecoration(
                labelText: 'Driver Route',
                prefixIcon: Icon(Icons.alt_route_rounded),
              ),
              items: driverRoutes
                  .map(
                    (r) => DropdownMenuItem<String>(
                      value: r['id']?.toString(),
                      child: Text(r['name']?.toString() ?? 'Route'),
                    ),
                  )
                  .toList(),
              onChanged: (v) {
                setState(() {
                  _selectedRouteId = v;
                  _pickupStopId = null;
                  _dropStopId = null;
                  _syncSelectedRouteStops();
                });
              },
            ),
            const SizedBox(height: 12),
            if (stops.isNotEmpty) ...[
              DropdownButtonFormField<String>(
                key: ValueKey('pickup_$_pickupStopId'),
                initialValue: _pickupStopId,
                decoration: const InputDecoration(
                  labelText: 'Pickup Stop',
                  prefixIcon: Icon(Icons.trip_origin),
                ),
                items: stops
                    .map(
                      (s) => DropdownMenuItem<String>(
                        value: s['id']?.toString(),
                        child: Text(
                          '${s['sequence']}. ${s['name']}',
                        ),
                      ),
                    )
                    .toList(),
                onChanged: (v) => setState(() => _pickupStopId = v),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                key: ValueKey('drop_$_dropStopId'),
                initialValue: _dropStopId,
                decoration: const InputDecoration(
                  labelText: 'Drop Stop',
                  prefixIcon: Icon(Icons.location_on),
                ),
                items: stops
                    .map(
                      (s) => DropdownMenuItem<String>(
                        value: s['id']?.toString(),
                        child: Text(
                          '${s['sequence']}. ${s['name']}',
                        ),
                      ),
                    )
                    .toList(),
                onChanged: (v) => setState(() => _dropStopId = v),
              ),
              const SizedBox(height: 16),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: ParentTheme.vibrantMint,
                  minimumSize: const Size.fromHeight(50),
                  shape: const StadiumBorder(),
                ),
                onPressed: _busy ? null : _saveStopAssignment,
                icon: const Icon(Icons.check_circle_outline),
                label: Text(KidTLanguageScope.tr(context, 'assign_stops')),
              ),
            ],
          ],
        ],
      ),
    );
  }
}
