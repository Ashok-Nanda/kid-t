import 'package:flutter/material.dart';

import '../models/parent_demo_models.dart';
import '../theme/parent_theme.dart';

class MyChildrenScreen extends StatefulWidget {
  const MyChildrenScreen({
    super.key,
    required this.children,
    required this.isDemoMode,
    required this.onAddChild,
    this.onCreateChildRemote,
    required this.onBookRideForChild,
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
  final void Function(ParentChildProfile child) onBookRideForChild;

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

  Future<void> _openAddChildSheet() async {
    final created = await showModalBottomSheet<ParentChildProfile>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => _AddChildSheet(
        nextCodeNumber: 101 + _children.length,
        onCreateChildRemote: widget.onCreateChildRemote,
      ),
    );

    if (created != null) {
      setState(() => _children.add(created));
      widget.onAddChild(created);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('${created.fullName} added to My Children.')),
        );
      }
    }
  }

  void _showChildDetails(ParentChildProfile child) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 26,
                  backgroundColor: ParentTheme.softBlueBg,
                  child: Text(
                    child.initials,
                    style: const TextStyle(
                      color: ParentTheme.primaryBlue,
                      fontWeight: FontWeight.w800,
                      fontSize: 18,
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
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Text(
                        '${child.displayCode} · Age ${child.ageYears} · ${child.relationship}',
                        style: const TextStyle(
                          fontSize: 12,
                          color: ParentTheme.textMuted,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: ParentTheme.surfaceCanvas,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: ParentTheme.cardBorder),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Care & Travel Notes',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                      color: ParentTheme.textSecondary,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    child.careNotes,
                    style: const TextStyle(
                      fontSize: 13,
                      color: ParentTheme.textPrimary,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            FilledButton.icon(
              onPressed: () {
                Navigator.of(ctx).pop();
                Navigator.of(context).pop();
                widget.onBookRideForChild(child);
              },
              icon: const Icon(Icons.link_rounded),
              label: Text(
                'Link Auto Driver for ${child.fullName.split(' ').first}',
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('My Children'),
      ),
      body: Column(
        children: [
          if (widget.isDemoMode) const SimulatedDemoBanner(),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                SectionHeader(
                  title: 'Registered Children (${_children.length})',
                  trailing: FilledButton.icon(
                    onPressed: _openAddChildSheet,
                    icon: const Icon(Icons.add, size: 18),
                    label: const Text('Add Child'),
                  ),
                ),
                const SizedBox(height: 12),
                if (_children.isEmpty)
                  EmptyStateCard(
                    icon: Icons.child_care,
                    title: 'No children added yet',
                    message:
                        'Add your child profile with essential care notes to link a verified auto driver.',
                    actionLabel: 'Add Your First Child',
                    onAction: _openAddChildSheet,
                  )
                else
                  ..._children.map(
                    (child) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Card(
                        child: InkWell(
                          borderRadius: BorderRadius.circular(16),
                          onTap: () => _showChildDetails(child),
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    CircleAvatar(
                                      radius: 22,
                                      backgroundColor: ParentTheme.softBlueBg,
                                      child: Text(
                                        child.initials,
                                        style: const TextStyle(
                                          color: ParentTheme.primaryBlue,
                                          fontWeight: FontWeight.w800,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            child.fullName,
                                            style: const TextStyle(
                                              fontSize: 15,
                                              fontWeight: FontWeight.w700,
                                              color: ParentTheme.textPrimary,
                                            ),
                                          ),
                                          Text(
                                            'Age ${child.ageYears} · ${child.displayCode}',
                                            style: const TextStyle(
                                              fontSize: 12,
                                              color: ParentTheme.textMuted,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const StatusPill(
                                      label: 'Active',
                                      icon: Icons.verified_user_outlined,
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                Container(
                                  width: double.infinity,
                                  padding: const EdgeInsets.all(10),
                                  decoration: BoxDecoration(
                                    color: ParentTheme.surfaceCanvas,
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Text(
                                    child.careNotes,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: ParentTheme.textSecondary,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _AddChildSheet extends StatefulWidget {
  const _AddChildSheet({
    required this.nextCodeNumber,
    this.onCreateChildRemote,
  });

  final int nextCodeNumber;
  final Future<ParentChildProfile> Function({
    required String fullName,
    String? studentCode,
    String? careNotes,
    String relationship,
  })? onCreateChildRemote;

  @override
  State<_AddChildSheet> createState() => _AddChildSheetState();
}

class _AddChildSheetState extends State<_AddChildSheet> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _ageCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  String _relationship = 'Parent';
  bool _saving = false;
  String? _err;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _ageCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    if (widget.onCreateChildRemote != null) {
      setState(() {
        _saving = true;
        _err = null;
      });
      try {
        final created = await widget.onCreateChildRemote!(
          fullName: _nameCtrl.text.trim(),
          studentCode: 'KID-${widget.nextCodeNumber}',
          careNotes: _notesCtrl.text.trim().isEmpty
              ? null
              : _notesCtrl.text.trim(),
          relationship: _relationship,
        );
        if (mounted) Navigator.of(context).pop(created);
      } catch (e) {
        if (mounted) {
          setState(() {
            _saving = false;
            _err = e.toString();
          });
        }
      }
      return;
    }

    final profile = ParentChildProfile(
      id: 'child-${DateTime.now().millisecondsSinceEpoch}',
      displayCode: 'KT-CH-${widget.nextCodeNumber}',
      fullName: _nameCtrl.text.trim(),
      ageYears: int.parse(_ageCtrl.text.trim()),
      careNotes: _notesCtrl.text.trim().isEmpty
          ? 'Confirm boarding & drop-off via Student ID Card Scan.'
          : _notesCtrl.text.trim(),
      relationship: _relationship,
    );
    Navigator.of(context).pop(profile);
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(
        20,
        20,
        20,
        MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'Add Child Profile',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: ParentTheme.textPrimary,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Only essential travel details are shared with your assigned auto driver.',
                style: TextStyle(fontSize: 12, color: ParentTheme.textMuted),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _nameCtrl,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(
                  labelText: 'Child Full Name',
                  hintText: 'e.g., Kabir Sharma',
                  prefixIcon: Icon(Icons.child_care),
                ),
                validator: (v) {
                  if (v == null || v.trim().length < 2) {
                    return "Please enter the child's full name";
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _ageCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(
                  labelText: 'Age (years)',
                  hintText: 'e.g., 7',
                  prefixIcon: Icon(Icons.cake_outlined),
                ),
                validator: (v) {
                  final parsed = int.tryParse((v ?? '').trim());
                  if (parsed == null || parsed < 3 || parsed > 17) {
                    return 'Enter a valid age between 3 and 17';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              const Text(
                'Your Relationship',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: ParentTheme.textSecondary,
                ),
              ),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                children: ['Parent', 'Mother', 'Father', 'Guardian']
                    .map(
                      (rel) => ChoiceChip(
                        label: Text(rel),
                        selected: _relationship == rel,
                        onSelected: (_) => setState(() => _relationship = rel),
                      ),
                    )
                    .toList(),
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _notesCtrl,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Essential Care or Travel Notes',
                  hintText:
                      'e.g., Carries green backpack. Confirm Student ID Card Scan.',
                  alignLabelWithHint: true,
                ),
              ),
              if (_err != null) ...[
                const SizedBox(height: 10),
                Text(
                  _err!,
                  style: const TextStyle(
                    fontSize: 12,
                    color: ParentTheme.redText,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
              const SizedBox(height: 18),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _saving ? null : () => Navigator.of(context).pop(),
                      child: const Text('Cancel'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: ParentTheme.primaryGreen,
                      ),
                      onPressed: _saving ? null : _save,
                      child: Text(_saving ? 'Saving...' : 'Save Child'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
