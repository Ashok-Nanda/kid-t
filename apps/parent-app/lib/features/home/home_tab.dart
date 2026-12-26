import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/services/attention_sound_service.dart';
import '../../core/theme/parent_theme.dart';
import '../../shared/widgets/confirmation_alert_dialog.dart';
import '../referrals/referral_share_sheet.dart';
import '../track/widgets/stop_arrival_countdown_card.dart';

/// Minimal, high-clarity Parent App Home Screen:
/// 1. Clean Header (Parent name + accessible Notifications bell)
/// 2. Dynamic Continue Setup Card (or active journey / countdown when relevant)
/// 3. Four Quick Actions (Trips, Add Child, Payments, Referral)
/// 4. High-Priority Referral Promotion Card ("1 MONTH FREE!" + Share Your Link)
class ParentHomeTab extends StatelessWidget {
  const ParentHomeTab({
    super.key,
    required this.isDemoMode,
    required this.displayParentName,
    required this.children,
    required this.selectedChildId,
    required this.rosterLinks,
    required this.selectedChildRosterLink,
    required this.pendingConfirmations,
    required this.activeDemoRide,
    required this.activeJourney,
    required this.freshness,
    required this.liveRecurringTrack,
    required this.referralSummary,
    required this.unreadNotifCount,
    required this.onSelectChild,
    required this.onSelectTab,
    required this.onOpenReferAndEarn,
    required this.onOpenAlerts,
    required this.onOpenBookRide,
    required this.onOpenMyChildren,
    required this.onOpenRideHistory,
    required this.onRespondConfirmation,
    this.onOpenAddChild,
    this.onOpenAttachDriver,
    this.onOpenAssignStops,
    this.subscriptionOverview,
    this.onOpenSubscriptions,
  });

  final bool isDemoMode;
  final String displayParentName;
  final List<ParentChildProfile> children;
  final String? selectedChildId;
  final List<Map<String, dynamic>> rosterLinks;
  final Map<String, dynamic>? selectedChildRosterLink;
  final List<Map<String, dynamic>> pendingConfirmations;
  final ParentRideRecord? activeDemoRide;
  final ParentActiveJourneyView? activeJourney;
  final LocationFreshness freshness;
  final Map<String, dynamic>? liveRecurringTrack;
  final ParentReferralSummary referralSummary;
  final int unreadNotifCount;
  final ValueChanged<String> onSelectChild;
  final ValueChanged<int> onSelectTab;
  final VoidCallback onOpenReferAndEarn;
  final VoidCallback onOpenAlerts;
  final VoidCallback onOpenBookRide;
  final VoidCallback onOpenMyChildren;
  final VoidCallback onOpenRideHistory;
  final Future<void> Function(String requestId, String status)
      onRespondConfirmation;
  final VoidCallback? onOpenAddChild;
  final VoidCallback? onOpenAttachDriver;
  final VoidCallback? onOpenAssignStops;
  final Map<String, dynamic>? subscriptionOverview;
  final VoidCallback? onOpenSubscriptions;

  @override
  Widget build(BuildContext context) {
    final trimmedName = displayParentName.trim();
    final hasCustomParentName = trimmedName.isNotEmpty &&
        !RegExp(r'^parent(\s+\d+)?$', caseSensitive: false)
            .hasMatch(trimmedName);
    final headerTitle = hasCustomParentName ? trimmedName : 'Kid-T';
    final selectedLink = selectedChildRosterLink;
    final hasAttachedDriver = selectedLink != null;
    final recurringActive =
        !isDemoMode && liveRecurringTrack?['status'] == 'ACTIVE';
    final liveEtaSec =
        (liveRecurringTrack?['etaSecondsToNextStop'] as num?)?.toInt();
    final showHomeCountdown =
        (isDemoMode && activeDemoRide?.stage == RideStage.driverEnRoute) ||
            (recurringActive &&
                (liveRecurringTrack?['countdownActive'] == true ||
                    (liveEtaSec != null && liveEtaSec <= 120)));
    final linkAccepted = selectedLink?['status'] == 'ACCEPTED';
    final stopsAssigned = selectedLink?['routeId'] != null &&
        selectedLink?['pickupStopId'] != null &&
        selectedLink?['dropStopId'] != null;
    final addChildAction = onOpenAddChild ?? onOpenMyChildren;
    final attachDriverAction = onOpenAttachDriver ?? onOpenBookRide;
    final assignStopsAction = onOpenAssignStops ?? onOpenBookRide;

    final activeChild = children.isEmpty
        ? null
        : children.firstWhere(
            (c) => c.id == selectedChildId,
            orElse: () => children.first,
          );

    return ListView(
      padding: const EdgeInsets.only(bottom: 32),
      children: [
        // 1. Clean Minimal Header (Parent Name + Accessible Notifications)
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 8),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Expanded(
                child: Text(
                  headerTitle,
                  key: const Key('home_header_title'),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: ParentTheme.displayStyle,
                ),
              ),
              const SizedBox(width: 12),
              Semantics(
                button: true,
                label: unreadNotifCount > 0
                    ? 'Notifications, $unreadNotifCount unread'
                    : 'Notifications',
                child: Material(
                  color: ParentTheme.surface,
                  shape: const CircleBorder(),
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: onOpenAlerts,
                    child: Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(color: ParentTheme.border),
                      ),
                      child: Center(
                        child: Badge(
                          isLabelVisible: unreadNotifCount > 0,
                          backgroundColor: ParentTheme.danger,
                          label: Text('$unreadNotifCount'),
                          child: const Icon(
                            Icons.notifications_none_rounded,
                            color: ParentTheme.ink,
                            size: 22,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),

        // Show compact child switcher ONLY when parent has multiple children
        if (children.length > 1)
          SizedBox(
            height: 42,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 20),
              children: children.map((c) {
                final selected = c.id == activeChild?.id;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: Semantics(
                    button: true,
                    selected: selected,
                    label: selected
                        ? '${c.fullName}, selected child'
                        : 'Switch to ${c.fullName}',
                    child: Material(
                      color:
                          selected ? ParentTheme.deepPlum : ParentTheme.surface,
                      borderRadius: BorderRadius.circular(999),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(999),
                        onTap: () => onSelectChild(c.id),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 9,
                          ),
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(999),
                            border: selected
                                ? null
                                : Border.all(color: ParentTheme.border),
                          ),
                          child: Text(
                            c.fullName,
                            style: TextStyle(
                              fontSize: 13.5,
                              fontWeight: FontWeight.w700,
                              color: selected ? Colors.white : ParentTheme.ink,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),

        Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Urgent Manual Confirmation Alerts (safety-critical)
              if (pendingConfirmations.isNotEmpty) ...[
                ...pendingConfirmations.map(
                  (req) => _buildPendingConfirmationCard(context, req),
                ),
              ],

              // 7-Day Subscription Expiry Reminder (shown when <= 7 days left or expired)
              if (!isDemoMode &&
                  onOpenSubscriptions != null &&
                  _urgentExpiringSub != null) ...[
                _buildSevenDayExpiryBanner(_urgentExpiringSub!),
                const SizedBox(height: 16),
              ],

              // 2-Minute Arrival Countdown (shown only when driver is arriving)
              if (showHomeCountdown) ...[
                StopArrivalCountdownCard(
                  pickupLabel: isDemoMode
                      ? (activeDemoRide?.pickupLabel ??
                          'Authorized Pickup Stop')
                      : 'Authorized Pickup Stop',
                  speedKmh: isDemoMode
                      ? (activeDemoRide?.speedKmh ?? 32)
                      : ((liveRecurringTrack?['speedKmh'] as num?)?.round() ??
                          0),
                  isDemoMode: isDemoMode,
                  initialSeconds: isDemoMode ? 118 : (liveEtaSec ?? 118),
                  onTap: () => onSelectTab(2),
                ),
                const SizedBox(height: 16),
              ],

              // 2. Dynamic Continue Setup Card (or relevant live/scheduled journey)
              if (!isDemoMode && children.isEmpty)
                _buildContinueSetupCard(
                  cardKey: const Key('banner_home_step_add_child'),
                  percent: 0,
                  stepLabel: 'Step 1 of 3',
                  title: 'Add Your Child',
                  subtitle: 'Create a child profile to start daily tracking.',
                  ctaLabel: 'Continue',
                  onContinue: addChildAction,
                )
              else if (!isDemoMode && (!hasAttachedDriver || !stopsAssigned))
                _buildContinueSetupCard(
                  cardKey: !hasAttachedDriver
                      ? const Key('banner_home_step_attach_driver')
                      : const Key('banner_home_step_assign_stops'),
                  percent: !hasAttachedDriver ? 33 : 67,
                  stepLabel: !hasAttachedDriver ? 'Step 2 of 3' : 'Step 3 of 3',
                  title: activeChild!.fullName,
                  subtitle: !hasAttachedDriver
                      ? 'Next: Attach Auto Driver'
                      : 'Next: Assign Route & Stops',
                  ctaLabel: 'Continue',
                  onContinue: !hasAttachedDriver
                      ? attachDriverAction
                      : assignStopsAction,
                )
              else if (isDemoMode && activeDemoRide != null)
                _buildDemoLiveRideCard(activeDemoRide!)
              else if (!isDemoMode && activeJourney?.journey != null)
                JourneyStatusCard(
                  journey: activeJourney!.journey!,
                  freshness: freshness,
                  lastLocationAt: activeJourney!.location?.recordedAt,
                )
              else if (recurringActive)
                _buildLiveRecurringRideCard(liveRecurringTrack!, selectedLink)
              else if (!isDemoMode && hasAttachedDriver && stopsAssigned)
                _buildScheduledRideCard(
                  linkAccepted: linkAccepted,
                  driverName:
                      selectedLink['driverName']?.toString() ?? 'Auto Driver',
                  childName: activeChild?.fullName ?? 'Your child',
                ),

              const SizedBox(height: 24),

              // 3. Quick Actions — Exactly Four Primary Shortcuts
              const SectionHeader(title: 'Quick Actions'),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: _quickActionTile(
                      key: const Key('quick_action_trips'),
                      icon: Icons.directions_car_outlined,
                      label: 'Trips',
                      onTap: onOpenRideHistory,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _quickActionTile(
                      key: const Key('btn_home_add_child_plus'),
                      icon: Icons.child_care_outlined,
                      label: 'Child',
                      onTap: onOpenMyChildren,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _quickActionTile(
                      key: const Key('quick_action_payments'),
                      icon: Icons.account_balance_wallet_outlined,
                      label: 'Payments',
                      onTap: onOpenSubscriptions ?? onOpenReferAndEarn,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _quickActionTile(
                      key: const Key('quick_action_referral'),
                      icon: Icons.card_giftcard_outlined,
                      label: 'Referral',
                      onTap: onOpenReferAndEarn,
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 24),

              // 4. High-Priority Referral Promotion Card ("1 MONTH FREE!")
              _buildReferralPromoCard(context),
            ],
          ),
        ),
      ],
    );
  }

  /// Returns the most urgent child subscription that is expired or expiring within 7 days.
  Map<String, dynamic>? get _urgentExpiringSub {
    final subs =
        (subscriptionOverview?['subscriptions'] as List<dynamic>? ?? const [])
            .whereType<Map<String, dynamic>>()
            .where((s) {
      final st = (s['status'] ?? 'NONE').toString();
      final days = (s['daysRemaining'] as num?)?.toInt() ?? 0;
      if (st == 'EXPIRED') return true;
      if ((st == 'ACTIVE' || st == 'EXPIRING_SOON') && days <= 7) return true;
      return false;
    }).toList();
    if (subs.isEmpty) return null;
    subs.sort((a, b) {
      final sa = (a['status'] ?? '').toString() == 'EXPIRED' ? -1 : 0;
      final sb = (b['status'] ?? '').toString() == 'EXPIRED' ? -1 : 0;
      if (sa != sb) return sa.compareTo(sb);
      final da = (a['daysRemaining'] as num?)?.toInt() ?? 0;
      final db = (b['daysRemaining'] as num?)?.toInt() ?? 0;
      return da.compareTo(db);
    });
    return subs.first;
  }

  Widget _buildSevenDayExpiryBanner(Map<String, dynamic> sub) {
    final status = (sub['status'] ?? '').toString();
    final isExpired = status == 'EXPIRED';
    final daysLeft = (sub['daysRemaining'] as num?)?.toInt() ?? 0;
    final childName = (sub['childName'] ?? 'Your child').toString();
    final price = (subscriptionOverview?['monthlyPriceInr'] as num?)?.toInt() ?? 29;

    final badgeColor = isExpired ? ParentTheme.ink : ParentTheme.deepPlum;
    final bgColor = isExpired ? ParentTheme.surfaceMuted : ParentTheme.softLavender;
    final borderColor = isExpired ? ParentTheme.ink : ParentTheme.lavenderBorder;

    return Material(
      key: const Key('card_subscription_expiry_banner'),
      color: bgColor,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onOpenSubscriptions,
        borderRadius: BorderRadius.circular(18),
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: borderColor),
          ),
          child: Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(14),
                ),
                alignment: Alignment.center,
                child: Text(
                  isExpired ? '0d' : '${daysLeft}d',
                  key: const Key('home_expiry_days_remaining'),
                  style: TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                    color: badgeColor,
                    fontFeatures: ParentTheme.tabularFigures,
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isExpired
                          ? 'Plan Expired'
                          : '$daysLeft ${daysLeft == 1 ? 'Day' : 'Days'} Left',
                      style: TextStyle(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                        color: badgeColor,
                        fontFeatures: ParentTheme.tabularFigures,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      isExpired
                          ? '$childName’s plan expired. Renew now.'
                          : '$childName’s plan expires soon. Renew early.',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: ParentTheme.subheadStyle,
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: ParentTheme.deepPlum,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  'Renew ₹$price',
                  style: const TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                    fontFeatures: ParentTheme.tabularFigures,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// Dynamic Continue Setup Card: truthful progress ring on left, clear next
  /// step on right, and a single crisp Continue action.
  Widget _buildContinueSetupCard({
    required Key cardKey,
    required int percent,
    required String stepLabel,
    required String title,
    required String subtitle,
    required String ctaLabel,
    required VoidCallback onContinue,
  }) {
    final progress = (percent / 100.0).clamp(0.0, 1.0);
    return Material(
      key: cardKey,
      color: ParentTheme.surface,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        onTap: onContinue,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: ParentTheme.border),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  SizedBox(
                    width: 68,
                    height: 68,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        SizedBox(
                          width: 68,
                          height: 68,
                          child: CircularProgressIndicator(
                            value: progress == 0 ? 0.04 : progress,
                            strokeWidth: 7,
                            backgroundColor: ParentTheme.surfaceMuted,
                            valueColor: const AlwaysStoppedAnimation<Color>(
                              ParentTheme.positive,
                            ),
                            strokeCap: StrokeCap.round,
                          ),
                        ),
                        Text(
                          '$percent%',
                          key: const Key('profile_completion_percent'),
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                            color: ParentTheme.ink,
                            fontFeatures: ParentTheme.tabularFigures,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          stepLabel.toUpperCase(),
                          style: const TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.6,
                            color: ParentTheme.deepPlum,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: ParentTheme.headlineStyle.copyWith(
                            fontSize: 19,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          subtitle,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: ParentTheme.subheadStyle,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              FilledButton.icon(
                key: const Key('btn_profile_card_continue'),
                onPressed: onContinue,
                icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                label: Text(ctaLabel),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /// Compact, comfortable 4-column Quick Action tile (no unnecessary descriptions).
  Widget _quickActionTile({
    Key? key,
    required IconData icon,
    required String label,
    required VoidCallback onTap,
  }) {
    return Semantics(
      button: true,
      label: label,
      child: Material(
        key: key,
        color: ParentTheme.surface,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Container(
            constraints: const BoxConstraints(minHeight: 82),
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: ParentTheme.border),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: ParentTheme.softLavender,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(icon, size: 20, color: ParentTheme.deepPlum),
                ),
                const SizedBox(height: 8),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w700,
                    color: ParentTheme.ink,
                    letterSpacing: -0.1,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  /// High-Priority Referral Promotion Card:
  /// Strong "1 MONTH FREE!" focal headline, concise benefit text, prominent
  /// "Share Your Link" primary CTA reusing the canonical referral share flow.
  Widget _buildReferralPromoCard(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(22),
      child: Material(
        key: const Key('card_home_referral'),
        color: ParentTheme.deepPlum,
        child: InkWell(
          onTap: onOpenReferAndEarn,
          child: Stack(
            children: [
              Positioned(
                right: -18,
                top: -16,
                child: Icon(
                  Icons.card_giftcard_rounded,
                  size: 112,
                  color: Colors.white.withValues(alpha: 0.07),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(22),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.14),
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: const Text(
                            'REFERRAL OFFER',
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.7,
                              color: Colors.white,
                            ),
                          ),
                        ),
                        const Spacer(),
                        GestureDetector(
                          onTap: onOpenReferAndEarn,
                          child: const Text(
                            'Details →',
                            style: TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w700,
                              color: ParentTheme.autoYellow,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Text(
                      '1 MONTH FREE!',
                      key: const Key('home_referral_headline'),
                      style: ParentTheme.promoDisplayStyle.copyWith(
                        color: ParentTheme.autoYellow,
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Refer a friend. When they successfully subscribe, you get one month free.',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                        color: Color(0xFFE5E7EB),
                        height: 1.4,
                      ),
                    ),
                    const SizedBox(height: 18),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        key: const Key('btn_home_share_referral_link'),
                        style: FilledButton.styleFrom(
                          backgroundColor: ParentTheme.autoYellow,
                          foregroundColor: ParentTheme.ink,
                          minimumSize: const Size.fromHeight(48),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                        ),
                        onPressed: () => showParentReferralShareSheet(
                          context,
                          referralCode: referralSummary.referralCode,
                        ),
                        icon: const Icon(Icons.share_rounded, size: 18),
                        label: const Text(
                          'Share Your Link',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPendingConfirmationCard(
    BuildContext context,
    Map<String, dynamic> req,
  ) {
    final childName = (req['childName'] ?? 'Child').toString();
    final stopName = (req['stopName'] ?? 'Stop').toString();
    final eventType = (req['eventType'] ?? 'PICKUP').toString().toUpperCase();
    final isDrop = eventType == 'DROP';
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: ParentTheme.softRedBg,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: ParentTheme.danger, width: 1.4),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Icon(
                Icons.notifications_active_rounded,
                color: ParentTheme.danger,
                size: 20,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Your child ($childName) ${isDrop ? 'drop' : 'pickup'} — can you confirm?',
                  style: const TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 14,
                    color: ParentTheme.redText,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            'Requested at $stopName · Inspect on map to confirm.',
            style: const TextStyle(fontSize: 12.5, color: ParentTheme.redText),
          ),
          const SizedBox(height: 12),
          FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: ParentTheme.danger,
              foregroundColor: Colors.white,
            ),
            onPressed: () async {
              await AttentionSoundService.playAttentionAlert();
              if (!context.mounted) return;
              await showManualConfirmationDialog(
                context: context,
                request: req,
                onRespond: onRespondConfirmation,
              );
            },
            icon: const Icon(Icons.map_outlined, size: 18),
            label: const Text('Show Location on Map & Confirm'),
          ),
        ],
      ),
    );
  }

  Widget _buildScheduledRideCard({
    required bool linkAccepted,
    required String driverName,
    required String childName,
  }) {
    return ParentSurfaceCard(
      padding: const EdgeInsets.all(18),
      onTap: () => onSelectTab(2),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SemanticDotLabel(
                  label: linkAccepted ? 'Daily Auto Active' : 'Pending Driver',
                  color:
                      linkAccepted ? ParentTheme.positive : ParentTheme.warning,
                ),
                const SizedBox(height: 8),
                Text(
                  linkAccepted
                      ? 'Daily Auto Ride Scheduled'
                      : 'Waiting for Auto Driver Acceptance',
                  style: ParentTheme.titleStyle,
                ),
                const SizedBox(height: 3),
                Text(
                  linkAccepted
                      ? '$childName · $driverName'
                      : 'Request sent to $driverName',
                  style: ParentTheme.subheadStyle,
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          const Icon(
            Icons.chevron_right_rounded,
            color: ParentTheme.inkMuted,
          ),
        ],
      ),
    );
  }

  Widget _buildLiveRecurringRideCard(
    Map<String, dynamic> liveTrack,
    Map<String, dynamic>? link,
  ) {
    final directionLabel =
        liveTrack['direction'] == 'TO_HOME' ? 'Return Ride' : 'Morning Ride';
    final driverName = link?['driverName']?.toString() ?? 'Auto Driver';
    final speedKmh = (liveTrack['speedKmh'] as num?)?.round();

    return ParentSurfaceCard(
      padding: const EdgeInsets.all(18),
      borderColor: ParentTheme.deepPlum,
      borderWidth: 1.4,
      onTap: () => onSelectTab(2),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SemanticDotLabel(
                  label: 'Live Journey',
                  color: ParentTheme.positive,
                ),
                const SizedBox(height: 8),
                Text(directionLabel, style: ParentTheme.headlineStyle),
                const SizedBox(height: 3),
                Text(
                  '$driverName${speedKmh != null ? ' · $speedKmh km/h' : ''}',
                  style: ParentTheme.subheadStyle.copyWith(
                    fontFeatures: ParentTheme.tabularFigures,
                  ),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            decoration: BoxDecoration(
              color: ParentTheme.deepPlum,
              borderRadius: BorderRadius.circular(999),
            ),
            child: const Text(
              'Live Map',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w700,
                color: Colors.white,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDemoLiveRideCard(ParentRideRecord ride) {
    return ParentSurfaceCard(
      padding: const EdgeInsets.all(18),
      onTap: () => onSelectTab(2),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SemanticDotLabel(
                  label: 'Demo Ride Active',
                  color: ParentTheme.warning,
                ),
                const SizedBox(height: 6),
                Text(ride.stage.label, style: ParentTheme.titleStyle),
                const SizedBox(height: 2),
                Text(
                  '${ride.driver.name} · ${ride.speedKmh} km/h',
                  style: ParentTheme.subheadStyle.copyWith(
                    fontFeatures: ParentTheme.tabularFigures,
                  ),
                ),
              ],
            ),
          ),
          const Icon(
            Icons.chevron_right_rounded,
            color: ParentTheme.inkMuted,
          ),
        ],
      ),
    );
  }
}
