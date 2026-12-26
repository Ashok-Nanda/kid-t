import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/services/attention_sound_service.dart';
import '../../core/theme/parent_theme.dart';
import '../../shared/widgets/confirmation_alert_dialog.dart';

/// Dedicated full-screen Notifications & Safety Alerts page for Parent App.
class ParentNotificationsScreen extends StatefulWidget {
  const ParentNotificationsScreen({
    super.key,
    required this.isDemoMode,
    required this.demoNotifications,
    required this.liveNotifications,
    required this.onRefreshLive,
    this.pendingConfirmations = const [],
    this.onRespondConfirmation,
    this.onMarkAllDemoRead,
  });

  final bool isDemoMode;
  final List<ParentNotificationRecord> demoNotifications;
  final List<NotificationItem> liveNotifications;
  final Future<List<NotificationItem>> Function() onRefreshLive;
  final List<Map<String, dynamic>> pendingConfirmations;
  final Future<void> Function(String requestId, String status)?
      onRespondConfirmation;
  final VoidCallback? onMarkAllDemoRead;

  @override
  State<ParentNotificationsScreen> createState() =>
      _ParentNotificationsScreenState();
}

class _ParentNotificationsScreenState extends State<ParentNotificationsScreen> {
  String _notifFilter = 'All';
  late List<ParentNotificationRecord> _demoNotifications;
  late List<NotificationItem> _liveNotifications;
  late List<Map<String, dynamic>> _pendingConfirmations;
  bool _refreshing = false;

  @override
  void initState() {
    super.initState();
    _demoNotifications = List.of(widget.demoNotifications);
    _liveNotifications = List.of(widget.liveNotifications);
    _pendingConfirmations = List.of(widget.pendingConfirmations);
  }

  int get _unreadDemoCount =>
      _demoNotifications.where((n) => !n.isRead).length;

  void _markAllRead() {
    setState(() {
      _demoNotifications = _demoNotifications
          .map((n) => n.copyWith(isRead: true))
          .toList();
    });
    widget.onMarkAllDemoRead?.call();
  }

  Future<void> _refresh() async {
    if (widget.isDemoMode) return;
    setState(() => _refreshing = true);
    try {
      final fresh = await widget.onRefreshLive();
      if (!mounted) return;
      setState(() => _liveNotifications = List.of(fresh));
    } catch (_) {
      // Ignore network hiccup during manual refresh and keep cached items
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }

  String _formatTime(DateTime dt) {
    final local = dt.toLocal();
    final hour = local.hour % 12 == 0 ? 12 : local.hour % 12;
    final min = local.minute.toString().padLeft(2, '0');
    final suffix = local.hour >= 12 ? 'PM' : 'AM';
    return '$hour:$min $suffix';
  }

  bool _isAlertEvent(String eventType) {
    final upper = eventType.toUpperCase();
    return upper.contains('ALERT') ||
        upper.contains('DELAY') ||
        upper.contains('INCIDENT');
  }

  @override
  Widget build(BuildContext context) {
    final filteredDemo = _demoNotifications.where((n) {
      if (_notifFilter == 'All') return true;
      return n.category == _notifFilter;
    }).toList();

    final filteredLive = _liveNotifications.where((n) {
      if (_notifFilter == 'All') return true;
      final isAlert = _isAlertEvent(n.eventType);
      return _notifFilter == 'Alerts' ? isAlert : !isAlert;
    }).toList();

    return Scaffold(
      backgroundColor: ParentTheme.surfaceCanvas,
      appBar: AppBar(
        backgroundColor: ParentTheme.deepPlum,
        foregroundColor: Colors.white,
        elevation: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              KidTLanguageScope.tr(context, 'notifications_title'),
              style: const TextStyle(
                color: Colors.white,
                fontSize: 18,
                fontWeight: FontWeight.w800,
              ),
            ),
            const Text(
              'Ride updates & safety alerts',
              style: TextStyle(
                color: Color(0xFFDCEBFF),
                fontSize: 11.5,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
        actions: [
          if (widget.isDemoMode && _unreadDemoCount > 0)
            IconButton(
              onPressed: _markAllRead,
              icon: const Icon(Icons.done_all_rounded, color: Colors.white),
              tooltip: 'Mark all read',
            ),
          if (!widget.isDemoMode)
            IconButton(
              onPressed: _refreshing ? null : _refresh,
              icon: const Icon(Icons.refresh_rounded, color: Colors.white),
              tooltip: 'Refresh',
            ),
        ],
      ),
      body: RefreshIndicator(
        color: ParentTheme.deepPlum,
        onRefresh: _refresh,
        child: ListView(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 28),
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Wrap(
                  spacing: 8,
                  children: ['All', 'Alerts', 'Updates']
                      .map(
                        (label) => ChoiceChip(
                          label: Text(label),
                          selected: _notifFilter == label,
                          onSelected: (_) =>
                              setState(() => _notifFilter = label),
                        ),
                      )
                      .toList(),
                ),
                if (widget.isDemoMode && _unreadDemoCount > 0)
                  TextButton(
                    onPressed: _markAllRead,
                    child: const Text('Mark all read'),
                  ),
              ],
            ),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: ParentTheme.softBlueBg,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: const Color(0xFFBFDBFE)),
              ),
              child: const Row(
                children: [
                  Icon(
                    Icons.lock_outline_rounded,
                    size: 16,
                    color: ParentTheme.primaryBlue,
                  ),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Lock-screen-safe alerts: sensitive child details and full addresses stay hidden until you open Kid T.',
                      style: TextStyle(
                        fontSize: 12,
                        color: ParentTheme.primaryBlue,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            if (_pendingConfirmations.isNotEmpty) ...[
              ..._pendingConfirmations.map((req) {
                final childName = (req['childName'] ?? 'Child').toString();
                final stopName = (req['stopName'] ?? 'Stop').toString();
                final eventType =
                    (req['eventType'] ?? 'PICKUP').toString().toUpperCase();
                final isDrop = eventType == 'DROP';
                final actionWord = isDrop ? 'drop' : 'pickup';
                return Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFFFCA5A5), width: 1.5),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          const Icon(
                            Icons.notifications_active_rounded,
                            color: Color(0xFFDC2626),
                            size: 20,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Your child ($childName) $actionWord — can you confirm?',
                              style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 14,
                                color: Color(0xFF7F1D1D),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Requested at $stopName without ID scan · Tap to view location in map.',
                        style: const TextStyle(
                          fontSize: 12,
                          color: Color(0xFF991B1B),
                        ),
                      ),
                      const SizedBox(height: 10),
                      FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: const Color(0xFFDC2626),
                          foregroundColor: Colors.white,
                          shape: const StadiumBorder(),
                        ),
                        onPressed: widget.onRespondConfirmation == null
                            ? null
                            : () async {
                                await AttentionSoundService
                                    .playAttentionAlert();
                                if (!context.mounted) return;
                                await showManualConfirmationDialog(
                                  context: context,
                                  request: req,
                                  onRespond: (requestId, status) async {
                                    await widget.onRespondConfirmation!(
                                      requestId,
                                      status,
                                    );
                                    if (mounted) {
                                      setState(() {
                                        _pendingConfirmations.removeWhere(
                                          (r) =>
                                              (r['id'] ?? '').toString() ==
                                              requestId,
                                        );
                                      });
                                    }
                                  },
                                );
                              },
                        icon: const Icon(Icons.location_on_rounded, size: 18),
                        label: const Text('View Map Location & Confirm'),
                      ),
                    ],
                  ),
                );
              }),
            ],
            if (widget.isDemoMode) ...[
              if (filteredDemo.isEmpty)
                const EmptyStateCard(
                  icon: Icons.notifications_none,
                  title: 'No matching notifications',
                  message: 'Try switching the filter chip to All.',
                )
              else
                ...filteredDemo.map(
                  (n) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: ParentSurfaceCard(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 12,
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            width: 38,
                            height: 38,
                            decoration: BoxDecoration(
                              color: n.category == 'Alerts'
                                  ? ParentTheme.softAmberBg
                                  : ParentTheme.softGreenBg,
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              n.category == 'Alerts'
                                  ? Icons.notifications_active_rounded
                                  : Icons.check_circle_rounded,
                              color: n.category == 'Alerts'
                                  ? ParentTheme.amberText
                                  : ParentTheme.pillGreenText,
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    if (!n.isRead) ...[
                                      Container(
                                        width: 7,
                                        height: 7,
                                        decoration: const BoxDecoration(
                                          color: ParentTheme.deepPlum,
                                          shape: BoxShape.circle,
                                        ),
                                      ),
                                      const SizedBox(width: 6),
                                    ],
                                    Expanded(
                                      child: Text(
                                        n.title,
                                        style: TextStyle(
                                          fontWeight: n.isRead
                                              ? FontWeight.w700
                                              : FontWeight.w800,
                                          fontSize: 14,
                                          color: ParentTheme.textPrimary,
                                        ),
                                      ),
                                    ),
                                    Text(
                                      _formatTime(n.createdAt),
                                      style: const TextStyle(
                                        fontSize: 11,
                                        color: ParentTheme.textMuted,
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  n.body,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: ParentTheme.textSecondary,
                                    height: 1.35,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ] else ...[
              if (filteredLive.isEmpty)
                const EmptyStateCard(
                  icon: Icons.notifications_none,
                  title: 'No notifications yet',
                  message: 'Ride updates and safety alerts will appear here.',
                )
              else
                ...filteredLive.map(
                  (n) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: ParentSurfaceCard(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 12,
                      ),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            width: 38,
                            height: 38,
                            decoration: BoxDecoration(
                              color: _isAlertEvent(n.eventType)
                                  ? ParentTheme.softAmberBg
                                  : ParentTheme.softGreenBg,
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              _isAlertEvent(n.eventType)
                                  ? Icons.notifications_active_rounded
                                  : Icons.check_circle_rounded,
                              color: _isAlertEvent(n.eventType)
                                  ? ParentTheme.amberText
                                  : ParentTheme.pillGreenText,
                              size: 20,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  n.title,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                    fontSize: 14,
                                    color: ParentTheme.textPrimary,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  n.body,
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: ParentTheme.textSecondary,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}
