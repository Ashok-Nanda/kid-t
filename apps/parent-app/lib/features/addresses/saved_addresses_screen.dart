import 'package:flutter/material.dart';

import '../../core/models/parent_demo_models.dart';
import '../../core/theme/parent_theme.dart';

class SavedAddressesScreen extends StatefulWidget {
  const SavedAddressesScreen({
    super.key,
    required this.addresses,
    required this.isDemoMode,
    required this.onAddAddress,
    required this.onRemoveAddress,
  });

  final List<SavedAddress> addresses;
  final bool isDemoMode;
  final void Function(SavedAddress address) onAddAddress;
  final void Function(String addressId) onRemoveAddress;

  @override
  State<SavedAddressesScreen> createState() => _SavedAddressesScreenState();
}

class _SavedAddressesScreenState extends State<SavedAddressesScreen> {
  late List<SavedAddress> _addresses;

  @override
  void initState() {
    super.initState();
    _addresses = List.of(widget.addresses);
  }

  IconData _iconForCategory(String category) {
    switch (category) {
      case 'Home':
        return Icons.home_outlined;
      case 'Family':
        return Icons.family_restroom;
      case 'Activity':
        return Icons.palette_outlined;
      default:
        return Icons.place_outlined;
    }
  }

  Future<void> _openAddAddressSheet() async {
    final created = await showModalBottomSheet<SavedAddress>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => const _AddAddressSheet(),
    );

    if (created != null) {
      setState(() => _addresses.add(created));
      widget.onAddAddress(created);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Saved "${created.label}".')),
        );
      }
    }
  }

  Future<void> _confirmRemove(SavedAddress address) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Remove Saved Address?'),
        content: Text(
          'Remove "${address.label}" from your authorized pickup and drop-off addresses?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: ParentTheme.redText,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Remove'),
          ),
        ],
      ),
    );

    if (ok == true) {
      setState(() => _addresses.removeWhere((a) => a.id == address.id));
      widget.onRemoveAddress(address.id);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Removed "${address.label}".')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Saved Addresses'),
      ),
      body: Column(
        children: [
          if (widget.isDemoMode) const SimulatedDemoBanner(),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                SectionHeader(
                  title: 'Authorized Locations (${_addresses.length})',
                  trailing: FilledButton.icon(
                    onPressed: _openAddAddressSheet,
                    icon: const Icon(Icons.add_location_alt_outlined, size: 18),
                    label: const Text('Add Address'),
                  ),
                ),
                const SizedBox(height: 12),
                if (_addresses.isEmpty)
                  EmptyStateCard(
                    icon: Icons.location_off_outlined,
                    title: 'No saved addresses',
                    message:
                        'Add your home and authorized drop-off locations to book an auto ride.',
                    actionLabel: 'Add Address',
                    onAction: _openAddAddressSheet,
                  )
                else
                  ..._addresses.map(
                    (addr) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Card(
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              CircleAvatar(
                                backgroundColor: ParentTheme.softBlueBg,
                                child: Icon(
                                  _iconForCategory(addr.category),
                                  color: ParentTheme.primaryBlue,
                                  size: 20,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            addr.label,
                                            style: const TextStyle(
                                              fontSize: 15,
                                              fontWeight: FontWeight.w700,
                                              color: ParentTheme.textPrimary,
                                            ),
                                          ),
                                        ),
                                        StatusPill(
                                          label: addr.category,
                                          backgroundColor:
                                              ParentTheme.surfaceCanvas,
                                          textColor: ParentTheme.textSecondary,
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      addr.addressLine,
                                      style: const TextStyle(
                                        fontSize: 13,
                                        color: ParentTheme.textSecondary,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    Text(
                                      'Landmark: ${addr.landmark}',
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: ParentTheme.textMuted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              IconButton(
                                icon: const Icon(
                                  Icons.delete_outline,
                                  color: ParentTheme.textMuted,
                                ),
                                tooltip: 'Remove address',
                                onPressed: () => _confirmRemove(addr),
                              ),
                            ],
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

class _AddAddressSheet extends StatefulWidget {
  const _AddAddressSheet();

  @override
  State<_AddAddressSheet> createState() => _AddAddressSheetState();
}

class _AddAddressSheetState extends State<_AddAddressSheet> {
  final _formKey = GlobalKey<FormState>();
  final _labelCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  final _landmarkCtrl = TextEditingController();
  String _category = 'Home';

  @override
  void dispose() {
    _labelCtrl.dispose();
    _addressCtrl.dispose();
    _landmarkCtrl.dispose();
    super.dispose();
  }

  void _save() {
    if (!_formKey.currentState!.validate()) return;
    Navigator.of(context).pop(
      SavedAddress(
        id: 'addr-${DateTime.now().millisecondsSinceEpoch}',
        label: _labelCtrl.text.trim(),
        addressLine: _addressCtrl.text.trim(),
        landmark: _landmarkCtrl.text.trim().isEmpty
            ? 'Main entrance'
            : _landmarkCtrl.text.trim(),
        category: _category,
      ),
    );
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
                'Add Authorized Address',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: ParentTheme.textPrimary,
                ),
              ),
              const SizedBox(height: 4),
              const Text(
                'Save permitted pickup and drop-off points for faster, safer auto ride booking.',
                style: TextStyle(fontSize: 12, color: ParentTheme.textMuted),
              ),
              const SizedBox(height: 14),
              const Text(
                'Address Type',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: ParentTheme.textSecondary,
                ),
              ),
              const SizedBox(height: 6),
              Wrap(
                spacing: 8,
                children: ['Home', 'Activity', 'Family', 'Other']
                    .map(
                      (cat) => ChoiceChip(
                        label: Text(cat),
                        selected: _category == cat,
                        onSelected: (_) => setState(() => _category = cat),
                      ),
                    )
                    .toList(),
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _labelCtrl,
                decoration: const InputDecoration(
                  labelText: 'Short Label',
                  hintText: 'e.g., Tennis Coaching Center',
                  prefixIcon: Icon(Icons.bookmark_border),
                ),
                validator: (v) {
                  if (v == null || v.trim().length < 2) {
                    return 'Enter a short label for this address';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _addressCtrl,
                maxLines: 2,
                decoration: const InputDecoration(
                  labelText: 'Full Street Address',
                  hintText: 'e.g., Plot 22, Park View Road, West Zone',
                  prefixIcon: Icon(Icons.location_on_outlined),
                ),
                validator: (v) {
                  if (v == null || v.trim().length < 6) {
                    return 'Enter the full street address';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _landmarkCtrl,
                decoration: const InputDecoration(
                  labelText: 'Pickup / Drop-off Landmark',
                  hintText: 'e.g., Near Main Gate Security Desk',
                  prefixIcon: Icon(Icons.flag_outlined),
                ),
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.of(context).pop(),
                      child: const Text('Cancel'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton(
                      style: FilledButton.styleFrom(
                        backgroundColor: ParentTheme.primaryGreen,
                      ),
                      onPressed: _save,
                      child: const Text('Save Address'),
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
