import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/theme/parent_theme.dart';
import 'referral_share_sheet.dart';

class ReferAndEarnScreen extends StatefulWidget {
  const ReferAndEarnScreen({
    super.key,
    required this.isDemoMode,
    required this.initialSummary,
    required this.onInviteParent,
    required this.onActivateSubscription,
    this.onOpenSubscriptions,
    this.showBackButton = true,
  });

  final bool isDemoMode;
  final ParentReferralSummary initialSummary;
  final Future<ParentReferralSummary> Function(String name, String contact)
      onInviteParent;
  final Future<ParentReferralSummary> Function(String referralId)
      onActivateSubscription;
  final VoidCallback? onOpenSubscriptions;
  final bool showBackButton;

  @override
  State<ReferAndEarnScreen> createState() => _ReferAndEarnScreenState();
}

class _ReferAndEarnScreenState extends State<ReferAndEarnScreen> {
  late ParentReferralSummary _summary;
  String? _activatingId;

  @override
  void initState() {
    super.initState();
    _summary = widget.initialSummary;
  }

  @override
  void didUpdateWidget(covariant ReferAndEarnScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialSummary != widget.initialSummary) {
      _summary = widget.initialSummary;
    }
  }

  Future<void> _shareReferralCode() async {
    await showParentReferralShareSheet(
      context,
      referralCode: _summary.referralCode,
    );
  }

  void _copyCodeOnly() {
    Clipboard.setData(ClipboardData(text: _summary.referralCode))
        .catchError((_) {});
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Referral code ${_summary.referralCode} copied.'),
      ),
    );
  }

  Future<void> _activateSubscription(ParentReferralRecord record) async {
    setState(() => _activatingId = record.id);
    try {
      final updated = await widget.onActivateSubscription(record.id);
      if (!mounted) return;
      setState(() => _summary = updated);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            '${record.referredName} subscribed! 1 free month added to your account.',
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not update subscription status: $e')),
      );
    } finally {
      if (mounted) setState(() => _activatingId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final ptsPerSub = _summary.pointsPerSubscription > 0
        ? _summary.pointsPerSubscription
        : 500;
    final freeMonthsEarned = _summary.pointsBalance ~/ ptsPerSub;
    const maxFreeMonthsCap = 6;
    final cappedMonths = freeMonthsEarned.clamp(0, maxFreeMonthsCap);

    return Scaffold(
      backgroundColor: ParentTheme.surfaceCanvas,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.only(bottom: 28),
          children: [
            // Editorial Header matching Home screen gutter & scale (zero green/gold)
            EditorialHeader(
              title: 'Refer & Earn',
              subtitle: 'Invite parents · Get free months',
              leading: widget.showBackButton
                  ? IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(),
                      icon: const Icon(
                        Icons.arrow_back_rounded,
                        color: ParentTheme.ink,
                      ),
                      tooltip: 'Back',
                    )
                  : null,
              trailing: GoldCoinPointsPill(
                points: _summary.pointsBalance,
                compact: true,
              ),
            ),

            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Reward Hero Card matching Home dark card proportions
                  Container(
                    padding: const EdgeInsets.all(18),
                    decoration: BoxDecoration(
                      color: const Color(0xFF16181C),
                      borderRadius: BorderRadius.circular(24),
                      boxShadow: const [
                        BoxShadow(
                          color: Color(0x180F172A),
                          blurRadius: 18,
                          offset: Offset(0, 8),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Expanded(
                              child: Text(
                                '1 FRIEND JOINS = 1 FREE MONTH',
                                style: TextStyle(
                                  fontSize: 19,
                                  fontWeight: FontWeight.w800,
                                  color: Colors.white,
                                  letterSpacing: -0.3,
                                ),
                              ),
                            ),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 9,
                                vertical: 4,
                              ),
                              decoration: BoxDecoration(
                                color: const Color(0xFF23262D),
                                borderRadius: BorderRadius.circular(999),
                                border: Border.all(
                                  color: const Color(0xFF34C77B)
                                      .withValues(alpha: 0.45),
                                ),
                              ),
                              child: Text(
                                '$cappedMonths/$maxFreeMonthsCap Free',
                                style: const TextStyle(
                                  fontSize: 11,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF34C77B),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Share your referral code with another parent. When they subscribe (₹29/mo), you earn $ptsPerSub pts (1 free month, up to $maxFreeMonthsCap months).',
                          style: const TextStyle(
                            fontSize: 12.5,
                            color: Color(0xFF9CA3AF),
                            height: 1.4,
                          ),
                        ),
                        const SizedBox(height: 14),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(999),
                          child: LinearProgressIndicator(
                            value: (cappedMonths / maxFreeMonthsCap)
                                .clamp(0.0, 1.0),
                            minHeight: 7,
                            backgroundColor: const Color(0xFF2B2F37),
                            valueColor: const AlwaysStoppedAnimation<Color>(
                              Color(0xFF34C77B),
                            ),
                          ),
                        ),
                        const SizedBox(height: 14),
                        Row(
                          children: [
                            _darkStatBox(
                              value: '$freeMonthsEarned',
                              label: 'Free Months',
                            ),
                            const SizedBox(width: 10),
                            _darkStatBox(
                              value: '${_summary.subscribedCount}',
                              label: 'Friends Joined',
                            ),
                            const SizedBox(width: 10),
                            _darkStatBox(
                              value: '${_summary.pendingCount}',
                              label: 'Waiting',
                            ),
                          ],
                        ),
                        if (freeMonthsEarned > 0 &&
                            widget.onOpenSubscriptions != null) ...[
                          const SizedBox(height: 14),
                          SizedBox(
                            width: double.infinity,
                            child: FilledButton.icon(
                              key: const Key('btn_referral_redeem_now'),
                              style: FilledButton.styleFrom(
                                backgroundColor: Colors.white,
                                foregroundColor: ParentTheme.ink,
                                shape: const StadiumBorder(),
                                padding:
                                    const EdgeInsets.symmetric(vertical: 12),
                              ),
                              onPressed: widget.onOpenSubscriptions,
                              icon: const Icon(
                                Icons.workspace_premium_rounded,
                                size: 18,
                              ),
                              label: Text(
                                'Redeem $freeMonthsEarned Free Month(s) in Payments →',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),

                  // Referral Code Card: Copy code (secondary) + Share link (primary)
                  ParentSurfaceCard(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'YOUR REFERRAL CODE',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                      letterSpacing: 0.6,
                                      color: ParentTheme.inkMuted,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    _summary.referralCode,
                                    style: ParentTheme.headlineStyle.copyWith(
                                      letterSpacing: 1.2,
                                      fontFeatures: ParentTheme.tabularFigures,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              key: const Key('btn_copy_referral_code'),
                              tooltip: 'Copy code',
                              onPressed: _copyCodeOnly,
                              style: IconButton.styleFrom(
                                backgroundColor: ParentTheme.surfaceMuted,
                                foregroundColor: ParentTheme.ink,
                              ),
                              icon: const Icon(Icons.copy_rounded, size: 19),
                            ),
                          ],
                        ),
                        const SizedBox(height: 14),
                        FilledButton.icon(
                          key: const Key('btn_share_referral_code'),
                          onPressed: _shareReferralCode,
                          icon: const Icon(Icons.share_rounded, size: 18),
                          label: const Text('Share Your Link'),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  // 3-Step Visual How It Works
                  const SectionHeader(title: 'How It Works'),
                  const SizedBox(height: 12),
                  GroupedSection(
                    dividerIndent: 52,
                    children: const [
                      MinimalRow(
                        icon: Icons.share_outlined,
                        title: '1. Share your link',
                        subtitle: 'Send your referral link to a parent',
                      ),
                      MinimalRow(
                        icon: Icons.person_add_alt_1_outlined,
                        title: '2. Friend subscribes',
                        subtitle: 'They sign up and activate a plan',
                      ),
                      MinimalRow(
                        icon: Icons.card_giftcard_outlined,
                        title: '3. Receive one free month',
                        subtitle: 'Credited automatically to your account',
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // Referral History
                  SectionHeader(
                    title: 'Your Referrals (${_summary.referrals.length})',
                  ),
                  const SizedBox(height: 12),
                  if (_summary.referrals.isEmpty)
                    const EmptyStateCard(
                      icon: Icons.card_giftcard_outlined,
                      title: 'No referrals yet',
                      message:
                          'Share your link above with a parent. Once they subscribe, your free month will appear here.',
                    )
                  else
                    ..._summary.referrals.map(_buildReferralTile),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _darkStatBox({required String value, required String label}) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
        decoration: BoxDecoration(
          color: const Color(0xFF23262D),
          borderRadius: BorderRadius.circular(14),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: const TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w800,
                color: Color(0xFF34C77B),
                fontFeatures: ParentTheme.tabularFigures,
              ),
            ),
            const SizedBox(height: 3),
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w500,
                color: Color(0xFFD1D5DB),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildReferralTile(ParentReferralRecord record) {
    final isSubscribed = record.status == ReferralStatus.subscribed;
    final isActivating = _activatingId == record.id;

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: ParentSurfaceCard(
        padding: const EdgeInsets.all(14),
        borderColor:
            isSubscribed ? ParentTheme.mintBorder : ParentTheme.cardBorder,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: isSubscribed
                        ? ParentTheme.mintCircleBg
                        : ParentTheme.softLavender,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    isSubscribed
                        ? Icons.verified_rounded
                        : Icons.hourglass_top_rounded,
                    color: isSubscribed
                        ? ParentTheme.vibrantMint
                        : ParentTheme.deepPlum,
                    size: 20,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        record.referredName,
                        style: const TextStyle(
                          fontSize: 14.5,
                          fontWeight: FontWeight.w800,
                          color: ParentTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        record.referredContactMasked,
                        style: const TextStyle(
                          fontSize: 12,
                          color: ParentTheme.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                StatusPill(
                  label: isSubscribed ? '1 Month Free' : 'Waiting',
                  backgroundColor: isSubscribed
                      ? ParentTheme.mintCircleBg
                      : ParentTheme.softAmberBg,
                  textColor: isSubscribed
                      ? ParentTheme.pillGreenText
                      : ParentTheme.amberText,
                ),
              ],
            ),
            if (!isSubscribed && widget.isDemoMode) ...[
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: FilledButton.tonalIcon(
                  onPressed:
                      isActivating ? null : () => _activateSubscription(record),
                  icon: isActivating
                      ? const SizedBox(
                          width: 15,
                          height: 15,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.bolt_rounded, size: 17),
                  label: const Text('Simulate Friend Subscribing'),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
