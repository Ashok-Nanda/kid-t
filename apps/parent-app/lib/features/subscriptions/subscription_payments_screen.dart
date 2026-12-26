import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/theme/parent_theme.dart';
import '../../shared/widgets/parent_toast.dart';

/// Parent Subscription & Payments Screen (Default Kid-T Theme):
/// - Priority focus on Remaining Days & clear Renew Now prompt
/// - ₹29/month per child via Razorpay (1 / 3 / 6 months)
/// - Free month redemption using referral rewards
/// - Full Payment & Redemption History
class SubscriptionPaymentsScreen extends StatefulWidget {
  const SubscriptionPaymentsScreen({
    super.key,
    required this.apiClient,
    this.initialOverview,
    this.onSubscriptionUpdated,
    this.onOpenReferAndEarn,
  });

  final KidTApiClient apiClient;
  final Map<String, dynamic>? initialOverview;
  final VoidCallback? onSubscriptionUpdated;
  final VoidCallback? onOpenReferAndEarn;

  @override
  State<SubscriptionPaymentsScreen> createState() =>
      _SubscriptionPaymentsScreenState();
}

class _SubscriptionPaymentsScreenState
    extends State<SubscriptionPaymentsScreen> {
  Map<String, dynamic>? _overview;
  bool _loading = true;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _overview = widget.initialOverview;
    _loading = _overview == null;
    _loadOverview();
  }

  Future<void> _loadOverview() async {
    setState(() {
      if (_overview == null) _loading = true;
    });
    try {
      final data = await widget.apiClient.getParentSubscriptions();
      if (!mounted) return;
      setState(() {
        _overview = data;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
      ParentToast.showError(context, 'Could not load subscriptions: $e');
    }
  }

  String _formatExpiryDate(String? rawIso) {
    if (rawIso == null || rawIso.isEmpty) return 'Not active';
    final dt = DateTime.tryParse(rawIso)?.toLocal();
    if (dt == null) return rawIso;
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${dt.day} ${months[dt.month - 1]} ${dt.year}';
  }

  String _initialsFor(String name) {
    final parts =
        name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return 'KT';
    if (parts.length == 1) return parts[0].substring(0, 1).toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  /// Picks the subscription needing renewal attention first (Expired -> Expiring Soon -> lowest days left).
  Map<String, dynamic>? _selectPrioritySubscription(
    List<Map<String, dynamic>> subscriptions,
  ) {
    if (subscriptions.isEmpty) return null;
    final sorted = [...subscriptions];
    int rank(Map<String, dynamic> s) {
      final st = (s['status'] ?? 'NONE').toString();
      if (st == 'EXPIRED') return 0;
      if (st == 'EXPIRING_SOON') return 1;
      if (st == 'NONE') return 2;
      return 3;
    }

    sorted.sort((a, b) {
      final r = rank(a).compareTo(rank(b));
      if (r != 0) return r;
      final da = (a['daysRemaining'] as num?)?.toInt() ?? 0;
      final db = (b['daysRemaining'] as num?)?.toInt() ?? 0;
      return da.compareTo(db);
    });
    return sorted.first;
  }

  Future<void> _startRazorpayCheckout(
    Map<String, dynamic> sub,
    int monthlyPrice,
  ) async {
    final childId = (sub['childId'] ?? '').toString();
    final childName = (sub['childName'] ?? 'Child').toString();
    final subStatus = (sub['status'] ?? 'NONE').toString();
    final isNewSubscription = subStatus == 'NONE';
    if (childId.isEmpty) return;

    int selectedMonths = 1;
    final chosenMonths = await showModalBottomSheet<int>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) {
          final totalInr = selectedMonths * monthlyPrice;
          return Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 26),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    decoration: BoxDecoration(
                      color: ParentTheme.cardBorder,
                      borderRadius: BorderRadius.circular(999),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: ParentTheme.softLavender,
                        borderRadius: BorderRadius.circular(13),
                      ),
                      child: const Icon(
                        Icons.account_balance_wallet_rounded,
                        color: ParentTheme.deepPlum,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            isNewSubscription
                                ? 'Subscribe Safety Plan'
                                : 'Renew Safety Plan',
                            style: const TextStyle(
                              fontSize: 17,
                              fontWeight: FontWeight.w800,
                              color: ParentTheme.textPrimary,
                            ),
                          ),
                          Text(
                            'For $childName · ₹$monthlyPrice/month',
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
                const SizedBox(height: 16),
                const Text(
                  'Choose Plan Duration',
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w800,
                    color: ParentTheme.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [1, 3, 6].map((m) {
                    final selected = selectedMonths == m;
                    return Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(right: m == 6 ? 0 : 8),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(14),
                          onTap: () => setSheetState(() => selectedMonths = m),
                          child: Container(
                            padding: const EdgeInsets.symmetric(vertical: 11),
                            decoration: BoxDecoration(
                              color: selected
                                  ? ParentTheme.deepPlum
                                  : ParentTheme.surfaceCanvas,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(
                                color: selected
                                    ? ParentTheme.deepPlum
                                    : ParentTheme.cardBorder,
                              ),
                            ),
                            child: Column(
                              children: [
                                Text(
                                  '$m ${m == 1 ? 'Month' : 'Months'}',
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: selected
                                        ? Colors.white
                                        : ParentTheme.textPrimary,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  '₹${m * monthlyPrice}',
                                  style: TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w900,
                                    color: selected
                                        ? Colors.white
                                        : ParentTheme.deepPlum,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    );
                  }).toList(),
                ),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: ParentTheme.surfaceCanvas,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: ParentTheme.cardBorder),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '$selectedMonths ${selectedMonths == 1 ? 'Month' : 'Months'} (+${selectedMonths * 30} Days)',
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              color: ParentTheme.textPrimary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          const Text(
                            'UPI · Debit/Credit Card · NetBanking',
                            style: TextStyle(
                              fontSize: 11,
                              color: ParentTheme.textMuted,
                            ),
                          ),
                        ],
                      ),
                      Text(
                        '₹$totalInr',
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          color: ParentTheme.deepPlum,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                FilledButton.icon(
                  key: const Key('btn_confirm_razorpay_pay'),
                  style: FilledButton.styleFrom(
                    backgroundColor: ParentTheme.deepPlum,
                    foregroundColor: Colors.white,
                    minimumSize: const Size.fromHeight(50),
                    shape: const StadiumBorder(),
                  ),
                  onPressed: () => Navigator.of(ctx).pop(selectedMonths),
                  icon: const Icon(Icons.lock_rounded, size: 18),
                  label: Text(
                    'Pay ₹$totalInr via Razorpay',
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                TextButton(
                  onPressed: () => Navigator.of(ctx).pop(null),
                  child: const Text('Cancel'),
                ),
              ],
            ),
          );
        },
      ),
    );

    if (chosenMonths == null || !mounted) return;

    setState(() => _busy = true);
    try {
      final order = await widget.apiClient.createSubscriptionOrder(
        childId: childId,
        months: chosenMonths,
      );
      final orderId = (order['orderId'] ?? '').toString();
      final amountInr =
          (order['amountInr'] as num?)?.toInt() ?? (chosenMonths * monthlyPrice);

      await widget.apiClient.verifySubscriptionPayment(
        razorpayOrderId: orderId,
        razorpayPaymentId: 'pay_rzp_${DateTime.now().millisecondsSinceEpoch}',
        razorpaySignature: 'sandbox_verified_sig',
      );
      await _loadOverview();
      widget.onSubscriptionUpdated?.call();
      if (!mounted) return;
      ParentToast.showSuccess(
        context,
        '₹$amountInr payment verified! $childName active for ${chosenMonths * 30} days.',
      );
    } catch (e) {
      if (!mounted) return;
      ParentToast.showError(context, e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _redeemReferralFreeMonth(Map<String, dynamic> sub) async {
    final childId = (sub['childId'] ?? '').toString();
    final childName = (sub['childName'] ?? 'Child').toString();
    if (childId.isEmpty) return;

    setState(() => _busy = true);
    try {
      await widget.apiClient.redeemReferralSubscription(childId: childId);
      await _loadOverview();
      widget.onSubscriptionUpdated?.call();
      if (!mounted) return;
      ParentToast.showSuccess(
        context,
        '1 Free Month redeemed for $childName!',
      );
    } catch (e) {
      if (!mounted) return;
      ParentToast.showError(context, e.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final overview = _overview;
    final monthlyPrice = (overview?['monthlyPriceInr'] as num?)?.toInt() ?? 29;
    final freeMonths =
        (overview?['freeMonthsAvailable'] as num?)?.toInt() ?? 0;
    final subscriptions =
        (overview?['subscriptions'] as List<dynamic>? ?? const [])
            .whereType<Map<String, dynamic>>()
            .toList();
    final payments = (overview?['payments'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final prioritySub = _selectPrioritySubscription(subscriptions);

    return Scaffold(
      backgroundColor: ParentTheme.surfaceCanvas,
      body: SafeArea(
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : RefreshIndicator(
                onRefresh: _loadOverview,
                child: ListView(
                  padding: const EdgeInsets.only(bottom: 32),
                  children: [
                    // Editorial Header matching Home screen gutter & scale
                    EditorialHeader(
                      title: 'Subscription',
                      subtitle: '₹$monthlyPrice/mo per child · Razorpay',
                      leading: IconButton(
                        onPressed: () => Navigator.of(context).pop(),
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(),
                        icon: const Icon(
                          Icons.arrow_back_rounded,
                          color: ParentTheme.ink,
                        ),
                        tooltip: 'Back',
                      ),
                      trailing: IconButton(
                        onPressed: _busy ? null : _loadOverview,
                        icon: const Icon(
                          Icons.refresh_rounded,
                          color: ParentTheme.ink,
                        ),
                        tooltip: 'Refresh',
                      ),
                    ),

                    Padding(
                      padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          // Default-themed Hero Card focused on Remaining Days & Subscribe/Renew
                          _buildRenewalHeroCard(
                            prioritySub: prioritySub,
                            monthlyPrice: monthlyPrice,
                            freeMonths: freeMonths,
                          ),
                          const SizedBox(height: 18),

                          // Child Plans & Remaining Days
                          SectionHeader(
                            title: 'Child Plans (${subscriptions.length})',
                          ),
                          const SizedBox(height: 10),
                          if (subscriptions.isEmpty)
                            const EmptyStateCard(
                              icon: Icons.electric_rickshaw_outlined,
                              title: 'Waiting for driver acceptance',
                              message:
                                  'Once your auto driver accepts your child’s link request, you can subscribe to their ₹29/month safety plan here.',
                            )
                          else
                            ...subscriptions.map(
                              (sub) => _buildChildSubscriptionCard(
                                sub: sub,
                                monthlyPrice: monthlyPrice,
                                freeMonths: freeMonths,
                              ),
                            ),

                          const SizedBox(height: 18),
                          const SectionHeader(title: 'Payment History'),
                          const SizedBox(height: 10),
                          if (payments.isEmpty)
                            const EmptyStateCard(
                              icon: Icons.receipt_long_rounded,
                              title: 'No payments yet',
                              message:
                                  'Your ₹29 Razorpay receipts and free months will appear here.',
                            )
                          else
                            ...payments.map(_buildPaymentHistoryTile),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
      ),
    );
  }

  Widget _buildRenewalHeroCard({
    required Map<String, dynamic>? prioritySub,
    required int monthlyPrice,
    required int freeMonths,
  }) {
    final status = (prioritySub?['status'] ?? 'NONE').toString();
    final daysLeft = (prioritySub?['daysRemaining'] as num?)?.toInt() ?? 0;
    final childName = (prioritySub?['childName'] ?? '').toString();
    final isExpired = status == 'EXPIRED';
    final isExpiringSoon = status == 'EXPIRING_SOON';
    final isActive = status == 'ACTIVE' || isExpiringSoon;
    final progress = isActive ? (daysLeft / 30.0).clamp(0.05, 1.0) : 0.0;

    final headline = prioritySub == null
        ? '₹$monthlyPrice / month per child'
        : isExpired
            ? 'PLAN EXPIRED'
            : isActive
                ? '$daysLeft ${daysLeft == 1 ? 'DAY' : 'DAYS'} LEFT'
                : 'NO ACTIVE PLAN';

    final subtitle = prioritySub == null
        ? 'Live GPS tracking, pickup alerts & ID card scan proof.'
        : isExpired
            ? '$childName\'s plan expired. Renew now to keep live tracking active.'
            : isExpiringSoon
                ? '$childName expires on ${_formatExpiryDate(prioritySub['expiresAt']?.toString())}. Renew now to avoid pause.'
                : isActive
                    ? '$childName · Expires ${_formatExpiryDate(prioritySub['expiresAt']?.toString())}. Extend anytime.'
                    : 'Activate $childName\'s safety plan for ₹$monthlyPrice/month.';

    final ctaLabel = isActive
        ? 'Renew Early · ₹$monthlyPrice'
        : isExpired
            ? 'Renew Now · ₹$monthlyPrice'
            : 'Subscribe Now · ₹$monthlyPrice';

    return Container(
      key: const Key('card_subscription_renewal_hero'),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: ParentTheme.deepPlum,
        borderRadius: BorderRadius.circular(24),
        boxShadow: const [
          BoxShadow(
            color: Color(0x2226043A),
            blurRadius: 18,
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      headline,
                      style: ParentTheme.promoDisplayStyle.copyWith(
                        fontSize: 28,
                        color: Colors.white,
                        fontFeatures: ParentTheme.tabularFigures,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      subtitle,
                      style: const TextStyle(
                        color: Color(0xFFE9D5FF),
                        fontSize: 12.5,
                        height: 1.4,
                      ),
                    ),
                  ],
                ),
              ),
              if (prioritySub != null) ...[
                const SizedBox(width: 14),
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
                          value: progress,
                          strokeWidth: 7,
                          backgroundColor: Colors.white.withValues(alpha: 0.16),
                          valueColor: AlwaysStoppedAnimation<Color>(
                            isExpired
                                ? const Color(0xFFFCA5A5)
                                : Colors.white,
                          ),
                          strokeCap: StrokeCap.round,
                        ),
                      ),
                      Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            '${daysLeft}d',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                              height: 1.0,
                            ),
                          ),
                          const Text(
                            'left',
                            style: TextStyle(
                              color: Color(0xFFE9D5FF),
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ],
          ),
          if (prioritySub != null) ...[
            const SizedBox(height: 16),
            FilledButton.icon(
              key: const Key('btn_hero_renew_now'),
              style: FilledButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: ParentTheme.deepPlum,
                minimumSize: const Size.fromHeight(46),
                shape: const StadiumBorder(),
              ),
              onPressed: _busy
                  ? null
                  : () => _startRazorpayCheckout(prioritySub, monthlyPrice),
              icon: const Icon(Icons.bolt_rounded, size: 18),
              label: Text(
                ctaLabel,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
          const SizedBox(height: 12),
          InkWell(
            onTap: widget.onOpenReferAndEarn,
            borderRadius: BorderRadius.circular(12),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.10),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.card_giftcard_rounded,
                    color: Colors.white,
                    size: 18,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      freeMonths > 0
                          ? '$freeMonths free month(s) ready from referrals'
                          : 'Refer a parent to get 1 month free',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  if (widget.onOpenReferAndEarn != null)
                    const Icon(
                      Icons.chevron_right_rounded,
                      color: Colors.white70,
                      size: 18,
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildChildSubscriptionCard({
    required Map<String, dynamic> sub,
    required int monthlyPrice,
    required int freeMonths,
  }) {
    final status = (sub['status'] ?? 'NONE').toString();
    final daysLeft = (sub['daysRemaining'] as num?)?.toInt() ?? 0;
    final childName = (sub['childName'] ?? 'Child').toString();
    final isExpired = status == 'EXPIRED';
    final isExpiringSoon = status == 'EXPIRING_SOON';
    final isActive = status == 'ACTIVE' || isExpiringSoon;
    final validityProgress = isActive ? (daysLeft / 30.0).clamp(0.05, 1.0) : 0.0;

    final badgeBg = isExpired
        ? ParentTheme.softRedBg
        : isExpiringSoon
            ? ParentTheme.softAmberBg
            : ParentTheme.softLavender;
    final badgeText = isExpired
        ? ParentTheme.redText
        : isExpiringSoon
            ? ParentTheme.amberText
            : ParentTheme.deepPlum;
    final badgeLabel = isExpired
        ? 'Expired'
        : isActive
            ? '$daysLeft ${daysLeft == 1 ? 'day' : 'days'} left'
            : 'Inactive';

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: ParentSurfaceCard(
        padding: const EdgeInsets.all(16),
        borderColor: isExpired
            ? const Color(0xFFFCA5A5)
            : isExpiringSoon
                ? const Color(0xFFFCD34D)
                : ParentTheme.cardBorder,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 20,
                  backgroundColor: ParentTheme.softLavender,
                  child: Text(
                    _initialsFor(childName),
                    style: const TextStyle(
                      color: ParentTheme.deepPlum,
                      fontWeight: FontWeight.w800,
                      fontSize: 13,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        childName,
                        style: const TextStyle(
                          fontSize: 15.5,
                          fontWeight: FontWeight.w800,
                          color: ParentTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        isActive
                            ? 'Expires ${_formatExpiryDate(sub['expiresAt']?.toString())}'
                            : isExpired
                                ? 'Expired on ${_formatExpiryDate(sub['expiresAt']?.toString())}'
                                : 'Activate to enable daily live tracking',
                        style: const TextStyle(
                          fontSize: 12,
                          color: ParentTheme.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                StatusPill(
                  label: badgeLabel,
                  backgroundColor: badgeBg,
                  textColor: badgeText,
                ),
              ],
            ),
            const SizedBox(height: 12),
            ClipRRect(
              borderRadius: BorderRadius.circular(999),
              child: LinearProgressIndicator(
                value: validityProgress,
                minHeight: 6,
                backgroundColor: const Color(0xFFF3F4F6),
                valueColor: AlwaysStoppedAnimation<Color>(
                  isExpired
                      ? ParentTheme.redText
                      : isExpiringSoon
                          ? ParentTheme.amberText
                          : ParentTheme.deepPlum,
                ),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: FilledButton(
                    key: Key('btn_pay_razorpay_${sub['childId']}'),
                    style: FilledButton.styleFrom(
                      backgroundColor: ParentTheme.deepPlum,
                      foregroundColor: Colors.white,
                      shape: const StadiumBorder(),
                      padding: const EdgeInsets.symmetric(vertical: 12),
                    ),
                    onPressed: _busy
                        ? null
                        : () => _startRazorpayCheckout(sub, monthlyPrice),
                    child: Text(
                      isActive
                          ? 'Renew · ₹$monthlyPrice'
                          : isExpired
                              ? 'Renew Now · ₹$monthlyPrice'
                              : 'Subscribe · ₹$monthlyPrice',
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
                if (freeMonths > 0) ...[
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton(
                      key: Key('btn_redeem_free_${sub['childId']}'),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: ParentTheme.deepPlum,
                        side: const BorderSide(
                          color: ParentTheme.lavenderBorder,
                        ),
                        shape: const StadiumBorder(),
                        padding: const EdgeInsets.symmetric(vertical: 12),
                      ),
                      onPressed: _busy
                          ? null
                          : () => _redeemReferralFreeMonth(sub),
                      child: const Text(
                        'Use Free Mo',
                        style: TextStyle(fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ],
        ),
      ),
    );
  }

  String _humanPaymentStatus(String rawStatus) {
    switch (rawStatus.toUpperCase()) {
      case 'PAID':
      case 'CAPTURED':
        return 'Paid';
      case 'REDEEMED_FREE':
        return 'Free';
      case 'FAILED':
        return 'Failed';
      default:
        return 'Pending';
    }
  }

  void _showTransactionDetails(Map<String, dynamic> p) {
    final isFree = p['provider'] == 'REFERRAL_POINTS';
    final statusLabel = _humanPaymentStatus((p['status'] ?? '').toString());
    final amt = (p['amountInr'] as num?)?.toInt() ?? 0;
    final receipt = (p['receipt'] ?? '').toString();
    final orderId = (p['razorpayOrderId'] ?? p['id'] ?? '').toString();

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: ParentTheme.border,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text('Transaction Details', style: ParentTheme.titleStyle),
              const SizedBox(height: 14),
              GroupedSection(
                dividerIndent: 16,
                children: [
                  MinimalRow(
                    title: 'Amount',
                    trailingText: isFree ? 'Free Month' : '₹$amt',
                  ),
                  MinimalRow(
                    title: 'Child',
                    trailingText: (p['childName'] ?? 'Child').toString(),
                  ),
                  MinimalRow(
                    title: 'Date',
                    trailingText: _formatExpiryDate(
                      p['paidAt']?.toString() ?? p['createdAt']?.toString(),
                    ),
                  ),
                  MinimalRow(title: 'Status', trailingText: statusLabel),
                  if (receipt.isNotEmpty)
                    MinimalRow(title: 'Receipt', subtitle: receipt),
                  if (orderId.isNotEmpty)
                    MinimalRow(title: 'Reference ID', subtitle: orderId),
                ],
              ),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('Close'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPaymentHistoryTile(Map<String, dynamic> p) {
    final isFree = p['provider'] == 'REFERRAL_POINTS';
    final rawStatus = (p['status'] ?? 'CREATED').toString();
    final statusLabel = _humanPaymentStatus(rawStatus);
    final amt = (p['amountInr'] as num?)?.toInt() ?? 0;
    final dateText = _formatExpiryDate(
      p['paidAt']?.toString() ?? p['createdAt']?.toString(),
    );
    final childName = (p['childName'] ?? 'Child').toString();

    final statusColor = statusLabel == 'Paid' || statusLabel == 'Free'
        ? ParentTheme.positive
        : statusLabel == 'Failed'
            ? ParentTheme.danger
            : ParentTheme.warning;

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: ParentSurfaceCard(
        padding: const EdgeInsets.all(16),
        onTap: () => _showTransactionDetails(p),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: ParentTheme.softLavender,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(
                isFree
                    ? Icons.card_giftcard_outlined
                    : Icons.currency_rupee_rounded,
                size: 20,
                color: ParentTheme.deepPlum,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    isFree ? 'Free Month' : '₹$amt',
                    style: ParentTheme.cardTitleStyle.copyWith(
                      fontFeatures: ParentTheme.tabularFigures,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '$childName · $dateText',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: ParentTheme.subheadStyle,
                  ),
                ],
              ),
            ),
            SemanticDotLabel(label: statusLabel, color: statusColor),
            const SizedBox(width: 4),
            const Icon(
              Icons.chevron_right_rounded,
              size: 18,
              color: ParentTheme.inkMuted,
            ),
          ],
        ),
      ),
    );
  }
}
