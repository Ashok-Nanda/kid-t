import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/services/external_link_launcher.dart';
import '../../core/theme/parent_theme.dart';

/// Screen 2 — Parent Profile:
/// - Clear parent identity hierarchy (name, mobile, children pills, Add Child)
/// - Concise Subscription summary card (₹29/mo per child, active count, free months)
/// - Grouped settings: Preferences, Activity & Support, Policies & Legal
///   (Privacy Policy, Payment Policy, Refund & Cancellation Policy)
/// - Distinct Sign Out button + separate destructive Delete Account with confirmation
class ParentProfileTab extends StatelessWidget {
  const ParentProfileTab({
    super.key,
    required this.isDemoMode,
    required this.displayParentName,
    required this.demoParentPhone,
    required this.liveParentPhone,
    required this.liveParentEmail,
    required this.children,
    required this.referralSummary,
    required this.rideHistoryCount,
    required this.onSelectTab,
    required this.onOpenMyChildren,
    required this.onOpenRideHistory,
    required this.onReportIssue,
    required this.onSignOut,
    this.onDeleteAccount,
    this.onOpenSubscriptions,
    this.subscriptionSubtitle,
    this.onUpdateProfile,
  });

  final bool isDemoMode;
  final String displayParentName;
  final String demoParentPhone;
  final String? liveParentPhone;
  final String? liveParentEmail;
  final List<ParentChildProfile> children;
  final ParentReferralSummary referralSummary;
  final int rideHistoryCount;
  final ValueChanged<int> onSelectTab;
  final VoidCallback onOpenMyChildren;
  final VoidCallback onOpenRideHistory;
  final VoidCallback onReportIssue;
  final VoidCallback onSignOut;
  final Future<void> Function()? onDeleteAccount;
  final VoidCallback? onOpenSubscriptions;
  final String? subscriptionSubtitle;
  final Future<void> Function({
    required String displayName,
    String? email,
    String? phone,
  })? onUpdateProfile;

  String get _displayMobile {
    if (isDemoMode) return demoParentPhone;
    final phone = (liveParentPhone ?? '').trim();
    if (phone.isNotEmpty) return phone;
    final email = (liveParentEmail ?? '').trim();
    if (email.isNotEmpty) return email;
    return 'Verified Parent Account';
  }

  Future<void> _openLanguageSheet(BuildContext context) async {
    final currentCode = KidTLanguageScope.maybeOf(context)?.code ?? 'en';
    await showModalBottomSheet<void>(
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
              Text(
                KidTLanguageScope.tr(context, 'select_language'),
                style: ParentTheme.titleStyle,
              ),
              const SizedBox(height: 10),
              ...KidTLocalizations.languageOptions.map((opt) {
                final code = opt['code']!;
                final native = opt['native'] ?? code;
                final selected = currentCode == code;
                return ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 4),
                  title: Text(
                    native,
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                      color:
                          selected ? ParentTheme.deepPlum : ParentTheme.ink,
                    ),
                  ),
                  trailing: selected
                      ? const Icon(
                          Icons.check_circle_rounded,
                          color: ParentTheme.deepPlum,
                        )
                      : null,
                  onTap: () {
                    KidTLanguageScope.maybeOf(context)?.setLanguageByCode(code);
                    Navigator.of(ctx).pop();
                  },
                );
              }),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _openEditProfileSheet(BuildContext context) async {
    final nameCtrl = TextEditingController(text: displayParentName);
    final emailCtrl = TextEditingController(text: liveParentEmail ?? '');
    final phoneCtrl = TextEditingController(
      text: isDemoMode ? demoParentPhone : (liveParentPhone ?? ''),
    );
    bool saving = false;
    String? localError;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) => SafeArea(
          top: false,
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              20,
              14,
              20,
              MediaQuery.of(ctx).viewInsets.bottom + 24,
            ),
            child: SingleChildScrollView(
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
                  const Text(
                    'Email & Profile Details',
                    style: ParentTheme.titleStyle,
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Add or update your email address for account alerts and receipts.',
                    style: ParentTheme.subheadStyle,
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    key: const Key('field_profile_display_name'),
                    controller: nameCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Full Name',
                      prefixIcon: Icon(Icons.person_outline_rounded),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    key: const Key('field_profile_email'),
                    controller: emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(
                      labelText: 'Email Address',
                      hintText: 'parent@example.com',
                      prefixIcon: Icon(Icons.email_outlined),
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    key: const Key('field_profile_phone'),
                    controller: phoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(
                      labelText: 'Mobile Number',
                      prefixIcon: Icon(Icons.phone_outlined),
                    ),
                  ),
                  if (localError != null) ...[
                    const SizedBox(height: 10),
                    Text(
                      localError!,
                      style: const TextStyle(
                        fontSize: 12,
                        color: ParentTheme.redText,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                  const SizedBox(height: 18),
                  FilledButton(
                    key: const Key('btn_save_parent_profile_email'),
                    onPressed: saving
                        ? null
                        : () async {
                            final email = emailCtrl.text.trim();
                            if (email.isNotEmpty && !email.contains('@')) {
                              setSheetState(
                                () => localError =
                                    'Enter a valid email address.',
                              );
                              return;
                            }
                            setSheetState(() {
                              saving = true;
                              localError = null;
                            });
                            try {
                              if (onUpdateProfile != null) {
                                await onUpdateProfile!(
                                  displayName: nameCtrl.text.trim(),
                                  email: email.isEmpty ? null : email,
                                  phone: phoneCtrl.text.trim().isEmpty
                                      ? null
                                      : phoneCtrl.text.trim(),
                                );
                              }
                              if (ctx.mounted) Navigator.of(ctx).pop();
                            } catch (e) {
                              setSheetState(() {
                                saving = false;
                                localError = e.toString();
                              });
                            }
                          },
                    child: Text(saving ? 'Saving...' : 'Save Details'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    nameCtrl.dispose();
    emailCtrl.dispose();
    phoneCtrl.dispose();
  }

  Future<void> _openPolicyLink(
    BuildContext context, {
    required String label,
    required String url,
  }) async {
    final opened = openExternalUrl(url);
    if (!opened && context.mounted) {
      Clipboard.setData(ClipboardData(text: url)).catchError((_) {});
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('$label link copied: $url')),
      );
    }
  }

  Future<void> _confirmDeleteAccount(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text(
          'Delete Account?',
          style: TextStyle(fontWeight: FontWeight.w700),
        ),
        content: const Text(
          'This will permanently remove your parent profile, linked children, and active auto driver connections. This action cannot be undone.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            key: const Key('btn_confirm_delete_account'),
            style: FilledButton.styleFrom(
              backgroundColor: ParentTheme.danger,
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Delete Account'),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      if (onDeleteAccount != null) {
        await onDeleteAccount!();
      } else {
        onSignOut();
      }
    }
  }

  String _initialsFor(String name) {
    final parts =
        name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return 'P';
    if (parts.length == 1) return parts.first.substring(0, 1).toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final currentLangCode = KidTLanguageScope.maybeOf(context)?.code ?? 'en';
    final currentLangLabel = KidTLocalizations.languageOptions
            .firstWhere(
              (o) => o['code'] == currentLangCode,
              orElse: () => KidTLocalizations.languageOptions.first,
            )['native'] ??
        'English';

    return ListView(
      padding: const EdgeInsets.only(bottom: 32),
      children: [
        const EditorialHeader(title: 'Profile'),

        Padding(
          padding: const EdgeInsets.fromLTRB(20, 10, 20, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // 1. Updated Parent Profile Card (Yellow/Black high-contrast)
              Container(
                key: const Key('card_profile_parent_details'),
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: ParentTheme.surface,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(color: ParentTheme.border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Warm Yellow Header Banner inside Profile Card
                    Container(
                      padding: const EdgeInsets.all(18),
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            ParentTheme.brandTint,
                            Color(0xFFE5D4F7),
                          ],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                      ),
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 26,
                            backgroundColor: ParentTheme.deepPlum,
                            child: Text(
                              _initialsFor(displayParentName),
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  displayParentName,
                                  key: const Key('profile_parent_name'),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: ParentTheme.displayStyle.copyWith(
                                    fontSize: 20,
                                    color: ParentTheme.ink,
                                  ),
                                ),
                                const SizedBox(height: 2),
                                Text(
                                  _displayMobile,
                                  key: const Key('profile_parent_mobile'),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: ParentTheme.bodyStyle.copyWith(
                                    fontSize: 13.5,
                                    fontWeight: FontWeight.w600,
                                    color: ParentTheme.inkSecondary,
                                    fontFeatures: ParentTheme.tabularFigures,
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
                              color: ParentTheme.deepPlum,
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: const Text(
                              'Parent',
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                color: Colors.white,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'CHILDREN',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.6,
                              color: ParentTheme.inkMuted,
                            ),
                          ),
                          const SizedBox(height: 10),
                          Wrap(
                            spacing: 8,
                            runSpacing: 8,
                            children: [
                              ...children.map(
                                (c) => InkWell(
                                  onTap: onOpenMyChildren,
                                  borderRadius: BorderRadius.circular(999),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 14,
                                      vertical: 8,
                                    ),
                                    decoration: BoxDecoration(
                                      color: ParentTheme.brandTint,
                                      borderRadius: BorderRadius.circular(999),
                                      border: Border.all(
                                        color: ParentTheme.lavenderBorder,
                                      ),
                                    ),
                                    child: Text(
                                      c.fullName,
                                      style: const TextStyle(
                                        fontSize: 13.5,
                                        fontWeight: FontWeight.w700,
                                        color: ParentTheme.ink,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                              InkWell(
                                onTap: onOpenMyChildren,
                                borderRadius: BorderRadius.circular(999),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 14,
                                    vertical: 8,
                                  ),
                                  decoration: BoxDecoration(
                                    color: ParentTheme.deepPlum,
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: const Text(
                                    '+ Add Child',
                                    style: TextStyle(
                                      fontSize: 13.5,
                                      fontWeight: FontWeight.w700,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // 2. Concise Subscription Summary Card
              if (onOpenSubscriptions != null) ...[
                HeroDarkCard(
                  key: const Key('card_profile_subscription'),
                  padding: const EdgeInsets.all(18),
                  onTap: onOpenSubscriptions,
                  child: Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Icon(
                          Icons.workspace_premium_outlined,
                          color: Colors.white,
                          size: 22,
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              '₹29/month per child',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: Colors.white,
                                fontFeatures: ParentTheme.tabularFigures,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Text(
                              subscriptionSubtitle ??
                                  'View active plans & free months',
                              style: const TextStyle(
                                fontSize: 13,
                                color: Color(0xFFE5E7EB),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const Icon(
                        Icons.chevron_right_rounded,
                        color: Colors.white,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 24),
              ],

              // 3. Actions & Updates (Flat list — no card box around this section)
              const Text(
                'ACTIONS & UPDATES',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.6,
                  color: ParentTheme.inkMuted,
                ),
              ),
              const SizedBox(height: 6),
              MinimalRow(
                key: const Key('btn_profile_edit_email'),
                icon: Icons.email_outlined,
                title: 'Email Address',
                subtitle: (liveParentEmail ?? '').trim().isNotEmpty
                    ? liveParentEmail!.trim()
                    : null,
                trailingText: (liveParentEmail ?? '').trim().isNotEmpty
                    ? null
                    : 'Add email',
                onTap: () => _openEditProfileSheet(context),
              ),
              const Divider(height: 1, color: ParentTheme.border),
              MinimalRow(
                icon: Icons.child_care_rounded,
                title: 'My Children & Driver Stops',
                trailingText: '${children.length}',
                onTap: onOpenMyChildren,
              ),
              const Divider(height: 1, color: ParentTheme.border),
              MinimalRow(
                key: const Key('card_profile_language'),
                icon: Icons.translate_rounded,
                title: 'App Language',
                trailingText: currentLangLabel,
                onTap: () => _openLanguageSheet(context),
              ),
              const Divider(height: 1, color: ParentTheme.border),
              MinimalRow(
                icon: Icons.history_rounded,
                title: 'Ride History',
                trailingText: '$rideHistoryCount',
                onTap: onOpenRideHistory,
              ),
              const Divider(height: 1, color: ParentTheme.border),
              MinimalRow(
                key: const Key('btn_profile_report_issue'),
                icon: Icons.flag_outlined,
                title: 'Report an Issue',
                onTap: onReportIssue,
              ),
              const Divider(height: 1, color: ParentTheme.border),
              MinimalRow(
                key: const Key('btn_profile_support_contact'),
                icon: Icons.support_agent_rounded,
                title: 'Support · +91 7680980647',
                trailingText: 'kidt.support@gmail.com',
                onTap: () {
                  Clipboard.setData(
                    const ClipboardData(
                      text:
                          'Kid T Support: kidt.support@gmail.com | +91 7680980647 | https://kidt.in',
                    ),
                  ).catchError((_) {});
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(
                      content: Text(
                        'Support details copied: kidt.support@gmail.com · +91 7680980647',
                      ),
                    ),
                  );
                },
              ),
              const SizedBox(height: 22),

              // 4. Policies & Legal (Flat list — no card box)
              const Text(
                'POLICIES',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 0.6,
                  color: ParentTheme.inkMuted,
                ),
              ),
              const SizedBox(height: 6),
              MinimalRow(
                key: const Key('btn_profile_privacy_policy'),
                icon: Icons.privacy_tip_outlined,
                title: 'Privacy Policy',
                onTap: () => _openPolicyLink(
                  context,
                  label: 'Privacy Policy',
                  url: kidTPrivacyPolicyUrl,
                ),
              ),
              const Divider(height: 1, color: ParentTheme.border),
              MinimalRow(
                key: const Key('btn_profile_payment_policy'),
                icon: Icons.receipt_long_outlined,
                title: 'Payment Policy',
                onTap: () => _openPolicyLink(
                  context,
                  label: 'Payment Policy',
                  url: kidTPaymentPolicyUrl,
                ),
              ),
              const Divider(height: 1, color: ParentTheme.border),
              MinimalRow(
                key: const Key('btn_profile_refund_policy'),
                icon: Icons.assignment_return_outlined,
                title: 'Refund & Cancellation Policy',
                onTap: () => _openPolicyLink(
                  context,
                  label: 'Refund & Cancellation Policy',
                  url: kidTRefundPolicyUrl,
                ),
              ),
              const SizedBox(height: 24),

              // 5. Distinct Sign Out + Separate Destructive Delete Account
              OutlinedButton.icon(
                key: const Key('btn_profile_sign_out'),
                onPressed: onSignOut,
                icon: const Icon(Icons.logout_rounded, size: 18),
                label: Text(KidTLanguageScope.tr(context, 'sign_out')),
              ),
              const SizedBox(height: 12),
              TextButton(
                key: const Key('btn_profile_delete_account'),
                style: TextButton.styleFrom(
                  foregroundColor: ParentTheme.danger,
                  padding: const EdgeInsets.symmetric(vertical: 12),
                ),
                onPressed: () => _confirmDeleteAccount(context),
                child: const Text(
                  'Delete Account',
                  style: TextStyle(
                    fontSize: 14.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
