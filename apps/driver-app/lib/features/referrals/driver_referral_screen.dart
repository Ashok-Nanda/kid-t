import 'package:flutter/material.dart';

import '../../core/theme/driver_theme.dart';

class DriverReferralScreen extends StatelessWidget {
  const DriverReferralScreen({
    super.key,
    required this.totalKidsCount,
    required this.referrals,
    required this.onAddReferral,
  });

  final int totalKidsCount;
  final List<Map<String, String>> referrals;
  final ValueChanged<Map<String, String>> onAddReferral;

  Future<void> _openInviteDriverDialog(BuildContext context) async {
    final nameCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final result = await showDialog<Map<String, String>>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Invite Auto Driver'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: nameCtrl,
              decoration: const InputDecoration(
                labelText: 'Driver Name',
                prefixIcon: Icon(Icons.person_outline),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: phoneCtrl,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                labelText: 'Mobile Number',
                prefixIcon: Icon(Icons.phone_outlined),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              final name = nameCtrl.text.trim();
              final phone = phoneCtrl.text.trim();
              if (name.isEmpty || phone.isEmpty) return;
              Navigator.of(ctx).pop({
                'name': name,
                'auto': phone,
                'status': 'Invited · Waiting',
                'bonus': 'Pending',
              });
            },
            child: const Text('Send Invite'),
          ),
        ],
      ),
    );
    nameCtrl.dispose();
    phoneCtrl.dispose();

    if (result != null && context.mounted) {
      onAddReferral(result);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          backgroundColor: DriverTheme.vibrantMint,
          content: Text(
            'Invite sent to ${result['name']} ✓',
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final monthlyBonus = totalKidsCount * 11;

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        // Navi Lavender + Gold Hero Referral Card
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF18181D), Color(0xFF2B2208)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(24),
            border: Border.all(color: DriverTheme.mintBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.cardElevated,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      'Driver Rewards',
                      style: TextStyle(
                        color: DriverTheme.vibrantMint,
                        fontSize: 11,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.vibrantMint,
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      '₹11 / Child / Mo',
                      style: TextStyle(
                        color: DriverTheme.onPrimary,
                        fontSize: 11,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Text(
                'Refer Fellow Auto Drivers & Earn Extra Every Month',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w900,
                  color: DriverTheme.vibrantMint,
                  height: 1.2,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'You earn ₹11/- per subscribed child every month (currently ₹$monthlyBonus/mo for $totalKidsCount kids), plus referral bonuses when invited auto drivers join Kid T.',
                style: TextStyle(
                  fontSize: 12,
                  color: DriverTheme.headerSubtitle,
                  height: 1.4,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // Personal Driver Referral Code Card
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: DriverTheme.deepPlum,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Your Driver Referral Code',
                      style: TextStyle(
                        color: DriverTheme.headerSubtitle,
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 4),
                    const Text(
                      'KIDT-DRV-4821',
                      style: TextStyle(
                        color: Color(0xFFFACC15),
                        fontSize: 22,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 1.2,
                      ),
                    ),
                  ],
                ),
              ),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: DriverTheme.vibrantMint,
                  foregroundColor: DriverTheme.onPrimary,
                  shape: DriverTheme.pillShape,
                ),
                onPressed: () {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      backgroundColor: DriverTheme.vibrantMint,
                      content: Text(
                        'Referral code KIDT-DRV-4821 copied ✓ Share with fellow auto drivers!',
                        style: TextStyle(
                          color: DriverTheme.onPrimary,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  );
                },
                icon: const Icon(Icons.copy_rounded, size: 16),
                label: const Text(
                  'Copy',
                  style: TextStyle(fontWeight: FontWeight.w800),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // Invite Another Driver CTA
        FilledButton.icon(
          key: const Key('btn_invite_driver'),
          style: FilledButton.styleFrom(
            backgroundColor: DriverTheme.secondary,
            foregroundColor: DriverTheme.primary,
            minimumSize: const Size.fromHeight(52),
            shape: DriverTheme.pillShape,
          ),
          onPressed: () => _openInviteDriverDialog(context),
          icon: Icon(
            Icons.person_add_alt_1_rounded,
            color: DriverTheme.primary,
          ),
          label: const Text(
            'Invite an Auto Driver',
            style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
          ),
        ),
        const SizedBox(height: 20),

        // Invited Drivers List
        Text(
          'Your Invited Drivers (${referrals.length})',
          style: TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w800,
            color: DriverTheme.deepPlum,
          ),
        ),
        const SizedBox(height: 10),
        ...referrals.map(
          (ref) => Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: DriverTheme.cardDecoration(radius: 16),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: DriverTheme.softMint,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.electric_rickshaw_rounded,
                    color: DriverTheme.deepPlum,
                    size: 20,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        ref['name'] ?? '',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                          color: DriverTheme.inkDark,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${ref['auto']} · ${ref['status']}',
                        style: TextStyle(
                          fontSize: 12,
                          color: DriverTheme.inkMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: ref['bonus'] == 'Pending'
                        ? const Color(0xFFFEF3C7)
                        : DriverTheme.softMint,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    ref['bonus'] ?? '',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w800,
                      color: ref['bonus'] == 'Pending'
                          ? const Color(0xFF92400E)
                          : DriverTheme.mintDark,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
