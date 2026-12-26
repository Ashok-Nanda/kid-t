import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/theme/parent_theme.dart';
import '../../shared/widgets/parent_toast.dart';
import '../book_ride/attach_auto_driver_screen.dart';

/// Full-screen Add Child UI/UX designed around Student ID Card Scan identification
/// with Home-screen spatial rhythm:
/// - Clean light SafeArea header + 3-step setup strip
/// - Child latest photo + live ID card identity preview
/// - Essential required fields: Child Full Name (from ID card), Student ID Card Code,
///   Parent Name, and existing Parent Mobile Number with inline Edit icon
/// - Optional additional details (Institute, Class/Grade, Age, Care Notes)
/// - Save -> auto-redirects to AttachAutoDriverScreen
class AddChildScreen extends StatefulWidget {
  const AddChildScreen({
    super.key,
    required this.apiClient,
    required this.initialParentName,
    required this.initialParentPhone,
    required this.onCreateChildRemote,
    required this.onParentProfileUpdated,
    required this.onFlowCompleted,
  });

  final KidTApiClient apiClient;
  final String initialParentName;
  final String? initialParentPhone;
  final Future<ParentChildProfile> Function({
    required String fullName,
    String? studentCode,
    String? careNotes,
    String relationship,
  }) onCreateChildRemote;
  final void Function({required String displayName, String? phone})
      onParentProfileUpdated;
  final Future<void> Function() onFlowCompleted;

  @override
  State<AddChildScreen> createState() => _AddChildScreenState();
}

class _AddChildScreenState extends State<AddChildScreen> {
  static final RegExp _indianMobileRegex = RegExp(r'^[6-9]\d{9}$');

  final _childNameCtrl = TextEditingController();
  final _studentCodeCtrl = TextEditingController();
  late final TextEditingController _parentNameCtrl;
  late final TextEditingController _parentPhoneCtrl;
  final _phoneFocusNode = FocusNode();

  // Optional details (not required)
  final _schoolOrCenterCtrl = TextEditingController();
  final _gradeCtrl = TextEditingController();
  final _ageCtrl = TextEditingController();
  final _careNotesCtrl = TextEditingController();

  final ImagePicker _imagePicker = ImagePicker();

  bool _editingPhone = false;
  bool _showGuardianFields = true;
  bool _showOptionalDetails = false;
  bool _saving = false;
  bool _pickingPhoto = false;
  Uint8List? _childPhotoBytes;
  String? _childPhotoName;

  @override
  void initState() {
    super.initState();
    final rawName = widget.initialParentName.trim();
    final isDefaultName = rawName.isEmpty ||
        RegExp(r'^parent(\s+\d+)?$', caseSensitive: false).hasMatch(rawName);
    _parentNameCtrl = TextEditingController(
      text: isDefaultName ? '' : rawName,
    );
    final rawDigits =
        (widget.initialParentPhone ?? '').replaceAll(RegExp(r'\D'), '');
    final last10 = rawDigits.length >= 10
        ? rawDigits.substring(rawDigits.length - 10)
        : rawDigits;
    _parentPhoneCtrl = TextEditingController(text: last10);
    _editingPhone = last10.isEmpty;
    // Only collapse guardian details when both real name and 10-digit phone are already saved
    _showGuardianFields = isDefaultName || last10.length < 10;

    _childNameCtrl.addListener(_onPreviewChanged);
    _studentCodeCtrl.addListener(_onPreviewChanged);
  }

  void _onPreviewChanged() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _childNameCtrl.removeListener(_onPreviewChanged);
    _studentCodeCtrl.removeListener(_onPreviewChanged);
    _childNameCtrl.dispose();
    _studentCodeCtrl.dispose();
    _parentNameCtrl.dispose();
    _parentPhoneCtrl.dispose();
    _schoolOrCenterCtrl.dispose();
    _gradeCtrl.dispose();
    _ageCtrl.dispose();
    _careNotesCtrl.dispose();
    _phoneFocusNode.dispose();
    super.dispose();
  }

  Future<void> _pickChildPhoto() async {
    if (_saving || _pickingPhoto) return;
    final choice = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: ParentTheme.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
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
              const SizedBox(height: 14),
              const Text(
                'Child Photo',
                style: TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: ParentTheme.textPrimary,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Choose a clear front-facing photo to help the auto driver verify your child.',
                style: TextStyle(
                  fontSize: 12.5,
                  color: ParentTheme.textSecondary,
                ),
              ),
              const SizedBox(height: 14),
              ListTile(
                key: const Key('btn_photo_source_camera'),
                minTileHeight: 52,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
                leading: const Icon(
                  Icons.photo_camera_outlined,
                  color: ParentTheme.deepPlum,
                ),
                title: const Text(
                  'Take Photo',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                onTap: () => Navigator.of(ctx).pop('camera'),
              ),
              ListTile(
                key: const Key('btn_photo_source_gallery'),
                minTileHeight: 52,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
                leading: const Icon(
                  Icons.photo_library_outlined,
                  color: ParentTheme.deepPlum,
                ),
                title: const Text(
                  'Choose from Gallery',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                onTap: () => Navigator.of(ctx).pop('gallery'),
              ),
              if (_childPhotoBytes != null)
                ListTile(
                  key: const Key('btn_photo_remove'),
                  minTileHeight: 52,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                  leading: const Icon(
                    Icons.delete_outline_rounded,
                    color: ParentTheme.redText,
                  ),
                  title: const Text(
                    'Remove Photo',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: ParentTheme.redText,
                    ),
                  ),
                  onTap: () => Navigator.of(ctx).pop('remove'),
                ),
            ],
          ),
        ),
      ),
    );

    if (choice == null || !mounted) return;
    if (choice == 'remove') {
      setState(() {
        _childPhotoBytes = null;
        _childPhotoName = null;
      });
      return;
    }

    setState(() => _pickingPhoto = true);
    try {
      final picked = await _imagePicker.pickImage(
        source: choice == 'camera' ? ImageSource.camera : ImageSource.gallery,
        maxWidth: 720,
        maxHeight: 720,
        imageQuality: 82,
      );
      if (picked == null || !mounted) return;
      final bytes = await picked.readAsBytes();
      if (!mounted) return;
      setState(() {
        _childPhotoBytes = bytes;
        _childPhotoName = picked.name;
      });
      ParentToast.showSuccess(
        context,
        'Child photo selected for ID card verification.',
      );
    } on PlatformException catch (e) {
      if (!mounted) return;
      ParentToast.showError(
        context,
        e.message?.isNotEmpty == true
            ? 'Could not access photo: ${e.message}'
            : 'Camera or photo library permission was denied.',
      );
    } catch (_) {
      if (!mounted) return;
      ParentToast.showError(
        context,
        'Unable to select photo right now. Please try again.',
      );
    } finally {
      if (mounted) setState(() => _pickingPhoto = false);
    }
  }

  String _composeOptionalNotes() {
    final parts = <String>[];
    if (_schoolOrCenterCtrl.text.trim().isNotEmpty) {
      parts.add('Institute: ${_schoolOrCenterCtrl.text.trim()}');
    }
    if (_gradeCtrl.text.trim().isNotEmpty) {
      parts.add('Class: ${_gradeCtrl.text.trim()}');
    }
    if (_ageCtrl.text.trim().isNotEmpty) {
      parts.add('Age: ${_ageCtrl.text.trim()}');
    }
    if (_careNotesCtrl.text.trim().isNotEmpty) {
      parts.add(_careNotesCtrl.text.trim());
    }
    if (_childPhotoBytes != null) {
      parts.add('Photo selected (${_childPhotoName ?? 'image'})');
    }
    return parts.isEmpty ? 'Verified ID scan child profile' : parts.join(' · ');
  }

  Future<void> _saveAndContinue() async {
    final childName = _childNameCtrl.text.trim();
    final parentName = _parentNameCtrl.text.trim();
    final phoneDigits = _parentPhoneCtrl.text.replaceAll(RegExp(r'\D'), '');

    if (childName.length < 2) {
      ParentToast.showWarning(
        context,
        'Enter your child’s full name as on the ID card.',
      );
      return;
    }
    if (parentName.length < 2) {
      ParentToast.showWarning(context, 'Enter parent full name.');
      return;
    }
    if (phoneDigits.isNotEmpty && !_indianMobileRegex.hasMatch(phoneDigits)) {
      ParentToast.showWarning(
        context,
        'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
      );
      return;
    }

    setState(() => _saving = true);

    try {
      final normalizedPhone =
          phoneDigits.length == 10 ? '+91$phoneDigits' : null;

      await widget.apiClient.updateParentProfile(
        displayName: parentName,
        phone: normalizedPhone,
      );
      widget.onParentProfileUpdated(
        displayName: parentName,
        phone: normalizedPhone,
      );

      final created = await widget.onCreateChildRemote(
        fullName: childName,
        studentCode: _studentCodeCtrl.text.trim().isEmpty
            ? null
            : _studentCodeCtrl.text.trim().toUpperCase(),
        careNotes: _composeOptionalNotes(),
        relationship: 'Parent',
      );

      if (!mounted) return;
      await Navigator.of(context).pushReplacement<void, void>(
        MaterialPageRoute<void>(
          builder: (_) => AttachAutoDriverScreen(
            apiClient: widget.apiClient,
            child: created,
            onFlowCompleted: widget.onFlowCompleted,
          ),
        ),
      );
    } catch (e) {
      if (mounted) {
        ParentToast.showError(context, e.toString());
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final previewName = _childNameCtrl.text.trim().isEmpty
        ? 'Child Name'
        : _childNameCtrl.text.trim();
    final previewCode = _studentCodeCtrl.text.trim().isEmpty
        ? 'AUTO-ID'
        : _studentCodeCtrl.text.trim().toUpperCase();

    return Scaffold(
      backgroundColor: ParentTheme.surfaceCanvas,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.only(bottom: 32),
          children: [
            // Clean Editorial Header matching full app typography & 20px gutter
            EditorialHeader(
              title: 'Add Child',
              subtitle: 'Step 1 of 3 · Add Child',
              leading: IconButton(
                onPressed: () => Navigator.of(context).pop(),
                constraints: const BoxConstraints(
                  minWidth: 48,
                  minHeight: 48,
                ),
                icon: const Icon(
                  Icons.arrow_back_rounded,
                  color: ParentTheme.ink,
                ),
                tooltip: 'Back',
              ),
            ),

            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // 3-Step Setup Progress Indicator
                  Row(
                    children: [
                      _stepChip(
                        step: '1',
                        label: 'Add Child',
                        active: true,
                      ),
                      const SizedBox(width: 8),
                      _stepChip(
                        step: '2',
                        label: 'Auto Driver',
                        active: false,
                      ),
                      const SizedBox(width: 8),
                      _stepChip(
                        step: '3',
                        label: 'Route Stops',
                        active: false,
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Top ID Card Scan Identity + Child Latest Photo Card
                  ParentSurfaceCard(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        Semantics(
                          button: true,
                          label: _childPhotoBytes != null
                              ? 'Change child photo'
                              : 'Add child photo',
                          child: InkWell(
                            key: const Key('btn_pick_child_latest_pic'),
                            borderRadius: BorderRadius.circular(42),
                            onTap: (_saving || _pickingPhoto)
                                ? null
                                : _pickChildPhoto,
                            child: Stack(
                              children: [
                                Container(
                                  width: 76,
                                  height: 76,
                                  decoration: BoxDecoration(
                                    color: _childPhotoBytes != null
                                        ? ParentTheme.softGreenBg
                                        : ParentTheme.surfaceCanvas,
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: _childPhotoBytes != null
                                          ? ParentTheme.vibrantMint
                                          : ParentTheme.cardBorder,
                                      width: 2,
                                    ),
                                  ),
                                  child: _pickingPhoto
                                      ? const Center(
                                          child: SizedBox(
                                            width: 22,
                                            height: 22,
                                            child: CircularProgressIndicator(
                                              strokeWidth: 2.2,
                                            ),
                                          ),
                                        )
                                      : _childPhotoBytes != null
                                          ? ClipOval(
                                              child: Image.memory(
                                                _childPhotoBytes!,
                                                width: 72,
                                                height: 72,
                                                fit: BoxFit.cover,
                                              ),
                                            )
                                          : const Icon(
                                              Icons.add_a_photo_outlined,
                                              size: 28,
                                              color: ParentTheme.deepPlum,
                                            ),
                                ),
                                Positioned(
                                  right: 0,
                                  bottom: 0,
                                  child: Container(
                                    width: 24,
                                    height: 24,
                                    decoration: BoxDecoration(
                                      color: ParentTheme.deepPlum,
                                      shape: BoxShape.circle,
                                      border: Border.all(
                                        color: Colors.white,
                                        width: 2,
                                      ),
                                    ),
                                    child: const Icon(
                                      Icons.camera_alt_rounded,
                                      size: 12,
                                      color: Colors.white,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Row(
                                children: [
                                  Icon(
                                    Icons.qr_code_scanner_rounded,
                                    size: 16,
                                    color: ParentTheme.vibrantMint,
                                  ),
                                  SizedBox(width: 5),
                                  Text(
                                    'ID Card Scan Profile',
                                    style: TextStyle(
                                      fontSize: 14.5,
                                      fontWeight: FontWeight.w800,
                                      color: ParentTheme.textPrimary,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text(
                                _childPhotoBytes != null
                                    ? 'Photo selected · Tap to change or remove.'
                                    : 'Add a clear photo & copy exact name from Student ID Card for instant driver scan matching.',
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: ParentTheme.textSecondary,
                                  height: 1.35,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 10,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: ParentTheme.softLavender,
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Text(
                                  '$previewName · $previewCode',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 11,
                                    fontWeight: FontWeight.w800,
                                    color: ParentTheme.deepPlum,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),

                  // Essential Required Fields Card
                  const SectionHeader(title: 'Child & Parent Details'),
                  const SizedBox(height: 10),
                  ParentSurfaceCard(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        TextField(
                          key: const Key('field_add_child_name'),
                          controller: _childNameCtrl,
                          enabled: !_saving,
                          textCapitalization: TextCapitalization.words,
                          decoration: InputDecoration(
                            labelText: 'Child Full Name *',
                            helperText: 'Copy exact name from Child ID Card',
                            filled: true,
                            fillColor: ParentTheme.surfaceCanvas,
                            prefixIcon: const Icon(Icons.badge_outlined),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                        ),
                        const SizedBox(height: 16),
                        TextField(
                          key: const Key('field_add_child_id_code'),
                          controller: _studentCodeCtrl,
                          enabled: !_saving,
                          textCapitalization: TextCapitalization.characters,
                          decoration: InputDecoration(
                            labelText: 'Student ID Card Code (For ID Scan)',
                            hintText: 'e.g. KID-101 or School Roll / ID No.',
                            helperText:
                                'Matches your child automatically when driver scans ID card',
                            filled: true,
                            fillColor: ParentTheme.surfaceCanvas,
                            prefixIcon: const Icon(Icons.qr_code_2_rounded),
                            border: OutlineInputBorder(
                              borderRadius: BorderRadius.circular(14),
                            ),
                          ),
                        ),
                        const SizedBox(height: 16),
                        if (!_showGuardianFields)
                          Container(
                            key: const Key('card_guardian_summary_compact'),
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 10,
                            ),
                            decoration: BoxDecoration(
                              color: ParentTheme.surfaceCanvas,
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: ParentTheme.border),
                            ),
                            child: Row(
                              children: [
                                const Icon(
                                  Icons.verified_user_outlined,
                                  size: 18,
                                  color: ParentTheme.deepPlum,
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      const Text(
                                        'Guardian on File',
                                        style: TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w700,
                                          color: ParentTheme.textSecondary,
                                        ),
                                      ),
                                      Text(
                                        '${_parentNameCtrl.text.trim()} · +91 ${_parentPhoneCtrl.text.trim()}',
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 13.5,
                                          fontWeight: FontWeight.w700,
                                          color: ParentTheme.textPrimary,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                TextButton(
                                  key: const Key('btn_edit_guardian_summary'),
                                  style: TextButton.styleFrom(
                                    minimumSize: const Size(48, 44),
                                  ),
                                  onPressed: _saving
                                      ? null
                                      : () => setState(
                                            () => _showGuardianFields = true,
                                          ),
                                  child: const Text('Edit'),
                                ),
                              ],
                            ),
                          )
                        else ...[
                          TextField(
                            key: const Key('field_add_parent_name'),
                            controller: _parentNameCtrl,
                            enabled: !_saving,
                            textCapitalization: TextCapitalization.words,
                            decoration: InputDecoration(
                              labelText: 'Parent Name *',
                              filled: true,
                              fillColor: ParentTheme.surfaceCanvas,
                              prefixIcon:
                                  const Icon(Icons.person_outline_rounded),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                            ),
                          ),
                          const SizedBox(height: 16),
                          TextField(
                            key: const Key('field_add_parent_mobile'),
                            controller: _parentPhoneCtrl,
                            focusNode: _phoneFocusNode,
                            readOnly: !_editingPhone || _saving,
                            keyboardType: TextInputType.number,
                            maxLength: 10,
                            inputFormatters: [
                              FilteringTextInputFormatter.digitsOnly,
                              LengthLimitingTextInputFormatter(10),
                            ],
                            decoration: InputDecoration(
                              labelText: 'Parent Mobile Number',
                              counterText: '',
                              prefixText: '+91 ',
                              filled: true,
                              fillColor: ParentTheme.surfaceCanvas,
                              prefixIcon:
                                  const Icon(Icons.phone_android_rounded),
                              suffixIcon: IconButton(
                                key: const Key('btn_edit_parent_mobile'),
                                tooltip: _editingPhone
                                    ? 'Done editing'
                                    : 'Edit mobile number',
                                onPressed: _saving
                                    ? null
                                    : () {
                                        setState(
                                          () => _editingPhone = !_editingPhone,
                                        );
                                        if (_editingPhone) {
                                          WidgetsBinding.instance
                                              .addPostFrameCallback((_) {
                                            if (mounted) {
                                              _phoneFocusNode.requestFocus();
                                            }
                                          });
                                        }
                                      },
                                icon: Icon(
                                  _editingPhone
                                      ? Icons.check_rounded
                                      : Icons.edit_rounded,
                                  color: ParentTheme.deepPlum,
                                ),
                              ),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(14),
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),

                  // Optional Additional Details (Expandable, NOT required)
                  ParentSurfaceCard(
                    padding: EdgeInsets.zero,
                    child: Column(
                      children: [
                        ListTile(
                          key: const Key('btn_toggle_optional_child_details'),
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 4,
                          ),
                          onTap: () => setState(
                            () => _showOptionalDetails = !_showOptionalDetails,
                          ),
                          leading: Container(
                            width: 38,
                            height: 38,
                            decoration: const BoxDecoration(
                              color: ParentTheme.softLavender,
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.tune_rounded,
                              color: ParentTheme.deepPlum,
                              size: 20,
                            ),
                          ),
                          title: const Text(
                            'Other Details (Optional)',
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.w800,
                              color: ParentTheme.textPrimary,
                            ),
                          ),
                          subtitle: const Text(
                            'Institute name, class/grade, age & care notes',
                            style: TextStyle(
                              fontSize: 12,
                              color: ParentTheme.textMuted,
                            ),
                          ),
                          trailing: Icon(
                            _showOptionalDetails
                                ? Icons.keyboard_arrow_up_rounded
                                : Icons.keyboard_arrow_down_rounded,
                          ),
                        ),
                        AnimatedSize(
                          duration: const Duration(milliseconds: 220),
                          curve: Curves.easeOutCubic,
                          child: _showOptionalDetails
                              ? Padding(
                                  padding:
                                      const EdgeInsets.fromLTRB(16, 0, 16, 18),
                                  child: Column(
                                    children: [
                                      const Divider(height: 1),
                                      const SizedBox(height: 14),
                                      TextField(
                                        key: const Key(
                                          'field_add_child_institute',
                                        ),
                                        controller: _schoolOrCenterCtrl,
                                        enabled: !_saving,
                                        textCapitalization:
                                            TextCapitalization.words,
                                        decoration: InputDecoration(
                                          labelText:
                                              'Institute / Tuition Center',
                                          filled: true,
                                          fillColor: ParentTheme.surfaceCanvas,
                                          prefixIcon: const Icon(
                                            Icons.location_city_outlined,
                                          ),
                                          border: OutlineInputBorder(
                                            borderRadius:
                                                BorderRadius.circular(14),
                                          ),
                                        ),
                                      ),
                                      const SizedBox(height: 14),
                                      Row(
                                        children: [
                                          Expanded(
                                            child: TextField(
                                              key: const Key(
                                                'field_add_child_grade',
                                              ),
                                              controller: _gradeCtrl,
                                              enabled: !_saving,
                                              decoration: InputDecoration(
                                                labelText: 'Class / Grade',
                                                filled: true,
                                                fillColor:
                                                    ParentTheme.surfaceCanvas,
                                                prefixIcon: const Icon(
                                                  Icons.class_outlined,
                                                ),
                                                border: OutlineInputBorder(
                                                  borderRadius:
                                                      BorderRadius.circular(14),
                                                ),
                                              ),
                                            ),
                                          ),
                                          const SizedBox(width: 10),
                                          SizedBox(
                                            width: 110,
                                            child: TextField(
                                              key: const Key(
                                                'field_add_child_age',
                                              ),
                                              controller: _ageCtrl,
                                              enabled: !_saving,
                                              keyboardType:
                                                  TextInputType.number,
                                              maxLength: 2,
                                              inputFormatters: [
                                                FilteringTextInputFormatter
                                                    .digitsOnly,
                                              ],
                                              decoration: InputDecoration(
                                                labelText: 'Age',
                                                counterText: '',
                                                filled: true,
                                                fillColor:
                                                    ParentTheme.surfaceCanvas,
                                                border: OutlineInputBorder(
                                                  borderRadius:
                                                      BorderRadius.circular(14),
                                                ),
                                              ),
                                            ),
                                          ),
                                        ],
                                      ),
                                      const SizedBox(height: 14),
                                      TextField(
                                        key: const Key(
                                          'field_add_child_care_notes',
                                        ),
                                        controller: _careNotesCtrl,
                                        enabled: !_saving,
                                        maxLines: 2,
                                        decoration: InputDecoration(
                                          labelText: 'Care / Gate Instructions',
                                          hintText:
                                              'e.g. Call at Gate 2, allergies',
                                          filled: true,
                                          fillColor: ParentTheme.surfaceCanvas,
                                          prefixIcon:
                                              const Icon(Icons.notes_rounded),
                                          border: OutlineInputBorder(
                                            borderRadius:
                                                BorderRadius.circular(14),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                )
                              : const SizedBox.shrink(),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  FilledButton.icon(
                    key: const Key('btn_save_child_profile'),
                    style: FilledButton.styleFrom(
                      backgroundColor: ParentTheme.deepPlum,
                      foregroundColor: Colors.white,
                      minimumSize: const Size.fromHeight(54),
                      shape: const StadiumBorder(),
                    ),
                    onPressed: _saving ? null : _saveAndContinue,
                    icon: const Icon(Icons.arrow_forward_rounded, size: 19),
                    label: Text(
                      _saving ? 'Saving...' : 'Save & Continue',
                      style: const TextStyle(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Next: Link your regular Auto Driver using their mobile number',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 11.5,
                      color: ParentTheme.textMuted,
                      fontWeight: FontWeight.w500,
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

  Widget _stepChip({
    required String step,
    required String label,
    required bool active,
  }) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
        decoration: BoxDecoration(
          color: active ? ParentTheme.deepPlum : Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: active ? ParentTheme.deepPlum : ParentTheme.cardBorder,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircleAvatar(
              radius: 10,
              backgroundColor:
                  active ? ParentTheme.vibrantMint : ParentTheme.surfaceCanvas,
              child: Text(
                step,
                style: TextStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w800,
                  color: active ? Colors.white : ParentTheme.textMuted,
                ),
              ),
            ),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w700,
                  color: active ? Colors.white : ParentTheme.textSecondary,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
