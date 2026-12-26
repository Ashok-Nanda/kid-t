import 'package:flutter/material.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/theme/parent_theme.dart';
import '../../shared/widgets/parent_toast.dart';

class MyChildrenScreen extends StatefulWidget {
  const MyChildrenScreen({
    super.key,
    required this.children,
    required this.isDemoMode,
    required this.onAddChild,
    this.onCreateChildRemote,
    this.onUpdateChildRemote,
    this.onOpenAddChildScreen,
    required this.onBookRideForChild,
    this.onManageStopsForChild,
    this.rosterLinks = const [],
    this.subscriptionOverview,
  });

  final List<ParentChildProfile> children;
  final bool isDemoMode;
  final void Function(ParentChildProfile child) onAddChild;
  final Future<ParentChildProfile> Function({
    required String fullName,
    String? studentCode,
    String? careNotes,
    String relationship,
  })? onCreateChildRemote;
  final Future<ParentChildProfile> Function({
    required String childId,
    required String fullName,
    String? studentCode,
    String? careNotes,
    String relationship,
  })? onUpdateChildRemote;
  final VoidCallback? onOpenAddChildScreen;
  final void Function(ParentChildProfile child) onBookRideForChild;
  final void Function(ParentChildProfile child)? onManageStopsForChild;
  final List<Map<String, dynamic>> rosterLinks;
  final Map<String, dynamic>? subscriptionOverview;

  @override
  State<MyChildrenScreen> createState() => _MyChildrenScreenState();
}

class _MyChildrenScreenState extends State<MyChildrenScreen> {
  late List<ParentChildProfile> _children;

  @override
  void initState() {
    super.initState();
    _children = List.of(widget.children);
  }

  @override
  void didUpdateWidget(covariant MyChildrenScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.children != widget.children) {
      _children = List.of(widget.children);
    }
  }

  void _openAddChild() {
    if (widget.onOpenAddChildScreen != null) {
      Navigator.of(context).pop();
      widget.onOpenAddChildScreen!();
    }
  }

  Map<String, dynamic>? _linkForChild(String childId) {
    for (final link in widget.rosterLinks) {
      if (link['childId'] == childId) return link;
    }
    return null;
  }

  ({String? pickupName, String? dropName, String? routeName}) _placesForLink(
    Map<String, dynamic>? link,
  ) {
    if (link == null) {
      return (pickupName: null, dropName: null, routeName: null);
    }
    final routes = (link['driverRoutes'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    final routeId = link['routeId']?.toString();
    final pickupId = link['pickupStopId']?.toString();
    final dropId = link['dropStopId']?.toString();
    if (routes.isEmpty) {
      return (pickupName: null, dropName: null, routeName: null);
    }
    final route = routes.firstWhere(
      (r) => r['id']?.toString() == routeId,
      orElse: () => routes.first,
    );
    final stops = (route['stops'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .toList();
    String? findStopName(String? id) {
      if (id == null) return null;
      for (final s in stops) {
        if (s['id']?.toString() == id) {
          return s['name']?.toString();
        }
      }
      return null;
    }

    return (
      pickupName: findStopName(pickupId),
      dropName: findStopName(dropId),
      routeName: route['name']?.toString(),
    );
  }

  ({String school, String grade, String age, String extraNotes})
      _parseCareNotes(String raw) {
    if (raw.trim().isEmpty || raw == 'Verified ID scan child profile') {
      return (school: '', grade: '', age: '', extraNotes: '');
    }
    String school = '';
    String grade = '';
    String age = '';
    final extras = <String>[];
    for (final part in raw.split('·').map((e) => e.trim())) {
      if (part.isEmpty) continue;
      if (part.toLowerCase().startsWith('institute:') ||
          part.toLowerCase().startsWith('school:')) {
        school = part.substring(part.indexOf(':') + 1).trim();
      } else if (part.toLowerCase().startsWith('class:') ||
          part.toLowerCase().startsWith('grade:')) {
        grade = part.substring(part.indexOf(':') + 1).trim();
      } else if (part.toLowerCase().startsWith('age:')) {
        age = part.substring(part.indexOf(':') + 1).trim();
      } else {
        extras.add(part);
      }
    }
    return (
      school: school,
      grade: grade,
      age: age,
      extraNotes: extras.join(' · '),
    );
  }

  Future<void> _openEditChildSheet(ParentChildProfile child) async {
    final parsed = _parseCareNotes(child.careNotes);
    final link = _linkForChild(child.id);
    final places = _placesForLink(link);
    final driverName = link?['driverName']?.toString();
    final hasDriver = link != null;

    final nameCtrl = TextEditingController(text: child.fullName);
    final codeCtrl = TextEditingController(text: child.displayCode);
    final relCtrl = TextEditingController(text: child.relationship);
    final schoolCtrl = TextEditingController(text: parsed.school);
    final gradeCtrl = TextEditingController(text: parsed.grade);
    final ageCtrl = TextEditingController(
      text: parsed.age.isNotEmpty ? parsed.age : '${child.ageYears}',
    );
    final notesCtrl = TextEditingController(text: parsed.extraNotes);
    bool saving = false;

    String composeNotes() {
      final parts = <String>[];
      if (schoolCtrl.text.trim().isNotEmpty) {
        parts.add('Institute: ${schoolCtrl.text.trim()}');
      }
      if (gradeCtrl.text.trim().isNotEmpty) {
        parts.add('Class: ${gradeCtrl.text.trim()}');
      }
      if (ageCtrl.text.trim().isNotEmpty) {
        parts.add('Age: ${ageCtrl.text.trim()}');
      }
      if (notesCtrl.text.trim().isNotEmpty) {
        parts.add(notesCtrl.text.trim());
      }
      return parts.isEmpty ? 'Verified ID scan child profile' : parts.join(' · ');
    }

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
          child: SingleChildScrollView(
            padding: EdgeInsets.fromLTRB(
              20,
              14,
              20,
              MediaQuery.of(ctx).viewInsets.bottom + 24,
            ),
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
                const Text('Edit Child Profile', style: ParentTheme.titleStyle),
                const SizedBox(height: 4),
                const Text(
                  'Update student details, change auto driver, or update route stops.',
                  style: ParentTheme.subheadStyle,
                ),
                const SizedBox(height: 16),

                // Section 1: Change Driver & Route Stops
                const Text(
                  'DRIVER & ROUTE',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.6,
                    color: ParentTheme.inkMuted,
                  ),
                ),
                const SizedBox(height: 8),
                GroupedSection(
                  dividerIndent: 52,
                  children: [
                    MinimalRow(
                      key: const Key('btn_edit_change_driver'),
                      icon: Icons.electric_rickshaw_outlined,
                      title: hasDriver ? 'Change Auto Driver' : 'Attach Auto Driver',
                      subtitle: hasDriver
                          ? 'Current: ${driverName ?? 'Auto Driver'}'
                          : 'No driver linked yet',
                      trailingText: hasDriver ? 'Change' : 'Attach',
                      onTap: () {
                        Navigator.of(ctx).pop();
                        Navigator.of(context).pop();
                        widget.onBookRideForChild(child);
                      },
                    ),
                    MinimalRow(
                      key: const Key('btn_edit_change_route'),
                      icon: Icons.alt_route_rounded,
                      title: 'Change Route & Stops',
                      subtitle: places.pickupName != null ||
                              places.dropName != null
                          ? '${places.pickupName ?? 'Pickup'} → ${places.dropName ?? 'Drop'}'
                          : (hasDriver
                              ? 'Tap to assign pickup & drop stops'
                              : 'Attach a driver first'),
                      trailingText: 'Edit',
                      onTap: () {
                        Navigator.of(ctx).pop();
                        Navigator.of(context).pop();
                        if (hasDriver && widget.onManageStopsForChild != null) {
                          widget.onManageStopsForChild!(child);
                        } else {
                          widget.onBookRideForChild(child);
                        }
                      },
                    ),
                  ],
                ),
                const SizedBox(height: 20),

                // Section 2: Student Details
                const Text(
                  'STUDENT DETAILS',
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.6,
                    color: ParentTheme.inkMuted,
                  ),
                ),
                const SizedBox(height: 10),
                const Text('Child Full Name *', style: ParentTheme.inputLabelStyle),
                const SizedBox(height: 6),
                TextField(
                  key: const Key('field_edit_child_name'),
                  controller: nameCtrl,
                  textCapitalization: TextCapitalization.words,
                  decoration: const InputDecoration(hintText: 'Full name'),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Child ID Code',
                              style: ParentTheme.inputLabelStyle),
                          const SizedBox(height: 6),
                          TextField(
                            key: const Key('field_edit_child_code'),
                            controller: codeCtrl,
                            textCapitalization: TextCapitalization.characters,
                            decoration: const InputDecoration(hintText: 'KID-101'),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Relationship',
                              style: ParentTheme.inputLabelStyle),
                          const SizedBox(height: 6),
                          TextField(
                            controller: relCtrl,
                            textCapitalization: TextCapitalization.words,
                            decoration: const InputDecoration(hintText: 'Parent'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                const Text(
                  'School / Institute',
                  style: ParentTheme.inputLabelStyle,
                ),
                const SizedBox(height: 6),
                TextField(
                  key: const Key('field_edit_child_school'),
                  controller: schoolCtrl,
                  textCapitalization: TextCapitalization.words,
                  decoration: const InputDecoration(
                    hintText: 'School or tuition center name',
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Class / Grade',
                              style: ParentTheme.inputLabelStyle),
                          const SizedBox(height: 6),
                          TextField(
                            key: const Key('field_edit_child_grade'),
                            controller: gradeCtrl,
                            decoration: const InputDecoration(hintText: 'Grade 4'),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Age', style: ParentTheme.inputLabelStyle),
                          const SizedBox(height: 6),
                          TextField(
                            key: const Key('field_edit_child_age'),
                            controller: ageCtrl,
                            keyboardType: TextInputType.number,
                            decoration: const InputDecoration(hintText: '10'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                const Text(
                  'Care / Gate Notes',
                  style: ParentTheme.inputLabelStyle,
                ),
                const SizedBox(height: 6),
                TextField(
                  key: const Key('field_edit_child_notes'),
                  controller: notesCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    hintText: 'Pickup gate instructions or allergies',
                  ),
                ),
                const SizedBox(height: 20),
                FilledButton(
                  key: const Key('btn_save_edit_child'),
                  onPressed: saving
                      ? null
                      : () async {
                          final nextName = nameCtrl.text.trim();
                          if (nextName.length < 2) {
                            ParentToast.showWarning(
                              context,
                              'Enter your child’s full name.',
                            );
                            return;
                          }
                          setSheetState(() => saving = true);
                          final composedNotes = composeNotes();
                          final parsedAge =
                              int.tryParse(ageCtrl.text.trim()) ??
                                  child.ageYears;
                          try {
                            ParentChildProfile updated;
                            if (!widget.isDemoMode &&
                                widget.onUpdateChildRemote != null) {
                              updated = await widget.onUpdateChildRemote!(
                                childId: child.id,
                                fullName: nextName,
                                studentCode: codeCtrl.text.trim(),
                                careNotes: composedNotes,
                                relationship: relCtrl.text.trim().isEmpty
                                    ? 'Parent'
                                    : relCtrl.text.trim(),
                              );
                            } else {
                              updated = ParentChildProfile(
                                id: child.id,
                                displayCode: codeCtrl.text.trim().isEmpty
                                    ? child.displayCode
                                    : codeCtrl.text.trim().toUpperCase(),
                                fullName: nextName,
                                ageYears: parsedAge,
                                relationship: relCtrl.text.trim().isEmpty
                                    ? child.relationship
                                    : relCtrl.text.trim(),
                                careNotes: composedNotes,
                              );
                            }
                            if (!mounted) return;
                            setState(() {
                              final idx =
                                  _children.indexWhere((c) => c.id == child.id);
                              if (idx >= 0) _children[idx] = updated;
                            });
                            if (ctx.mounted) Navigator.of(ctx).pop();
                            ParentToast.showSuccess(
                              context,
                              'Child profile updated.',
                            );
                          } catch (e) {
                            setSheetState(() => saving = false);
                            if (mounted) {
                              ParentToast.showError(context, e.toString());
                            }
                          }
                        },
                  child: saving
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: Colors.white,
                          ),
                        )
                      : const Text('Save Changes'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: ParentTheme.canvas,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.only(bottom: 32),
          children: [
            if (widget.isDemoMode) const SimulatedDemoBanner(),

            EditorialHeader(
              title: 'My Children',
              subtitle:
                  '${_children.length} ${_children.length == 1 ? 'child' : 'children'} registered',
              leading: IconButton(
                onPressed: () => Navigator.of(context).pop(),
                constraints: const BoxConstraints(minWidth: 48, minHeight: 48),
                icon: const Icon(
                  Icons.arrow_back_rounded,
                  color: ParentTheme.ink,
                ),
                tooltip: 'Back',
              ),
              trailing: FilledButton.icon(
                key: const Key('btn_my_children_add'),
                style: FilledButton.styleFrom(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 10,
                  ),
                  minimumSize: const Size(0, 40),
                  shape: const StadiumBorder(),
                ),
                onPressed: _openAddChild,
                icon: const Icon(Icons.add_rounded, size: 17),
                label: const Text('Add'),
              ),
            ),

            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
              child: _children.isEmpty
                  ? EmptyStateCard(
                      icon: Icons.child_care_outlined,
                      title: 'No children added yet',
                      message:
                          'Add your child’s profile to attach your daily auto driver and assign pickup & drop stops.',
                      actionLabel: 'Add Child',
                      onAction: _openAddChild,
                    )
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        SectionHeader(
                          title: 'Registered Children (${_children.length})',
                        ),
                        const SizedBox(height: 12),
                        ..._children.map(_buildChildPlacesCard),
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }

  /// Redesigned Child Profile & Places Card:
  /// - Top row: Avatar, Name, Child ID, and Edit Profile button
  /// - Middle: Clean Pickup & Drop Places block (from assigned driver route)
  /// - Footer: Driver status + Edit Stops / Link Driver CTA
  Widget _buildChildPlacesCard(ParentChildProfile child) {
    final link = _linkForChild(child.id);
    final places = _placesForLink(link);
    final driverName = link?['driverName']?.toString();
    final hasDriver = link != null;
    final hasStops =
        link?['routeId'] != null && link?['pickupStopId'] != null;

    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: ParentSurfaceCard(
        key: Key('card_child_places_${child.id}'),
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Header: Child Identity + Edit Button
            Row(
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    color: ParentTheme.softLavender,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    child.initials,
                    style: const TextStyle(
                      color: ParentTheme.deepPlum,
                      fontWeight: FontWeight.w800,
                      fontSize: 16,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        child.fullName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: ParentTheme.cardTitleStyle,
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'ID: ${child.displayCode} · ${child.relationship}',
                        style: ParentTheme.captionStyle.copyWith(
                          fontFeatures: ParentTheme.tabularFigures,
                        ),
                      ),
                    ],
                  ),
                ),
                OutlinedButton.icon(
                  key: Key('btn_edit_child_${child.id}'),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, 38),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 8,
                    ),
                    shape: const StadiumBorder(),
                  ),
                  onPressed: () => _openEditChildSheet(child),
                  icon: const Icon(Icons.edit_outlined, size: 15),
                  label: const Text(
                    'Edit',
                    style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 16),

            // Pickup & Drop Places Box
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: ParentTheme.canvas,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: ParentTheme.border),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _placeRow(
                    icon: Icons.trip_origin_rounded,
                    iconColor: ParentTheme.deepPlum,
                    label: 'PICKUP PLACE',
                    value: places.pickupName ??
                        (hasDriver
                            ? 'Not assigned yet'
                            : 'Attach driver first'),
                  ),
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 10),
                    child: Divider(height: 1),
                  ),
                  _placeRow(
                    icon: Icons.location_on_outlined,
                    iconColor: ParentTheme.positive,
                    label: 'DROP PLACE',
                    value: places.dropName ??
                        (hasDriver
                            ? 'Not assigned yet'
                            : 'Attach driver first'),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 14),

            // Driver & Action Footer
            Row(
              children: [
                const Icon(
                  Icons.electric_rickshaw_outlined,
                  size: 18,
                  color: ParentTheme.inkSecondary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    hasDriver
                        ? '${driverName ?? 'Auto Driver'}${places.routeName != null ? ' · ${places.routeName}' : ''}'
                        : 'No auto driver linked',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: ParentTheme.subheadStyle,
                  ),
                ),
                const SizedBox(width: 8),
                TextButton(
                  onPressed: () {
                    Navigator.of(context).pop();
                    if (hasDriver && widget.onManageStopsForChild != null) {
                      widget.onManageStopsForChild!(child);
                    } else {
                      widget.onBookRideForChild(child);
                    }
                  },
                  child: Text(
                    !hasDriver
                        ? 'Attach Driver'
                        : hasStops
                            ? 'Change Stops'
                            : 'Assign Stops',
                    style: const TextStyle(
                      fontWeight: FontWeight.w700,
                      color: ParentTheme.deepPlum,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _placeRow({
    required IconData icon,
    required Color iconColor,
    required String label,
    required String value,
  }) {
    return Row(
      children: [
        Icon(icon, size: 18, color: iconColor),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  letterSpacing: 0.5,
                  color: ParentTheme.inkMuted,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 14.5,
                  fontWeight: FontWeight.w600,
                  color: ParentTheme.ink,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
