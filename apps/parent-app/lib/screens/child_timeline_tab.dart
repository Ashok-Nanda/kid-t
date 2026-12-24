import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../models/parent_demo_models.dart';
import '../theme/parent_theme.dart';

/// Last 7-day chronological timeline of child pickup/drop events fetched from DB:
/// - Pickup time / Drop time
/// - Action details (Morning Pickup, Destination Drop-off, etc.)
/// - Stop / Location label & Route name
/// - Onboard type badge: ID Card Scan vs List Check
class ChildTimelineTab extends StatelessWidget {
  const ChildTimelineTab({
    super.key,
    required this.children,
    required this.selectedChildId,
    required this.onSelectChild,
    required this.events,
    required this.loading,
    required this.onRefresh,
  });

  final List<ParentChildProfile> children;
  final String? selectedChildId;
  final ValueChanged<String> onSelectChild;
  final List<Map<String, dynamic>> events;
  final bool loading;
  final Future<void> Function() onRefresh;

  String _formatDateLabel(DateTime dt) {
    final local = dt.toLocal();
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final date = DateTime(local.year, local.month, local.day);
    final diff = today.difference(date).inDays;
    if (diff == 0) return 'Today';
    if (diff == 1) return 'Yesterday';
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${months[local.month - 1]} ${local.day}';
  }

  String _formatTimeLabel(DateTime dt) {
    final local = dt.toLocal();
    final h = local.hour % 12 == 0 ? 12 : local.hour % 12;
    final m = local.minute.toString().padLeft(2, '0');
    final ap = local.hour >= 12 ? 'PM' : 'AM';
    return '$h:$m $ap';
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // Header banner
        Container(
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(16, 14, 12, 16),
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [ParentTheme.deepPlum, ParentTheme.deepPlumDark],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          child: Row(
            children: [
              const KidTEmblemBadge(size: 36),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      KidTLanguageScope.tr(context, 'last_7_days_timeline'),
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(
                      KidTLanguageScope.tr(context, 'timeline_subtitle'),
                      style: const TextStyle(
                        color: Color(0xFFE9D5FF),
                        fontSize: 11.5,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                onPressed: onRefresh,
                icon: const Icon(Icons.refresh_rounded, color: Colors.white),
                tooltip: KidTLanguageScope.tr(context, 'refresh'),
              ),
            ],
          ),
        ),

        if (children.isNotEmpty)
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
            child: Align(
              alignment: Alignment.centerLeft,
              child: Wrap(
                spacing: 8,
                runSpacing: 6,
                children: children
                    .map(
                      (c) => ChoiceChip(
                        label: Text(c.fullName),
                        selected: selectedChildId == c.id,
                        onSelected: (_) => onSelectChild(c.id),
                      ),
                    )
                    .toList(),
              ),
            ),
          ),

        Expanded(
          child: RefreshIndicator(
            onRefresh: onRefresh,
            child: loading
                ? const Center(child: CircularProgressIndicator())
                : events.isEmpty
                    ? ListView(
                        padding: const EdgeInsets.all(20),
                        children: [
                          EmptyStateCard(
                            icon: Icons.timeline_rounded,
                            title: KidTLanguageScope.tr(
                              context,
                              'last_7_days_timeline',
                            ),
                            message: KidTLanguageScope.tr(
                              context,
                              'no_timeline_events',
                            ),
                          ),
                        ],
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
                        itemCount: events.length,
                        itemBuilder: (context, idx) {
                          final ev = events[idx];
                          final isLast = idx == events.length - 1;
                          final recordedAt = DateTime.tryParse(
                                (ev['recordedAt'] ?? '').toString(),
                              ) ??
                              DateTime.now();
                          final isPickup =
                              (ev['eventType'] ?? '').toString().toUpperCase() ==
                                  'PICKUP';
                          final isIdScan =
                              (ev['onboardType'] ?? 'ID_SCAN').toString() !=
                                  'LIST_CHECK';
                          final dateText = _formatDateLabel(recordedAt);
                          final timeText = _formatTimeLabel(recordedAt);

                          return IntrinsicHeight(
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.stretch,
                              children: [
                                SizedBox(
                                  width: 24,
                                  child: Column(
                                    children: [
                                      const SizedBox(height: 6),
                                      Container(
                                        width: 14,
                                        height: 14,
                                        decoration: BoxDecoration(
                                          shape: BoxShape.circle,
                                          color: isPickup
                                              ? ParentTheme.vibrantMint
                                              : ParentTheme.deepPlum,
                                        ),
                                        child: Icon(
                                          isPickup
                                              ? Icons.arrow_upward_rounded
                                              : Icons.arrow_downward_rounded,
                                          size: 9,
                                          color: Colors.white,
                                        ),
                                      ),
                                      if (!isLast)
                                        Expanded(
                                          child: Container(
                                            width: 2,
                                            color: const Color(0xFFE2E8F0),
                                          ),
                                        ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Padding(
                                    padding: EdgeInsets.only(
                                      bottom: isLast ? 4 : 14,
                                    ),
                                    child: ParentSurfaceCard(
                                      padding: const EdgeInsets.all(14),
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            mainAxisAlignment:
                                                MainAxisAlignment.spaceBetween,
                                            children: [
                                              Text(
                                                '$dateText · $timeText',
                                                style: const TextStyle(
                                                  fontSize: 12,
                                                  fontWeight: FontWeight.w800,
                                                  color: ParentTheme.deepPlum,
                                                ),
                                              ),
                                              Container(
                                                padding:
                                                    const EdgeInsets.symmetric(
                                                  horizontal: 9,
                                                  vertical: 4,
                                                ),
                                                decoration: BoxDecoration(
                                                  color: isIdScan
                                                      ? ParentTheme.mintCircleBg
                                                      : ParentTheme
                                                          .softLavender,
                                                  borderRadius:
                                                      BorderRadius.circular(
                                                          999),
                                                ),
                                                child: Row(
                                                  mainAxisSize:
                                                      MainAxisSize.min,
                                                  children: [
                                                    Icon(
                                                      isIdScan
                                                          ? Icons
                                                              .qr_code_scanner_rounded
                                                          : Icons
                                                              .fact_check_outlined,
                                                      size: 12,
                                                      color: isIdScan
                                                          ? ParentTheme
                                                              .pillGreenText
                                                          : ParentTheme
                                                              .deepPlum,
                                                    ),
                                                    const SizedBox(width: 4),
                                                    Text(
                                                      KidTLanguageScope.tr(
                                                        context,
                                                        isIdScan
                                                            ? 'id_card_scan'
                                                            : 'list_check',
                                                      ),
                                                      style: TextStyle(
                                                        fontSize: 10.5,
                                                        fontWeight:
                                                            FontWeight.w800,
                                                        color: isIdScan
                                                            ? ParentTheme
                                                                .pillGreenText
                                                            : ParentTheme
                                                                .deepPlum,
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                            ],
                                          ),
                                          const SizedBox(height: 6),
                                          Text(
                                            (ev['actionDetail'] ?? 'Ride Event')
                                                .toString(),
                                            style: const TextStyle(
                                              fontSize: 14.5,
                                              fontWeight: FontWeight.w800,
                                              color: ParentTheme.textPrimary,
                                            ),
                                          ),
                                          const SizedBox(height: 4),
                                          Row(
                                            children: [
                                              const Icon(
                                                Icons.location_on_outlined,
                                                size: 14,
                                                color: ParentTheme.textMuted,
                                              ),
                                              const SizedBox(width: 4),
                                              Expanded(
                                                child: Text(
                                                  '${ev['locationLabel'] ?? 'Stop'} · ${ev['routeName'] ?? ''}',
                                                  style: const TextStyle(
                                                    fontSize: 12,
                                                    color: ParentTheme
                                                        .textSecondary,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                          const SizedBox(height: 3),
                                          Text(
                                            '${ev['driverName'] ?? 'Auto Driver'} · ID ${ev['studentIdCardCode'] ?? ''}',
                                            style: const TextStyle(
                                              fontSize: 11,
                                              color: ParentTheme.textMuted,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
          ),
        ),
      ],
    );
  }
}
