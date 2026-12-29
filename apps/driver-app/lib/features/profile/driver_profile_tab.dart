import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../../core/models/driver_models.dart';
import '../../core/services/external_link_launcher.dart';
import '../../core/services/route_location_service.dart';
import '../../core/theme/driver_theme.dart';
import '../route/route_map_builder_sheet.dart';

/// Rich, Navi-themed Driver Profile Hub with interactive editors for:
/// Profile Update, KYC, Bank Details, UPI Updates, Route, Auto Updates, and More.
Future<void> showDriverProfileSheetFrame({
  required BuildContext context,
  required String title,
  required String subtitle,
  required Widget Function(BuildContext ctx, StateSetter setSheetState) body,
}) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: DriverTheme.cardWhite,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
    ),
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setSheetState) => Padding(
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
                  width: 42,
                  height: 4,
                  decoration: BoxDecoration(
                    color: DriverTheme.cardBorder,
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                title,
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: DriverTheme.inkDark,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                subtitle,
                style: TextStyle(
                  fontSize: 12,
                  color: DriverTheme.inkMuted,
                ),
              ),
              const SizedBox(height: 16),
              body(ctx, setSheetState),
            ],
          ),
        ),
      ),
    ),
  );
}

/// Shared Profile Update drawer (usable directly from Home setup guide & Profile tab).
Future<void> showDriverProfileUpdateDrawer({
  required BuildContext context,
  required String initialName,
  required String initialPhone,
  required String initialEmail,
  required String initialEmergencyContact,
  required String initialLanguage,
  required Future<void> Function({
    required String fullName,
    required String phone,
    required String email,
    required String emergencyContact,
    required String language,
  }) onSave,
}) {
  final nameCtrl = TextEditingController(text: initialName);
  final phoneCtrl = TextEditingController(text: initialPhone);
  final emailCtrl = TextEditingController(text: initialEmail);
  final emergencyCtrl = TextEditingController(text: initialEmergencyContact);
  String selectedLang = initialLanguage;
  bool saving = false;

  return showDriverProfileSheetFrame(
    context: context,
    title: 'Profile Update',
    subtitle: 'Update your personal details & app language.',
    body: (ctx, setSheetState) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          controller: nameCtrl,
          decoration: const InputDecoration(
            labelText: 'Full Name',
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
        const SizedBox(height: 12),
        TextField(
          controller: emailCtrl,
          keyboardType: TextInputType.emailAddress,
          decoration: const InputDecoration(
            labelText: 'Email Address',
            prefixIcon: Icon(Icons.email_outlined),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: emergencyCtrl,
          keyboardType: TextInputType.phone,
          decoration: const InputDecoration(
            labelText: 'Emergency Contact',
            prefixIcon: Icon(Icons.contact_phone_outlined),
          ),
        ),
        const SizedBox(height: 12),
        Text(
          'Preferred Language',
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: DriverTheme.inkDark,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 6,
          children: ['English', 'தமிழ்', 'తెలుగు', 'ಕನ್ನಡ', 'हिन्दी', 'മലയാളം']
              .map(
                (l) => ChoiceChip(
                  label: Text(l),
                  selected: selectedLang == l,
                  onSelected: (_) => setSheetState(() => selectedLang = l),
                ),
              )
              .toList(),
        ),
        const SizedBox(height: 18),
        FilledButton(
          key: const Key('btn_save_driver_profile'),
          style: FilledButton.styleFrom(
            backgroundColor: DriverTheme.vibrantMint,
            foregroundColor: DriverTheme.onPrimary,
            minimumSize: const Size.fromHeight(50),
            shape: DriverTheme.pillShape,
          ),
          onPressed: saving
              ? null
              : () async {
                  setSheetState(() => saving = true);
                  try {
                    await onSave(
                      fullName: nameCtrl.text.trim(),
                      phone: phoneCtrl.text.trim(),
                      email: emailCtrl.text.trim(),
                      emergencyContact: emergencyCtrl.text.trim(),
                      language: selectedLang,
                    );
                    if (ctx.mounted) Navigator.of(ctx).pop();
                  } catch (e) {
                    if (ctx.mounted) {
                      setSheetState(() => saving = false);
                      ScaffoldMessenger.of(ctx).showSnackBar(
                        SnackBar(content: Text('Could not save profile: $e')),
                      );
                    }
                  }
                },
          child: saving
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text(
                  'Save Profile',
                  style: TextStyle(fontWeight: FontWeight.w800),
                ),
        ),
      ],
    ),
  );
}

/// Shared KYC Verification drawer (usable directly from Home setup guide & Profile tab).
Future<void> showDriverKycDrawer({
  required BuildContext context,
  required String initialAadhaarMasked,
  required String initialPanNumber,
  required String initialLicenseNumber,
  required String initialLicenseExpiry,
  required Future<void> Function({
    required String aadhaarMasked,
    required String panNumber,
    required String licenseNumber,
    required String licenseExpiry,
  }) onSave,
}) {
  final aadhaarCtrl = TextEditingController(text: initialAadhaarMasked);
  final panCtrl = TextEditingController(text: initialPanNumber);
  final dlCtrl = TextEditingController(
    text: initialLicenseNumber == 'PENDING-DL' ? '' : initialLicenseNumber,
  );
  final dlExpCtrl = TextEditingController(text: initialLicenseExpiry);
  bool saving = false;

  return showDriverProfileSheetFrame(
    context: context,
    title: 'KYC Verification',
    subtitle: 'Keep your identity & driving license verified for active rides.',
    body: (ctx, setSheetState) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        TextField(
          controller: aadhaarCtrl,
          decoration: const InputDecoration(
            labelText: 'Aadhaar Number (Masked)',
            prefixIcon: Icon(Icons.fingerprint),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: panCtrl,
          textCapitalization: TextCapitalization.characters,
          decoration: const InputDecoration(
            labelText: 'PAN Number',
            prefixIcon: Icon(Icons.credit_card_outlined),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: dlCtrl,
          decoration: const InputDecoration(
            labelText: 'Driving License Number',
            hintText: 'e.g. KA01-20190045128',
            prefixIcon: Icon(Icons.badge_outlined),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: dlExpCtrl,
          decoration: const InputDecoration(
            labelText: 'License Expiry (MM/YYYY)',
            prefixIcon: Icon(Icons.calendar_today_outlined),
          ),
        ),
        const SizedBox(height: 18),
        FilledButton(
          key: const Key('btn_save_driver_kyc'),
          style: FilledButton.styleFrom(
            backgroundColor: DriverTheme.vibrantMint,
            foregroundColor: DriverTheme.onPrimary,
            minimumSize: const Size.fromHeight(50),
            shape: DriverTheme.pillShape,
          ),
          onPressed: saving
              ? null
              : () async {
                  if (dlCtrl.text.trim().length < 4) {
                    ScaffoldMessenger.of(ctx).showSnackBar(
                      const SnackBar(
                        content: Text('Please enter your valid Driving License Number.'),
                      ),
                    );
                    return;
                  }
                  setSheetState(() => saving = true);
                  try {
                    await onSave(
                      aadhaarMasked: aadhaarCtrl.text.trim(),
                      panNumber: panCtrl.text.trim().toUpperCase(),
                      licenseNumber: dlCtrl.text.trim().toUpperCase(),
                      licenseExpiry: dlExpCtrl.text.trim(),
                    );
                    if (ctx.mounted) Navigator.of(ctx).pop();
                  } catch (e) {
                    if (ctx.mounted) {
                      setSheetState(() => saving = false);
                      ScaffoldMessenger.of(ctx).showSnackBar(
                        SnackBar(content: Text('Could not submit KYC: $e')),
                      );
                    }
                  }
                },
          child: saving
              ? const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : const Text(
                  'Save & Submit KYC',
                  style: TextStyle(fontWeight: FontWeight.w800),
                ),
        ),
      ],
    ),
  );
}

class DriverProfileTab extends StatefulWidget {
  const DriverProfileTab({
    super.key,
    required this.profile,
    required this.autoDetails,
    required this.earnings,
    required this.demoMode,
    required this.routes,
    required this.onAddRoute,
    required this.onUpdateRoute,
    this.onDriverLocationUpdated,
    this.onLoadSessions,
    this.onRevokeSession,
    this.onRevokeOtherSessions,
    required this.onSignOut,
    required this.onOpenAlerts,
    required this.onOpenReferrals,
    required this.onProfileNameChanged,
    required this.onAutoRegChanged,
    this.onProfileSaved,
    this.onKycSaved,
  });

  final DriverProfileInfo profile;
  final AutoRickshawDetails autoDetails;
  final EarningsSummary earnings;
  final bool demoMode;
  final List<DriverRoute> routes;
  final ValueChanged<DriverRoute> onAddRoute;
  final ValueChanged<DriverRoute> onUpdateRoute;
  final ValueChanged<GeoPoint>? onDriverLocationUpdated;
  final Future<List<Map<String, dynamic>>> Function()? onLoadSessions;
  final Future<void> Function(String sessionId)? onRevokeSession;
  final Future<int> Function()? onRevokeOtherSessions;
  final VoidCallback onSignOut;
  final VoidCallback onOpenAlerts;
  final VoidCallback onOpenReferrals;
  final ValueChanged<String> onProfileNameChanged;
  final ValueChanged<String> onAutoRegChanged;
  final Future<void> Function({
    required String fullName,
    required String phone,
    required String email,
    required String emergencyContact,
    required String language,
  })? onProfileSaved;
  final Future<void> Function({
    required String aadhaarMasked,
    required String panNumber,
    required String licenseNumber,
    required String licenseExpiry,
  })? onKycSaved;

  @override
  State<DriverProfileTab> createState() => _DriverProfileTabState();
}

class _DriverProfileTabState extends State<DriverProfileTab> {
  // Editable local state (initialized from profile & auto defaults)
  late String _fullName;
  late String _phone;
  String _email = 'driver@kidt-auto.example';
  String _emergencyContact = '+91 98765 00011';
  String _language = 'English';

  // KYC state
  String _aadhaarMasked = 'XXXX-XXXX-4821';
  String _panNumber = 'ABCDE1234F';
  late String _licenseNumber;
  String _licenseExpiry = '12/2029';
  bool _kycVerified = true;

  // Bank Details state
  late String _accountHolder;
  String _bankName = 'State Bank of India';
  String _accountMasked = 'XXXXXX8912';
  String _ifscCode = 'SBIN0004821';

  // UPI Updates state
  String _upiId = 'ramesh.auto@upi';
  String _upiProvider = 'PhonePe';
  bool _autoPayoutEnabled = true;

  // Auto Updates state
  late String _autoReg;
  late String _autoModel;
  late String _fuelType;
  String _seatCapacity = '4 Kids';
  late bool _permitValid;
  late bool _insuranceValid;
  late bool _fitnessValid;

  // App preferences state
  bool _soundAlerts = true;
  bool _voiceCountdown = true;
  Uint8List? _profilePhotoBytes;

  Future<void> _pickProfilePhoto(ImageSource source) async {
    try {
      final picker = ImagePicker();
      final picked = await picker.pickImage(
        source: source,
        maxWidth: 640,
        maxHeight: 640,
        imageQuality: 80,
      );
      if (picked == null) return;
      final bytes = await picked.readAsBytes();
      if (!mounted) return;
      setState(() => _profilePhotoBytes = bytes);
      _notifySaved('Profile photo updated');
    } catch (e) {
      if (!mounted) return;
      _notifySaved('Could not pick photo: $e');
    }
  }

  void _openPhotoPickerSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: DriverTheme.cardWhite,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(height: 10),
            ListTile(
              leading: Icon(
                Icons.photo_camera_outlined,
                color: DriverTheme.inkDark,
              ),
              title: const Text(
                'Take Photo',
                style: TextStyle(fontWeight: FontWeight.w700),
              ),
              onTap: () {
                Navigator.of(ctx).pop();
                _pickProfilePhoto(ImageSource.camera);
              },
            ),
            ListTile(
              leading: Icon(
                Icons.photo_library_outlined,
                color: DriverTheme.inkDark,
              ),
              title: const Text(
                'Choose from Gallery',
                style: TextStyle(fontWeight: FontWeight.w700),
              ),
              onTap: () {
                Navigator.of(ctx).pop();
                _pickProfilePhoto(ImageSource.gallery);
              },
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
  }

  @override
  void initState() {
    super.initState();
    _syncFromWidget();
  }

  @override
  void didUpdateWidget(covariant DriverProfileTab oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.profile.fullName != widget.profile.fullName ||
        oldWidget.profile.phone != widget.profile.phone ||
        oldWidget.profile.email != widget.profile.email ||
        oldWidget.profile.licenseNumber != widget.profile.licenseNumber ||
        oldWidget.profile.licenseVerified != widget.profile.licenseVerified) {
      _syncFromWidget();
    }
  }

  void _syncFromWidget() {
    _fullName = widget.profile.fullName;
    _phone = widget.profile.phone.startsWith('v1:')
        ? 'Verified Mobile Account'
        : widget.profile.phone;
    if (widget.profile.email.isNotEmpty &&
        !widget.profile.email.startsWith('v1:')) {
      _email = widget.profile.email;
    }
    _licenseNumber = widget.profile.licenseNumber.startsWith('v1:')
        ? 'Verified with Kid T'
        : widget.profile.licenseNumber;
    _kycVerified = widget.profile.licenseVerified;
    _accountHolder = widget.profile.fullName;
    _autoReg = widget.autoDetails.registrationNumber;
    _autoModel = widget.autoDetails.makeModel;
    _fuelType = widget.autoDetails.fuelType;
    _permitValid = widget.autoDetails.permitValid;
    _insuranceValid = widget.autoDetails.insuranceValid;
    _fitnessValid = widget.autoDetails.fitnessValid;
  }

  void _notifySaved(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: DriverTheme.vibrantMint,
        content: Text(
          message,
          style: TextStyle(
            fontWeight: FontWeight.w800,
            color: DriverTheme.onPrimary,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final earnings = widget.earnings;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
      children: [
        // 1. Driver Profile & Verification Status Card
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
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    GestureDetector(
                      key: const Key('btn_upload_profile_photo'),
                      onTap: _openPhotoPickerSheet,
                      child: Stack(
                        children: [
                          CircleAvatar(
                            radius: 28,
                            backgroundColor: DriverTheme.headerStart,
                            backgroundImage: _profilePhotoBytes != null
                                ? MemoryImage(_profilePhotoBytes!)
                                : null,
                            child: _profilePhotoBytes == null
                                ? Icon(
                                    Icons.person,
                                    color: DriverTheme.vibrantMint,
                                    size: 30,
                                  )
                                : null,
                          ),
                          Positioned(
                            right: 0,
                            bottom: 0,
                            child: Container(
                              width: 20,
                              height: 20,
                              decoration: BoxDecoration(
                                color: DriverTheme.vibrantMint,
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: DriverTheme.cardWhite,
                                  width: 1.5,
                                ),
                              ),
                              child: Icon(
                                Icons.camera_alt_rounded,
                                size: 11,
                                color: DriverTheme.onPrimary,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _fullName,
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                          Text(
                            '$_phone · $_autoReg',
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
                        color: DriverTheme.softMint,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.verified,
                            size: 14,
                            color: DriverTheme.vibrantMint,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            KidTLanguageScope.tr(context, 'approved'),
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: DriverTheme.mintDark,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                Divider(height: 22, color: DriverTheme.cardBorder),
                Text(
                  KidTLanguageScope.tr(context, 'verification_status'),
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
                const SizedBox(height: 8),
                _verificationRow(
                  KidTLanguageScope.tr(context, 'identity_kyc'),
                  KidTLanguageScope.tr(
                    context,
                    _kycVerified ? 'verified' : 'pending_review',
                  ),
                  _kycVerified,
                ),
                const SizedBox(height: 6),
                _verificationRow(
                  '${KidTLanguageScope.tr(context, 'driving_license')} ($_licenseNumber)',
                  KidTLanguageScope.tr(
                    context,
                    widget.profile.licenseVerified
                        ? 'verified'
                        : 'pending_review',
                  ),
                  widget.profile.licenseVerified,
                ),
                const SizedBox(height: 6),
                _verificationRow(
                  'Child Safety & Handover Training',
                  'Completed · ${widget.profile.rating} ★ (${widget.profile.totalCompletedRides} rides)',
                  true,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),

        // 2. Navi-Style Profile & Account Updates Hub
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 8),
          child: Text(
            KidTLanguageScope.tr(context, 'account_updates'),
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: DriverTheme.inkDark,
            ),
          ),
        ),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 14),
          decoration: DriverTheme.cardDecoration(radius: 18),
          child: Column(
            children: [
              Row(
                children: [
                  _gridIconTile(
                    key: const Key('profile_menu_edit_profile'),
                    icon: Icons.person_outline_rounded,
                    iconBg: DriverTheme.softMint,
                    iconColor: DriverTheme.onPrimary,
                    label: KidTLanguageScope.tr(context, 'profile_short'),
                    onTap: _openProfileUpdateSheet,
                  ),
                  _gridIconTile(
                    key: const Key('profile_menu_kyc'),
                    icon: Icons.verified_user_outlined,
                    iconBg: DriverTheme.headerStart,
                    iconColor: DriverTheme.vibrantMint,
                    label: KidTLanguageScope.tr(context, 'kyc_short'),
                    onTap: _openKycSheet,
                  ),
                  _gridIconTile(
                    key: const Key('profile_menu_bank'),
                    icon: Icons.account_balance_outlined,
                    iconBg: DriverTheme.softMint,
                    iconColor: DriverTheme.onPrimary,
                    label: KidTLanguageScope.tr(context, 'bank_short'),
                    onTap: _openBankDetailsSheet,
                  ),
                  _gridIconTile(
                    key: const Key('profile_menu_upi'),
                    icon: Icons.qr_code_2_rounded,
                    iconBg: DriverTheme.headerStart,
                    iconColor: DriverTheme.vibrantMint,
                    label: KidTLanguageScope.tr(context, 'upi_short'),
                    onTap: _openUpiSheet,
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  _gridIconTile(
                    key: const Key('profile_menu_route'),
                    icon: Icons.alt_route_rounded,
                    iconBg: DriverTheme.headerStart,
                    iconColor: DriverTheme.vibrantMint,
                    label: KidTLanguageScope.tr(context, 'route'),
                    onTap: _openRouteManagerSheet,
                  ),
                  _gridIconTile(
                    key: const Key('profile_menu_auto'),
                    icon: Icons.electric_rickshaw_outlined,
                    iconBg: DriverTheme.softMint,
                    iconColor: DriverTheme.onPrimary,
                    label: KidTLanguageScope.tr(context, 'auto_short'),
                    onTap: _openAutoUpdatesSheet,
                  ),
                  _gridIconTile(
                    key: const Key('profile_menu_devices'),
                    icon: Icons.devices_rounded,
                    iconBg: DriverTheme.headerStart,
                    iconColor: DriverTheme.vibrantMint,
                    label: KidTLanguageScope.tr(context, 'devices_short'),
                    onTap: _openDevicesSheet,
                  ),
                  _gridIconTile(
                    key: const Key('profile_menu_more'),
                    icon: Icons.tune_rounded,
                    iconBg: DriverTheme.softMint,
                    iconColor: DriverTheme.onPrimary,
                    label: KidTLanguageScope.tr(context, 'more_short'),
                    onTap: _openMoreSheet,
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),

        // 3. Auto-Rickshaw Details Card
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
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        CircleAvatar(
                          radius: 16,
                          backgroundColor: DriverTheme.softMint,
                          child: Icon(
                            Icons.electric_rickshaw,
                            color: DriverTheme.onPrimary,
                            size: 18,
                          ),
                        ),
                        SizedBox(width: 10),
                        Text(
                          KidTLanguageScope.tr(context, 'auto_details'),
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: DriverTheme.inkDark,
                          ),
                        ),
                      ],
                    ),
                    TextButton(
                      onPressed: _openAutoUpdatesSheet,
                      child: Text(
                        'Edit',
                        style: TextStyle(
                          fontWeight: FontWeight.w800,
                          color: DriverTheme.inkDark,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  _autoReg,
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
                Text(
                  '$_autoModel · $_fuelType · $_seatCapacity',
                  style: TextStyle(
                    fontSize: 13,
                    color: DriverTheme.inkBody,
                  ),
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    _docChip('Permit Active', _permitValid),
                    _docChip('Insurance Valid', _insuranceValid),
                    _docChip('Fitness Valid', _fitnessValid),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),

        // 4. Earnings Summary Card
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
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    CircleAvatar(
                      radius: 16,
                      backgroundColor: DriverTheme.softMint,
                      child: Icon(
                        Icons.account_balance_wallet_outlined,
                        color: DriverTheme.onPrimary,
                        size: 18,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Text(
                      KidTLanguageScope.tr(context, 'earnings_summary'),
                      style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        color: DriverTheme.inkDark,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    _metricBox(
                      widget.demoMode ? '₹${earnings.todayInr}' : 'Live',
                      KidTLanguageScope.tr(context, 'today'),
                    ),
                    const SizedBox(width: 10),
                    _metricBox(
                      widget.demoMode ? '₹${earnings.weekInr}' : '--',
                      KidTLanguageScope.tr(context, 'this_week'),
                    ),
                    const SizedBox(width: 10),
                    _metricBox(
                      widget.demoMode ? '₹${earnings.pendingPayoutInr}' : '--',
                      KidTLanguageScope.tr(context, 'pending_payout'),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Text(
                  widget.demoMode
                      ? 'Completed rides today: ${earnings.completedRidesToday} · ₹11/child monthly bonus paid to $_upiId'
                      : 'Earnings and ₹11/child payouts sync automatically to $_upiId.',
                  style: TextStyle(
                    fontSize: 12,
                    color: DriverTheme.inkMuted,
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),

        // 5. Sign Out / Exit Demo
        OutlinedButton.icon(
          style: OutlinedButton.styleFrom(
            foregroundColor: DriverTheme.inkDark,
            side: BorderSide(color: DriverTheme.cardBorder),
            minimumSize: const Size.fromHeight(48),
            shape: DriverTheme.pillShape,
          ),
          onPressed: widget.onSignOut,
          icon: const Icon(Icons.logout),
          label: Text(
            widget.demoMode
                ? 'Exit Simulated Demo Mode'
                : KidTLanguageScope.tr(context, 'sign_out'),
          ),
        ),
      ],
    );
  }

  // ===========================================================================
  // INTERACTIVE BOTTOM-SHEET EDITORS
  // ===========================================================================

  Future<void> _openSheet({
    required String title,
    required String subtitle,
    required Widget Function(BuildContext ctx, StateSetter setSheetState) body,
  }) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: DriverTheme.cardWhite,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) => Padding(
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
                    width: 42,
                    height: 4,
                    decoration: BoxDecoration(
                      color: DriverTheme.cardBorder,
                      borderRadius: BorderRadius.circular(999),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Text(
                  title,
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w800,
                    color: DriverTheme.inkDark,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  subtitle,
                  style: TextStyle(
                    fontSize: 12,
                    color: DriverTheme.inkMuted,
                  ),
                ),
                const SizedBox(height: 16),
                body(ctx, setSheetState),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _openProfileUpdateSheet() {
    showDriverProfileUpdateDrawer(
      context: context,
      initialName: _fullName,
      initialPhone: _phone,
      initialEmail: _email,
      initialEmergencyContact: _emergencyContact,
      initialLanguage: _language,
      onSave: ({
        required fullName,
        required phone,
        required email,
        required emergencyContact,
        required language,
      }) async {
        if (widget.onProfileSaved != null) {
          await widget.onProfileSaved!(
            fullName: fullName,
            phone: phone,
            email: email,
            emergencyContact: emergencyContact,
            language: language,
          );
        }
        if (!mounted) return;
        setState(() {
          if (fullName.isNotEmpty) _fullName = fullName;
          if (phone.isNotEmpty) _phone = phone;
          _email = email;
          _emergencyContact = emergencyContact;
          _language = language;
        });
        if (fullName.isNotEmpty) {
          widget.onProfileNameChanged(fullName);
        }
        KidTLanguageScope.maybeOf(context)?.setLanguageByCode(language);
        _notifySaved('Profile updated ✓');
      },
    );
  }

  void _openKycSheet() {
    showDriverKycDrawer(
      context: context,
      initialAadhaarMasked: _aadhaarMasked,
      initialPanNumber: _panNumber,
      initialLicenseNumber: _licenseNumber,
      initialLicenseExpiry: _licenseExpiry,
      onSave: ({
        required aadhaarMasked,
        required panNumber,
        required licenseNumber,
        required licenseExpiry,
      }) async {
        if (widget.onKycSaved != null) {
          await widget.onKycSaved!(
            aadhaarMasked: aadhaarMasked,
            panNumber: panNumber,
            licenseNumber: licenseNumber,
            licenseExpiry: licenseExpiry,
          );
        }
        if (!mounted) return;
        setState(() {
          _aadhaarMasked = aadhaarMasked;
          _panNumber = panNumber;
          _licenseNumber = licenseNumber;
          _licenseExpiry = licenseExpiry;
          _kycVerified = true;
        });
        _notifySaved('KYC details submitted & updated ✓');
      },
    );
  }

  void _openBankDetailsSheet() {
    final holderCtrl = TextEditingController(text: _accountHolder);
    final bankCtrl = TextEditingController(text: _bankName);
    final accCtrl = TextEditingController(text: _accountMasked);
    final ifscCtrl = TextEditingController(text: _ifscCode);

    _openSheet(
      title: 'Bank Details',
      subtitle: 'Receive monthly ₹11/child rewards & referral payouts securely.',
      body: (ctx, _) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(
            controller: holderCtrl,
            decoration: const InputDecoration(
              labelText: 'Account Holder Name',
              prefixIcon: Icon(Icons.person_outline),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: bankCtrl,
            decoration: const InputDecoration(
              labelText: 'Bank Name',
              prefixIcon: Icon(Icons.account_balance_outlined),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: accCtrl,
            decoration: const InputDecoration(
              labelText: 'Account Number',
              prefixIcon: Icon(Icons.numbers_rounded),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: ifscCtrl,
            textCapitalization: TextCapitalization.characters,
            decoration: const InputDecoration(
              labelText: 'IFSC Code',
              prefixIcon: Icon(Icons.code_rounded),
            ),
          ),
          const SizedBox(height: 18),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: DriverTheme.vibrantMint,
              foregroundColor: DriverTheme.onPrimary,
              minimumSize: const Size.fromHeight(50),
              shape: DriverTheme.pillShape,
            ),
            onPressed: () {
              setState(() {
                _accountHolder = holderCtrl.text.trim();
                _bankName = bankCtrl.text.trim();
                _accountMasked = accCtrl.text.trim();
                _ifscCode = ifscCtrl.text.trim().toUpperCase();
              });
              Navigator.of(ctx).pop();
              _notifySaved('Bank details updated ✓');
            },
            child: const Text(
              'Save Bank Details',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );
  }

  void _openUpiSheet() {
    final upiCtrl = TextEditingController(text: _upiId);
    String selectedProvider = _upiProvider;
    bool autoPayout = _autoPayoutEnabled;

    _openSheet(
      title: 'UPI Updates',
      subtitle: 'Instant monthly ₹11/child bonus credits directly to your UPI ID.',
      body: (ctx, setSheetState) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(
            controller: upiCtrl,
            decoration: const InputDecoration(
              labelText: 'UPI ID',
              hintText: 'name@upi',
              prefixIcon: Icon(Icons.alternate_email_rounded),
            ),
          ),
          const SizedBox(height: 14),
          Text(
            'Preferred UPI App',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: DriverTheme.vibrantMint,
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: ['PhonePe', 'Google Pay', 'Paytm', 'BHIM UPI']
                .map(
                  (p) => ChoiceChip(
                    label: Text(p),
                    selected: selectedProvider == p,
                    onSelected: (_) => setSheetState(() => selectedProvider = p),
                  ),
                )
                .toList(),
          ),
          const SizedBox(height: 10),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text(
              'Enable Monthly Auto-Payout',
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
            ),
            subtitle: const Text(
              'Auto-transfer ₹11/child bonus every month',
              style: TextStyle(fontSize: 11),
            ),
            value: autoPayout,
            activeTrackColor: DriverTheme.vibrantMint,
            onChanged: (v) => setSheetState(() => autoPayout = v),
          ),
          const SizedBox(height: 12),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: DriverTheme.vibrantMint,
              foregroundColor: DriverTheme.onPrimary,
              minimumSize: const Size.fromHeight(50),
              shape: DriverTheme.pillShape,
            ),
            onPressed: () {
              setState(() {
                if (upiCtrl.text.trim().isNotEmpty) _upiId = upiCtrl.text.trim();
                _upiProvider = selectedProvider;
                _autoPayoutEnabled = autoPayout;
              });
              Navigator.of(ctx).pop();
              _notifySaved('UPI ID updated to $_upiId ✓');
            },
            child: const Text(
              'Save UPI Details',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );
  }

  void _openRouteManagerSheet() {
    _openSheet(
      title: 'Route',
      subtitle:
          'Add a new route or tap any saved route to pin/insert stops between 2 stops.',
      body: (ctx, _) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          FilledButton.icon(
            key: const Key('btn_add_new_route_from_profile'),
            style: FilledButton.styleFrom(
              backgroundColor: DriverTheme.vibrantMint,
              foregroundColor: DriverTheme.onPrimary,
              minimumSize: const Size.fromHeight(48),
              shape: DriverTheme.pillShape,
            ),
            onPressed: () {
              Navigator.of(ctx).pop();
              Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => RouteMapBuilderScreen(
                    initialRouteName: 'Route ${widget.routes.length + 1}',
                    onDriverLocationUpdated: widget.onDriverLocationUpdated,
                    onSaveRoute: (newRoute) {
                      widget.onAddRoute(newRoute);
                      _notifySaved(
                        'Route "${newRoute.name}" (${newRoute.stops.length} stops) saved ✓',
                      );
                    },
                  ),
                ),
              );
            },
            icon: const Icon(Icons.add_location_alt_rounded, size: 19),
            label: const Text(
              'Add New Route',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Saved Routes (Tap to Edit or Insert Stop)',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w800,
              color: DriverTheme.inkMuted,
            ),
          ),
          const SizedBox(height: 8),
          if (widget.routes.isEmpty)
            Padding(
              padding: EdgeInsets.symmetric(vertical: 16),
              child: Text(
                'No routes yet. Tap "Add New Route" to pin your stops on the map.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12.5, color: DriverTheme.inkMuted),
              ),
            )
          else
            ...widget.routes.map(
              (route) => InkWell(
                key: Key('btn_edit_route_${route.id}'),
                borderRadius: BorderRadius.circular(14),
                onTap: () {
                  Navigator.of(ctx).pop();
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => RouteMapBuilderScreen(
                        existingRoute: route,
                        onDriverLocationUpdated: widget.onDriverLocationUpdated,
                        onSaveRoute: (updatedRoute) {
                          widget.onUpdateRoute(updatedRoute);
                          _notifySaved(
                            'Route "${updatedRoute.name}" updated (${updatedRoute.stops.length} stops) ✓',
                          );
                        },
                      ),
                    ),
                  );
                },
                child: Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 12,
                  ),
                  decoration: BoxDecoration(
                    color: DriverTheme.cardElevated,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: DriverTheme.cardBorder),
                  ),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 18,
                        backgroundColor: DriverTheme.softLavender,
                        child: Icon(
                          Icons.alt_route_rounded,
                          color: DriverTheme.vibrantMint,
                          size: 18,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              route.name,
                              style: TextStyle(
                                fontSize: 14,
                                fontWeight: FontWeight.w800,
                                color: DriverTheme.inkDark,
                              ),
                            ),
                            const SizedBox(height: 2),
                            Text(
                              '${route.stops.length} stops · ${route.totalStudents} kids',
                              style: TextStyle(
                                fontSize: 11.5,
                                color: DriverTheme.inkMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'Edit Stops',
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.vibrantMint,
                            ),
                          ),
                          SizedBox(width: 2),
                          Icon(
                            Icons.chevron_right_rounded,
                            color: DriverTheme.vibrantMint,
                            size: 18,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  void _openAutoUpdatesSheet() {
    final regCtrl = TextEditingController(text: _autoReg);
    final modelCtrl = TextEditingController(text: _autoModel);
    final capCtrl = TextEditingController(text: _seatCapacity);
    String fuel = _fuelType;
    bool permit = _permitValid;
    bool insurance = _insuranceValid;
    bool fitness = _fitnessValid;

    _openSheet(
      title: 'Auto Updates',
      subtitle: 'Update your auto-rickshaw details & document validity.',
      body: (ctx, setSheetState) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(
            controller: regCtrl,
            textCapitalization: TextCapitalization.characters,
            decoration: const InputDecoration(
              labelText: 'Registration Number',
              prefixIcon: Icon(Icons.electric_rickshaw_outlined),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: modelCtrl,
            decoration: const InputDecoration(
              labelText: 'Make & Model',
              prefixIcon: Icon(Icons.directions_car_outlined),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: capCtrl,
            decoration: const InputDecoration(
              labelText: 'Seating Capacity',
              prefixIcon: Icon(Icons.groups_outlined),
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            children: ['CNG', 'Electric', 'Petrol', 'LPG']
                .map(
                  (f) => ChoiceChip(
                    label: Text(f),
                    selected: fuel == f,
                    onSelected: (_) => setSheetState(() => fuel = f),
                  ),
                )
                .toList(),
          ),
          const SizedBox(height: 8),
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('Permit Active', style: TextStyle(fontSize: 13)),
            value: permit,
            activeColor: DriverTheme.vibrantMint,
            onChanged: (v) => setSheetState(() => permit = v ?? false),
          ),
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('Insurance Valid', style: TextStyle(fontSize: 13)),
            value: insurance,
            activeColor: DriverTheme.vibrantMint,
            onChanged: (v) => setSheetState(() => insurance = v ?? false),
          ),
          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('Fitness Certificate Valid', style: TextStyle(fontSize: 13)),
            value: fitness,
            activeColor: DriverTheme.vibrantMint,
            onChanged: (v) => setSheetState(() => fitness = v ?? false),
          ),
          const SizedBox(height: 12),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: DriverTheme.vibrantMint,
              foregroundColor: DriverTheme.onPrimary,
              minimumSize: const Size.fromHeight(50),
              shape: DriverTheme.pillShape,
            ),
            onPressed: () {
              final nextReg = regCtrl.text.trim().toUpperCase();
              setState(() {
                if (nextReg.isNotEmpty) _autoReg = nextReg;
                _autoModel = modelCtrl.text.trim();
                _seatCapacity = capCtrl.text.trim();
                _fuelType = fuel;
                _permitValid = permit;
                _insuranceValid = insurance;
                _fitnessValid = fitness;
              });
              if (nextReg.isNotEmpty) {
                widget.onAutoRegChanged(nextReg);
              }
              Navigator.of(ctx).pop();
              _notifySaved('Auto-rickshaw details updated ✓');
            },
            child: const Text(
              'Save Auto Details',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
          ),
        ],
      ),
    );
  }

  void _openDevicesSheet() {
    List<Map<String, dynamic>> sessions = [];
    bool loading = true;
    String? err;
    bool requested = false;

    _openSheet(
      title: 'Logged-in Devices',
      subtitle: 'Manage devices signed into your Kid T Driver account.',
      body: (ctx, setSheetState) {
        if (!requested) {
          requested = true;
          Future(() async {
            try {
              final data = await widget.onLoadSessions?.call() ?? [];
              if (ctx.mounted) {
                setSheetState(() {
                  sessions = data;
                  loading = false;
                });
              }
            } catch (e) {
              if (ctx.mounted) {
                setSheetState(() {
                  err = e.toString();
                  loading = false;
                });
              }
            }
          });
        }

        if (loading) {
          return const Padding(
            padding: EdgeInsets.symmetric(vertical: 24),
            child: Center(child: CircularProgressIndicator()),
          );
        }
        if (err != null) {
          return Text(
            err!,
            style: const TextStyle(color: Colors.redAccent, fontSize: 12),
          );
        }
        if (sessions.isEmpty) {
          return Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Text(
              'No active server sessions found.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12.5, color: DriverTheme.inkMuted),
            ),
          );
        }
        final hasOthers = sessions.any((s) => s['isCurrent'] != true);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ...sessions.map((s) {
              final isCurrent = s['isCurrent'] == true;
              final id = (s['id'] ?? '').toString();
              return Container(
                margin: const EdgeInsets.only(bottom: 10),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFFAF7FD),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: DriverTheme.cardBorder),
                ),
                child: Row(
                  children: [
                    Icon(
                      isCurrent ? Icons.smartphone_rounded : Icons.devices_other,
                      color: DriverTheme.vibrantMint,
                      size: 22,
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            (s['deviceLabel'] ?? 'Device').toString(),
                            style: TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.inkDark,
                            ),
                          ),
                          Text(
                            '${s['ipAddress'] ?? 'Local'} · ${(s['createdAt'] ?? '').toString().split('T').first}',
                            style: TextStyle(
                              fontSize: 11,
                              color: DriverTheme.inkMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (isCurrent)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: DriverTheme.softMint,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          'This device',
                          style: TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w800,
                            color: DriverTheme.mintDark,
                          ),
                        ),
                      )
                    else
                      TextButton(
                        onPressed: () async {
                          await widget.onRevokeSession?.call(id);
                          setSheetState(() {
                            sessions = sessions
                                .where((row) => row['id'] != id)
                                .toList();
                          });
                          _notifySaved('Device logged out ✓');
                        },
                        child: const Text(
                          'Log out',
                          style: TextStyle(
                            color: Colors.redAccent,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                  ],
                ),
              );
            }),
            if (hasOthers) ...[
              const SizedBox(height: 6),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: Colors.redAccent,
                  side: const BorderSide(color: Colors.redAccent),
                  shape: DriverTheme.pillShape,
                ),
                onPressed: () async {
                  final count =
                      await widget.onRevokeOtherSessions?.call() ?? 0;
                  setSheetState(() {
                    sessions = sessions
                        .where((row) => row['isCurrent'] == true)
                        .toList();
                  });
                  _notifySaved('Logged out $count other device(s) ✓');
                },
                icon: const Icon(Icons.logout_rounded, size: 17),
                label: const Text('Log out other devices'),
              ),
            ],
          ],
        );
      },
    );
  }

  void _openMoreSheet() {
    bool sound = _soundAlerts;
    bool voice = _voiceCountdown;

    _openSheet(
      title: 'More Settings & Support',
      subtitle: 'Preferences, safety policies, offline sync & support.',
      body: (ctx, setSheetState) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text(
              'Sound Alerts',
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
            ),
            subtitle: const Text(
              'Play chime on Student ID scan & ride alerts',
              style: TextStyle(fontSize: 11),
            ),
            value: sound,
            activeTrackColor: DriverTheme.vibrantMint,
            onChanged: (v) {
              setSheetState(() => sound = v);
              setState(() => _soundAlerts = v);
            },
          ),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text(
              'Voice Stop Countdown',
              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
            ),
            subtitle: const Text(
              'Announce next stop 2 minutes before arrival',
              style: TextStyle(fontSize: 11),
            ),
            value: voice,
            activeTrackColor: DriverTheme.vibrantMint,
            onChanged: (v) {
              setSheetState(() => voice = v);
              setState(() => _voiceCountdown = v);
            },
          ),
          const Divider(height: 16),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: Icon(Icons.notifications_active_outlined, color: DriverTheme.vibrantMint),
            title: const Text('Safety Alerts & Offline Sync', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: () {
              Navigator.of(ctx).pop();
              widget.onOpenAlerts();
            },
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: const Icon(Icons.card_giftcard_rounded, color: Color(0xFFD97706)),
            title: const Text('Refer Fellow Auto Drivers', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: () {
              Navigator.of(ctx).pop();
              widget.onOpenReferrals();
            },
          ),
          ListTile(
            key: const Key('btn_driver_privacy_policy'),
            contentPadding: EdgeInsets.zero,
            leading: Icon(Icons.privacy_tip_outlined, color: DriverTheme.mintDark),
            title: const Text('Privacy & Child Safety Policy', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
            subtitle: const Text('Active-ride-only GPS · Encrypted records', style: TextStyle(fontSize: 11)),
            trailing: const Icon(Icons.open_in_new_rounded, size: 16),
            onTap: () async {
              Navigator.of(ctx).pop();
              final opened = openExternalUrl(kidTPrivacyPolicyUrl);
              if (!opened) {
                await Clipboard.setData(
                  const ClipboardData(text: kidTPrivacyPolicyUrl),
                );
                _notifySaved('Privacy Policy link copied: $kidTPrivacyPolicyUrl');
              }
            },
          ),
          ListTile(
            key: const Key('btn_driver_payment_policy'),
            contentPadding: EdgeInsets.zero,
            leading: Icon(Icons.payments_outlined, color: DriverTheme.mintDark),
            title: const Text('Payment & Driver Payout Policy', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
            subtitle: const Text('₹0 driver fee · +₹11/child monthly UPI reward', style: TextStyle(fontSize: 11)),
            trailing: const Icon(Icons.open_in_new_rounded, size: 16),
            onTap: () async {
              Navigator.of(ctx).pop();
              final opened = openExternalUrl(kidTPaymentPolicyUrl);
              if (!opened) {
                await Clipboard.setData(
                  const ClipboardData(text: kidTPaymentPolicyUrl),
                );
                _notifySaved('Payment Policy link copied: $kidTPaymentPolicyUrl');
              }
            },
          ),
          ListTile(
            key: const Key('btn_driver_refund_policy'),
            contentPadding: EdgeInsets.zero,
            leading: Icon(Icons.receipt_long_outlined, color: DriverTheme.mintDark),
            title: const Text('Refund & Payout Dispute Policy', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
            subtitle: const Text('Failed UPI retries & payout adjustments', style: TextStyle(fontSize: 11)),
            trailing: const Icon(Icons.open_in_new_rounded, size: 16),
            onTap: () async {
              Navigator.of(ctx).pop();
              final opened = openExternalUrl(kidTRefundPolicyUrl);
              if (!opened) {
                await Clipboard.setData(
                  const ClipboardData(text: kidTRefundPolicyUrl),
                );
                _notifySaved('Refund Policy link copied: $kidTRefundPolicyUrl');
              }
            },
          ),
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: Icon(Icons.support_agent_rounded, color: DriverTheme.vibrantMint),
            title: const Text('Kid T Support', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700)),
            subtitle: const Text('kidt.support@gmail.com · +91 7680980647 · kidt.in', style: TextStyle(fontSize: 11)),
            onTap: () async {
              Navigator.of(ctx).pop();
              await Clipboard.setData(
                const ClipboardData(
                  text:
                      'Kid T Support: kidt.support@gmail.com | +91 7680980647 | https://kidt.in',
                ),
              );
              _notifySaved('Support copied: kidt.support@gmail.com · +91 7680980647');
            },
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // SMALL UI HELPERS
  // ===========================================================================

  Widget _gridIconTile({
    Key? key,
    required IconData icon,
    required Color iconBg,
    required Color iconColor,
    required String label,
    required VoidCallback onTap,
  }) {
    return Expanded(
      child: InkWell(
        key: key,
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 4),
          child: Column(
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(
                  color: iconBg,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Icon(icon, color: iconColor, size: 22),
              ),
              const SizedBox(height: 6),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: DriverTheme.inkDark,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _metricBox(String value, String label) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 6),
        decoration: DriverTheme.cardDecoration(radius: 14),
        child: Column(
          children: [
            Text(
              value,
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w800,
                color: DriverTheme.inkDark,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 11,
                color: DriverTheme.inkMuted,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _verificationRow(String title, String status, bool verified) {
    return Row(
      children: [
        Icon(
          verified ? Icons.check_circle : Icons.schedule,
          size: 16,
          color: verified ? DriverTheme.vibrantMint : DriverTheme.demoAmberBorder,
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            title,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: DriverTheme.inkDark,
            ),
          ),
        ),
        Text(
          status,
          style: TextStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: verified ? DriverTheme.mintDark : DriverTheme.demoAmberText,
          ),
        ),
      ],
    );
  }

  Widget _docChip(String label, bool valid) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: valid ? DriverTheme.softMint : DriverTheme.alertRedSurface,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            valid ? Icons.check_circle : Icons.warning_amber_rounded,
            size: 13,
            color: valid ? DriverTheme.vibrantMint : DriverTheme.alertRed,
          ),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w700,
              color: valid ? DriverTheme.mintDark : DriverTheme.alertRed,
            ),
          ),
        ],
      ),
    );
  }
}
