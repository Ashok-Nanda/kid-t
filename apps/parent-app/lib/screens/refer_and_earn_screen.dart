import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../models/parent_demo_models.dart';
import '../theme/parent_theme.dart';

class ReferAndEarnScreen extends StatefulWidget {
  const ReferAndEarnScreen({
    super.key,
    required this.isDemoMode,
    required this.initialSummary,
    required this.onInviteParent,
    required this.onActivateSubscription,
    this.showBackButton = true,
  });

  final bool isDemoMode;
  final ParentReferralSummary initialSummary;
  final Future<ParentReferralSummary> Function(String name, String contact)
      onInviteParent;
  final Future<ParentReferralSummary> Function(String referralId)
      onActivateSubscription;
  final bool showBackButton;

  @override
  State<ReferAndEarnScreen> createState() => _ReferAndEarnScreenState();
}

class _ReferAndEarnScreenState extends State<ReferAndEarnScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _contactController = TextEditingController();

  late ParentReferralSummary _summary;
  bool _submittingInvite = false;
  String? _activatingId;

  @override
  void initState() {
    super.initState();
    _summary = widget.initialSummary;
  }

  @override
  void dispose() {
    _nameController.dispose();
    _contactController.dispose();
    super.dispose();
  }

  Future<void> _copyCode() async {
    await Clipboard.setData(ClipboardData(text: _summary.referralCode));
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Referral code ${_summary.referralCode} copied!'),
      ),
    );
  }

  Future<void> _submitInvite() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _submittingInvite = true);
    try {
      final updated = await widget.onInviteParent(
        _nameController.text.trim(),
        _contactController.text.trim(),
      );
      if (!mounted) return;
      setState(() {
        _summary = updated;
        _nameController.clear();
        _contactController.clear();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Invite sent! Status: Waiting for Subscription (0 pts).',
          ),
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Could not send invite: $e')),
      );
    } finally {
      if (mounted) setState(() => _submittingInvite = false);
    }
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
            '${record.referredName} subscribed! +${_summary.pointsPerSubscription} Gold Coin points credited.',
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
    return Scaffold(
      backgroundColor: ParentTheme.surfaceCanvas,
      body: SafeArea(
        child: Column(
          children: [
            if (widget.isDemoMode) const SimulatedDemoBanner(),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.only(bottom: 28),
                children: [
                  _buildPlumHeader(),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _buildLavenderSummaryCard(),
                        const SizedBox(height: 14),
                        _buildReferralCodeCard(),
                        const SizedBox(height: 14),
                        _buildInviteFormCard(),
                        const SizedBox(height: 18),
                        SectionHeader(
                          title: 'Your Referrals (${_summary.referrals.length})',
                          trailing: StatusPill(
                            label: '${_summary.pendingCount} Waiting',
                            backgroundColor: ParentTheme.softLavender,
                            textColor: ParentTheme.deepPlum,
                          ),
                        ),
                        const SizedBox(height: 10),
                        if (_summary.referrals.isEmpty)
                          const EmptyStateCard(
                            icon: Icons.card_giftcard_rounded,
                            title: 'No referrals yet',
                            message:
                                'Invite a fellow parent above. Once they subscribe to Kid T private auto rides, you earn +500 Gold Coin points.',
                          )
                        else
                          ..._summary.referrals.map(_buildReferralTile),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPlumHeader() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(8, 10, 16, 20),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [ParentTheme.deepPlum, ParentTheme.deepPlumDark],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              if (widget.showBackButton)
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon:
                      const Icon(Icons.arrow_back_rounded, color: Colors.white),
                  tooltip: 'Back',
                )
              else
                const SizedBox(width: 12),
              const Expanded(
                child: Text(
                  'Refer & Earn',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 19,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                  ),
                ),
              ),
              GoldCoinPointsPill(points: _summary.pointsBalance),
            ],
          ),
          const SizedBox(height: 10),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10),
            child: Row(
              children: [
                Container(
                  width: 52,
                  height: 52,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [
                        ParentTheme.goldCoinLight,
                        ParentTheme.goldCoin,
                      ],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: Colors.white.withValues(alpha: 0.4),
                      width: 2,
                    ),
                  ),
                  child: const Icon(
                    Icons.monetization_on_rounded,
                    color: ParentTheme.deepPlum,
                    size: 30,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'GOLD COIN POINTS BALANCE',
                        style: TextStyle(
                          color: Color(0xFFE9D5FF),
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.7,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${_summary.pointsBalance} pts',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 26,
                          fontWeight: FontWeight.w900,
                          letterSpacing: -0.5,
                        ),
                      ),
                      Text(
                        widget.isDemoMode
                            ? 'Demo Rewards Mode · +${_summary.pointsPerSubscription} pts per subscribed parent'
                            : 'Live Rewards · +${_summary.pointsPerSubscription} pts per subscribed parent',
                        style: const TextStyle(
                          color: Color(0xFFD8B4FE),
                          fontSize: 11.5,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLavenderSummaryCard() {
    return ParentSurfaceCard(
      color: ParentTheme.softLavender,
      borderColor: ParentTheme.lavenderBorder,
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 36,
                height: 36,
                decoration: const BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.card_giftcard_rounded,
                  color: ParentTheme.deepPlum,
                  size: 20,
                ),
              ),
              const SizedBox(width: 10),
              const Expanded(
                child: Text(
                  'Earn +500 Points When Friends Subscribe',
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w800,
                    color: ParentTheme.deepPlum,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          const Text(
            'Invite another parent to Kid T verified private auto rides. Invites stay in "Waiting for Subscription (0 pts)" until your friend activates a subscription — then +500 Gold Coin points are credited automatically.',
            style: TextStyle(
              fontSize: 12.5,
              color: ParentTheme.textSecondary,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _statChip(
                label: 'Subscribed',
                value: '${_summary.subscribedCount}',
                bg: ParentTheme.mintCircleBg,
                fg: ParentTheme.pillGreenText,
              ),
              const SizedBox(width: 8),
              _statChip(
                label: 'Waiting',
                value: '${_summary.pendingCount}',
                bg: Colors.white,
                fg: ParentTheme.deepPlum,
              ),
              const SizedBox(width: 8),
              _statChip(
                label: 'Reward',
                value: '+${_summary.pointsPerSubscription} pts',
                bg: ParentTheme.softGoldBg,
                fg: ParentTheme.goldText,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _statChip({
    required String label,
    required String value,
    required Color bg,
    required Color fg,
  }) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          children: [
            Text(
              value,
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w800,
                color: fg,
              ),
            ),
            const SizedBox(height: 1),
            Text(
              label,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: fg.withValues(alpha: 0.85),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildReferralCodeCard() {
    return ParentSurfaceCard(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: const BoxDecoration(
              color: ParentTheme.mintCircleBg,
              shape: BoxShape.circle,
            ),
            child: const Icon(
              Icons.confirmation_number_outlined,
              color: ParentTheme.vibrantMint,
              size: 22,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'YOUR REFERRAL CODE',
                  style: TextStyle(
                    fontSize: 10.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.6,
                    color: ParentTheme.textMuted,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  _summary.referralCode,
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.2,
                    color: ParentTheme.deepPlum,
                  ),
                ),
              ],
            ),
          ),
          OutlinedButton.icon(
            onPressed: _copyCode,
            icon: const Icon(Icons.copy_rounded, size: 16),
            label: const Text('Copy'),
          ),
        ],
      ),
    );
  }

  Widget _buildInviteFormCard() {
    return ParentSurfaceCard(
      padding: const EdgeInsets.all(16),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Invite a Parent',
              style: TextStyle(
                fontSize: 15.5,
                fontWeight: FontWeight.w800,
                color: ParentTheme.textPrimary,
              ),
            ),
            const SizedBox(height: 4),
            const Text(
              'Enter your friend’s name and mobile number or email. Points are credited once they subscribe.',
              style: TextStyle(
                fontSize: 12,
                color: ParentTheme.textMuted,
              ),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _nameController,
              decoration: const InputDecoration(
                labelText: "Friend's Full Name",
                hintText: 'e.g. Kavita Nair',
                prefixIcon: Icon(Icons.person_outline_rounded),
              ),
              validator: (v) {
                if (v == null || v.trim().length < 2) {
                  return 'Enter your friend’s full name';
                }
                return null;
              },
            ),
            const SizedBox(height: 10),
            TextFormField(
              controller: _contactController,
              decoration: const InputDecoration(
                labelText: 'Mobile Number or Email',
                hintText: 'e.g. 9876543211',
                prefixIcon: Icon(Icons.phone_outlined),
              ),
              validator: (v) {
                if (v == null || v.trim().length < 6) {
                  return 'Enter a valid mobile number or email';
                }
                return null;
              },
            ),
            const SizedBox(height: 14),
            FilledButton.icon(
              onPressed: _submittingInvite ? null : _submitInvite,
              icon: _submittingInvite
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Icon(Icons.send_rounded, size: 18),
              label: const Text('Send Invite'),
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
                        'Contact: ${record.referredContactMasked}',
                        style: const TextStyle(
                          fontSize: 11.5,
                          color: ParentTheme.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                StatusPill(
                  label: record.status.displayLabel,
                  backgroundColor: isSubscribed
                      ? ParentTheme.mintCircleBg
                      : ParentTheme.softAmberBg,
                  textColor: isSubscribed
                      ? ParentTheme.pillGreenText
                      : ParentTheme.amberText,
                  icon: isSubscribed
                      ? Icons.monetization_on_rounded
                      : Icons.schedule_rounded,
                ),
              ],
            ),
            if (!isSubscribed) ...[
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: FilledButton.tonalIcon(
                  style: FilledButton.styleFrom(
                    backgroundColor: ParentTheme.mintCircleBg,
                    foregroundColor: ParentTheme.pillGreenText,
                    shape: const StadiumBorder(),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                  ),
                  onPressed:
                      isActivating ? null : () => _activateSubscription(record),
                  icon: isActivating
                      ? const SizedBox(
                          width: 15,
                          height: 15,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.bolt_rounded, size: 18),
                  label: Text(
                    widget.isDemoMode
                        ? 'Simulate Friend Subscribing (+${_summary.pointsPerSubscription} pts)'
                        : 'Confirm Subscription (+${_summary.pointsPerSubscription} pts)',
                    style: const TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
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
