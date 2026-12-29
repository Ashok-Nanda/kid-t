import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/theme/driver_theme.dart';

/// Dedicated full-screen Alerts, Notifications & Offline Sync page for Driver App.
class DriverAlertsScreen extends StatefulWidget {
  const DriverAlertsScreen({
    super.key,
    required this.notifications,
    required this.offlineQueue,
    required this.isDemoMode,
    required this.onRefreshNotifications,
    required this.onSyncQueue,
    required this.onReportIncident,
    this.initialStatusNote,
    this.initialError,
  });

  final List<NotificationItem> notifications;
  final OfflineEventQueueService offlineQueue;
  final bool isDemoMode;
  final Future<List<NotificationItem>> Function() onRefreshNotifications;
  final Future<String?> Function() onSyncQueue;
  final Future<List<NotificationItem>> Function() onReportIncident;
  final String? initialStatusNote;
  final String? initialError;

  @override
  State<DriverAlertsScreen> createState() => _DriverAlertsScreenState();
}

class _DriverAlertsScreenState extends State<DriverAlertsScreen> {
  late List<NotificationItem> _notifications;
  String _filter = 'All';
  String? _statusNote;
  String? _error;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _notifications = List.of(widget.notifications);
    _statusNote = widget.initialStatusNote;
    _error = widget.initialError;
  }

  Future<void> _handleRefresh() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final fresh = await widget.onRefreshNotifications();
      if (!mounted) return;
      setState(() => _notifications = List.of(fresh));
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleSyncQueue() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final message = await widget.onSyncQueue();
      if (!mounted) return;
      setState(() => _statusNote = message);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _handleReportIncident() async {
    final fresh = await widget.onReportIncident();
    if (!mounted) return;
    setState(() {
      _notifications = List.of(fresh);
      _statusNote = widget.isDemoMode
          ? 'Incident logged in Simulated Demo Mode Alerts.'
          : 'Incident reported to Kid T safety support.';
    });
  }

  bool _isAlertNotification(NotificationItem item) {
    final upper = '${item.eventType} ${item.title}'.toUpperCase();
    return upper.contains('ALERT') ||
        upper.contains('INCIDENT') ||
        upper.contains('DELAY') ||
        upper.contains('EMERGENCY') ||
        upper.contains('SOS');
  }

  @override
  Widget build(BuildContext context) {
    final pendingEvents = widget.offlineQueue.pendingEvents;
    final filtered = _notifications.where((item) {
      if (_filter == 'All') return true;
      final isAlert = _isAlertNotification(item);
      return _filter == 'Alerts' ? isAlert : !isAlert;
    }).toList();

    return Scaffold(
      backgroundColor: DriverTheme.canvas,
      appBar: AppBar(
        backgroundColor: DriverTheme.headerStart,
        foregroundColor: DriverTheme.vibrantMint,
        elevation: 0,
        title: Text(
          KidTLanguageScope.tr(context, 'notifications_title'),
          style: TextStyle(
            color: DriverTheme.vibrantMint,
            fontSize: 18,
            fontWeight: FontWeight.w800,
          ),
        ),
        actions: [
          if (!widget.isDemoMode)
            IconButton(
              onPressed: _busy ? null : _handleRefresh,
              tooltip: 'Refresh',
              icon: Icon(
                Icons.refresh_rounded,
                color: DriverTheme.vibrantMint,
              ),
            ),
        ],
      ),
      body: RefreshIndicator(
        color: DriverTheme.onPrimary,
        backgroundColor: DriverTheme.vibrantMint,
        onRefresh: widget.isDemoMode ? () async {} : _handleRefresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            if (_statusNote != null)
              Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: DriverTheme.softMint,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: DriverTheme.mintBorder),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.check_circle,
                      color: DriverTheme.onPrimary,
                      size: 18,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _statusNote!,
                        style: TextStyle(
                          color: DriverTheme.onPrimary,
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            if (_error != null)
              Container(
                margin: const EdgeInsets.only(bottom: 12),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: DriverTheme.alertRedSurface,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: DriverTheme.alertRedBorder),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.error_outline_rounded,
                      color: DriverTheme.alertRedDeep,
                      size: 18,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        _error!,
                        style: TextStyle(
                          color: DriverTheme.alertRedDeep,
                          fontWeight: FontWeight.w600,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ],
                ),
              ),

            // Offline Sync Queue Card
            Card(
              elevation: 0,
              color: DriverTheme.cardWhite,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(18),
                side: BorderSide(color: DriverTheme.cardBorder),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Text(
                            'Offline Event Sync Queue',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: DriverTheme.softLavender,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            '${pendingEvents.length} pending',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Verified pickup and handover events are queued with idempotency keys if network drops, and retried safely in order.',
                      style: TextStyle(
                        fontSize: 12,
                        color: DriverTheme.inkMuted,
                      ),
                    ),
                    if (pendingEvents.isNotEmpty) ...[
                      const SizedBox(height: 10),
                      ...pendingEvents.map(
                        (e) => ListTile(
                          dense: true,
                          contentPadding: EdgeInsets.zero,
                          leading: Icon(
                            Icons.schedule,
                            color: DriverTheme.inkDark,
                          ),
                          title: Text('${e.eventType} · Child ${e.childId}'),
                          subtitle: Text('Key: ${e.idempotencyKey}'),
                        ),
                      ),
                    ],
                    const SizedBox(height: 12),
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: DriverTheme.headerStart,
                        foregroundColor: DriverTheme.vibrantMint,
                        minimumSize: const Size.fromHeight(48),
                        shape: DriverTheme.pillShape,
                      ),
                      onPressed: _busy ? null : _handleSyncQueue,
                      icon: Icon(Icons.sync, color: DriverTheme.vibrantMint),
                      label: const Text('Sync Queued Events'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),

            // Safety & Incident Reporting Card
            Card(
              elevation: 0,
              color: DriverTheme.cardWhite,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(18),
                side: BorderSide(color: DriverTheme.alertRedBorder),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'Report Incident / Safety Escalation',
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: DriverTheme.inkDark,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Report traffic delay, absent child, auto-rickshaw breakdown, unauthorized recipient, or emergency.',
                      style: TextStyle(
                        fontSize: 12,
                        color: DriverTheme.inkMuted,
                      ),
                    ),
                    const SizedBox(height: 12),
                    FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: DriverTheme.alertRedDeep,
                        foregroundColor: Colors.white,
                        minimumSize: const Size.fromHeight(48),
                        shape: DriverTheme.pillShape,
                      ),
                      onPressed: _handleReportIncident,
                      icon: const Icon(Icons.report_problem_outlined),
                      label: const Text('Report Incident / Exception'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 18),

            // Notifications Feed Header & Filters
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Alerts & Activity (${filtered.length})',
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
                if (!widget.isDemoMode)
                  TextButton.icon(
                    onPressed: _busy ? null : _handleRefresh,
                    icon: Icon(
                      Icons.refresh_rounded,
                      size: 16,
                      color: DriverTheme.inkDark,
                    ),
                    label: Text(
                      'Refresh',
                      style: TextStyle(
                        color: DriverTheme.inkDark,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              children: ['All', 'Alerts', 'Updates']
                  .map(
                    (label) => ChoiceChip(
                      label: Text(
                        label,
                        style: TextStyle(
                          fontWeight: _filter == label
                              ? FontWeight.w800
                              : FontWeight.w600,
                          color: _filter == label
                              ? DriverTheme.onPrimary
                              : DriverTheme.inkDark,
                        ),
                      ),
                      selected: _filter == label,
                      selectedColor: DriverTheme.vibrantMint,
                      backgroundColor: DriverTheme.cardWhite,
                      side: BorderSide(color: DriverTheme.cardBorder),
                      checkmarkColor: DriverTheme.onPrimary,
                      onSelected: (_) => setState(() => _filter = label),
                    ),
                  )
                  .toList(),
            ),
            const SizedBox(height: 12),

            if (filtered.isEmpty)
              Card(
                elevation: 0,
                color: DriverTheme.cardWhite,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(16),
                  side: BorderSide(color: DriverTheme.cardBorder),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    children: [
                      Icon(
                        Icons.notifications_none_rounded,
                        size: 36,
                        color: DriverTheme.inkMuted,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        KidTLanguageScope.tr(context, 'no_notifications'),
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: DriverTheme.inkDark,
                        ),
                      ),
                    ],
                  ),
                ),
              )
            else
              ...filtered.map(
                (n) => Card(
                  elevation: 0,
                  color: DriverTheme.cardWhite,
                  margin: const EdgeInsets.only(bottom: 10),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                    side: BorderSide(color: DriverTheme.cardBorder),
                  ),
                  child: ListTile(
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 8,
                    ),
                    leading: CircleAvatar(
                      backgroundColor: DriverTheme.headerStart,
                      child: Icon(
                        _isAlertNotification(n)
                            ? Icons.warning_amber_rounded
                            : Icons.notifications_active_outlined,
                        color: DriverTheme.vibrantMint,
                        size: 20,
                      ),
                    ),
                    title: Text(
                      n.title,
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                        color: DriverTheme.inkDark,
                      ),
                    ),
                    subtitle: Padding(
                      padding: const EdgeInsets.only(top: 3),
                      child: Text(
                        n.body,
                        style: TextStyle(
                          fontSize: 12,
                          color: DriverTheme.inkMuted,
                          height: 1.35,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
