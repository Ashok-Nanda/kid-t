import 'package:flutter/material.dart';

import '../models/parent_demo_models.dart';
import '../theme/parent_theme.dart';

class BookRideSubmission {
  const BookRideSubmission({
    required this.child,
    required this.pickup,
    required this.dropoff,
    required this.driver,
    required this.scheduledTimeLabel,
    this.instructions,
  });

  final ParentChildProfile child;
  final SavedAddress pickup;
  final SavedAddress dropoff;
  final VerifiedAutoDriver driver;
  final String scheduledTimeLabel;
  final String? instructions;
}

class BookRideFlowScreen extends StatefulWidget {
  const BookRideFlowScreen({
    super.key,
    required this.children,
    required this.addresses,
    required this.drivers,
    required this.isDemoMode,
    this.initialChild,
  });

  final List<ParentChildProfile> children;
  final List<SavedAddress> addresses;
  final List<VerifiedAutoDriver> drivers;
  final bool isDemoMode;
  final ParentChildProfile? initialChild;

  @override
  State<BookRideFlowScreen> createState() => _BookRideFlowScreenState();
}

class _BookRideFlowScreenState extends State<BookRideFlowScreen> {
  int _step = 0; // 0: Child, 1: Route & Time, 2: Driver, 3: Review & Confirm
  ParentChildProfile? _selectedChild;
  SavedAddress? _pickup;
  SavedAddress? _dropoff;
  VerifiedAutoDriver? _selectedDriver;
  String _selectedTimeSlot = 'Now (Within 10 mins)';
  final _instructionsCtrl = TextEditingController();
  String? _validationError;

  static const _stepTitles = [
    'Choose Child',
    'Pickup & Drop-off',
    'Verified Auto Driver',
    'Confirm Request',
  ];

  static const _timeSlots = [
    'Now (Within 10 mins)',
    'Today · 4:15 PM',
    'Today · 5:30 PM',
    'Tomorrow · 8:15 AM',
  ];

  @override
  void initState() {
    super.initState();
    _selectedChild = widget.initialChild ??
        (widget.children.isNotEmpty ? widget.children.first : null);
    if (widget.addresses.isNotEmpty) {
      _pickup = widget.addresses.first;
    }
    if (widget.addresses.length > 1) {
      _dropoff = widget.addresses[1];
    }
    if (widget.drivers.isNotEmpty) {
      _selectedDriver = widget.drivers.first;
    }
  }

  @override
  void dispose() {
    _instructionsCtrl.dispose();
    super.dispose();
  }

  void _nextStep() {
    setState(() => _validationError = null);

    if (_step == 0 && _selectedChild == null) {
      setState(() => _validationError = 'Please select a child to continue.');
      return;
    }
    if (_step == 1) {
      if (_pickup == null || _dropoff == null) {
        setState(() => _validationError =
            'Please choose both a pickup and a drop-off address.');
        return;
      }
      if (_pickup!.id == _dropoff!.id) {
        setState(() => _validationError =
            'Pickup and drop-off addresses must be different.');
        return;
      }
    }
    if (_step == 2 && _selectedDriver == null) {
      setState(() => _validationError =
          'Please select a verified auto driver to continue.');
      return;
    }

    if (_step < 3) {
      setState(() => _step += 1);
    } else {
      Navigator.of(context).pop(
        BookRideSubmission(
          child: _selectedChild!,
          pickup: _pickup!,
          dropoff: _dropoff!,
          driver: _selectedDriver!,
          scheduledTimeLabel: _selectedTimeSlot,
          instructions: _instructionsCtrl.text.trim().isEmpty
              ? null
              : _instructionsCtrl.text.trim(),
        ),
      );
    }
  }

  void _prevStep() {
    if (_step > 0) {
      setState(() {
        _validationError = null;
        _step -= 1;
      });
    } else {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Book an Auto Ride'),
      ),
      body: Column(
        children: [
          if (widget.isDemoMode) const SimulatedDemoBanner(),
          // Step Progress Header
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Step ${_step + 1} of 4 · ${_stepTitles[_step]}',
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: ParentTheme.primaryBlue,
                      ),
                    ),
                    Text(
                      '${((_step + 1) * 25)}%',
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: ParentTheme.textMuted,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: LinearProgressIndicator(
                    value: (_step + 1) / 4,
                    minHeight: 6,
                    backgroundColor: const Color(0xFFE2E8F0),
                    valueColor: const AlwaysStoppedAnimation<Color>(
                      ParentTheme.primaryBlue,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                if (_validationError != null)
                  Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: ParentTheme.softRedBg,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.error_outline,
                          color: ParentTheme.redText,
                          size: 18,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _validationError!,
                            style: const TextStyle(
                              color: ParentTheme.redText,
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                AnimatedSwitcher(
                  duration: const Duration(milliseconds: 180),
                  child: KeyedSubtree(
                    key: ValueKey(_step),
                    child: _buildCurrentStep(),
                  ),
                ),
              ],
            ),
          ),
          // Sticky Bottom Navigation Controls
          Container(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
            decoration: const BoxDecoration(
              color: Colors.white,
              border: Border(top: BorderSide(color: ParentTheme.cardBorder)),
            ),
            child: SafeArea(
              top: false,
              child: Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: _prevStep,
                      child: Text(_step == 0 ? 'Cancel' : 'Back'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 2,
                    child: FilledButton.icon(
                      style: FilledButton.styleFrom(
                        backgroundColor: _step == 3
                            ? ParentTheme.primaryGreen
                            : ParentTheme.primaryBlue,
                      ),
                      onPressed: _nextStep,
                      icon: Icon(
                        _step == 3
                            ? Icons.check_circle_outline
                            : Icons.arrow_forward,
                        size: 18,
                      ),
                      label: Text(
                        _step == 3 ? 'Confirm Ride Request' : 'Continue',
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCurrentStep() {
    switch (_step) {
      case 0:
        return _buildChooseChildStep();
      case 1:
        return _buildChooseAddressesStep();
      case 2:
        return _buildChooseDriverStep();
      default:
        return _buildReviewStep();
    }
  }

  Widget _buildChooseChildStep() {
    if (widget.children.isEmpty) {
      return const EmptyStateCard(
        icon: Icons.child_care,
        title: 'No children available',
        message: 'Add a child profile in My Children before booking an auto ride.',
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Who is travelling?',
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: ParentTheme.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Select the child for this verified auto-rickshaw ride.',
          style: TextStyle(fontSize: 13, color: ParentTheme.textMuted),
        ),
        const SizedBox(height: 14),
        ...widget.children.map((child) {
          final selected = _selectedChild?.id == child.id;
          return Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Card(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
                side: BorderSide(
                  color: selected
                      ? ParentTheme.primaryBlue
                      : ParentTheme.cardBorder,
                  width: selected ? 2 : 1,
                ),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: () => setState(() => _selectedChild = child),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Row(
                    children: [
                      CircleAvatar(
                        radius: 22,
                        backgroundColor: selected
                            ? ParentTheme.primaryBlue
                            : ParentTheme.softBlueBg,
                        child: Text(
                          child.initials,
                          style: TextStyle(
                            color: selected
                                ? Colors.white
                                : ParentTheme.primaryBlue,
                            fontWeight: FontWeight.w800,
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
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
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
                      Icon(
                        selected
                            ? Icons.check_circle
                            : Icons.radio_button_unchecked,
                        color: selected
                            ? ParentTheme.primaryBlue
                            : ParentTheme.textMuted,
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
        }),
      ],
    );
  }

  Widget _buildChooseAddressesStep() {
    if (widget.addresses.length < 2) {
      return const EmptyStateCard(
        icon: Icons.location_off_outlined,
        title: 'Add at least 2 saved addresses',
        message:
            'Save both pickup and drop-off addresses in Saved Addresses to continue.',
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Select Pickup & Drop-off',
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: ParentTheme.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Choose from your parent-authorized addresses.',
          style: TextStyle(fontSize: 13, color: ParentTheme.textMuted),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: _pickup?.id,
                  isExpanded: true,
                  decoration: const InputDecoration(
                    labelText: 'Pickup Address',
                    prefixIcon: Icon(
                      Icons.trip_origin,
                      color: ParentTheme.primaryGreen,
                    ),
                  ),
                  items: widget.addresses
                      .map(
                        (a) => DropdownMenuItem(
                          value: a.id,
                          child: Text(
                            a.label,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      )
                      .toList(),
                  onChanged: (id) {
                    setState(() {
                      _pickup = widget.addresses.firstWhere((a) => a.id == id);
                    });
                  },
                ),
                const SizedBox(height: 14),
                DropdownButtonFormField<String>(
                  initialValue: _dropoff?.id,
                  isExpanded: true,
                  decoration: const InputDecoration(
                    labelText: 'Drop-off Address',
                    prefixIcon: Icon(
                      Icons.location_on,
                      color: ParentTheme.primaryBlue,
                    ),
                  ),
                  items: widget.addresses
                      .map(
                        (a) => DropdownMenuItem(
                          value: a.id,
                          child: Text(
                            a.label,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      )
                      .toList(),
                  onChanged: (id) {
                    setState(() {
                      _dropoff = widget.addresses.firstWhere((a) => a.id == id);
                    });
                  },
                ),
                const SizedBox(height: 16),
                const Text(
                  'Pickup Time',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: ParentTheme.textSecondary,
                  ),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: _timeSlots
                      .map(
                        (slot) => ChoiceChip(
                          label: Text(slot),
                          selected: _selectedTimeSlot == slot,
                          onSelected: (_) =>
                              setState(() => _selectedTimeSlot = slot),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 14),
                TextFormField(
                  controller: _instructionsCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Instructions for Auto Driver (Optional)',
                    hintText: 'e.g., Wait near gate security desk',
                    alignLabelWithHint: true,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildChooseDriverStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Verified Auto Drivers Nearby',
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: ParentTheme.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          widget.isDemoMode
              ? 'Simulated driver list for preview — showing verified driver details, auto registration, and fare estimate.'
              : 'Select an eligible verified auto driver for this ride.',
          style: const TextStyle(fontSize: 13, color: ParentTheme.textMuted),
        ),
        const SizedBox(height: 14),
        ...widget.drivers.map((drv) {
          final selected = _selectedDriver?.id == drv.id;
          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Card(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
                side: BorderSide(
                  color: selected
                      ? ParentTheme.primaryBlue
                      : ParentTheme.cardBorder,
                  width: selected ? 2 : 1,
                ),
              ),
              child: InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: () => setState(() => _selectedDriver = drv),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          CircleAvatar(
                            radius: 22,
                            backgroundColor: ParentTheme.softGreenBg,
                            child: const Icon(
                              Icons.electric_rickshaw,
                              color: ParentTheme.primaryGreen,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  drv.name,
                                  style: const TextStyle(
                                    fontSize: 15,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                Text(
                                  '${drv.autoRegistration} · ${drv.vehicleModel}',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: ParentTheme.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                '₹${drv.estimatedFareInr}',
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w800,
                                  color: ParentTheme.primaryBlue,
                                ),
                              ),
                              Text(
                                'Est. ${drv.etaMinutes} min',
                                style: const TextStyle(
                                  fontSize: 11,
                                  color: ParentTheme.textMuted,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          StatusPill(
                            label: drv.verifiedLabel,
                            icon: Icons.verified_outlined,
                          ),
                          const SizedBox(width: 8),
                          StatusPill(
                            label:
                                '${drv.rating} ★ (${drv.completedRides} rides)',
                            backgroundColor: ParentTheme.surfaceCanvas,
                            textColor: ParentTheme.textSecondary,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
        }),
      ],
    );
  }

  Widget _buildReviewStep() {
    final child = _selectedChild!;
    final pickup = _pickup!;
    final dropoff = _dropoff!;
    final driver = _selectedDriver!;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Review & Confirm Auto Ride',
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: ParentTheme.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Verify child, route, and auto driver details before sending your request.',
          style: TextStyle(fontSize: 13, color: ParentTheme.textMuted),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _reviewItem(Icons.child_care, 'Child',
                    '${child.fullName} (Age ${child.ageYears})'),
                const Divider(height: 20),
                _reviewItem(Icons.trip_origin, 'Pickup',
                    '${pickup.label}\n${pickup.addressLine}'),
                const Divider(height: 20),
                _reviewItem(Icons.location_on, 'Drop-off',
                    '${dropoff.label}\n${dropoff.addressLine}'),
                const Divider(height: 20),
                _reviewItem(Icons.schedule, 'Pickup Time', _selectedTimeSlot),
                const Divider(height: 20),
                _reviewItem(
                  Icons.electric_rickshaw,
                  'Verified Auto Driver',
                  '${driver.name} · ${driver.autoRegistration}\n${driver.vehicleModel}',
                ),
                const Divider(height: 20),
                _reviewItem(
                  Icons.payments_outlined,
                  'Estimated Fare',
                  '₹${driver.estimatedFareInr} ${widget.isDemoMode ? '(Simulated estimate)' : ''}',
                ),
                if (_instructionsCtrl.text.trim().isNotEmpty) ...[
                  const Divider(height: 20),
                  _reviewItem(
                    Icons.notes_outlined,
                    'Driver Instructions',
                    _instructionsCtrl.text.trim(),
                  ),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: ParentTheme.softBlueBg,
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Row(
            children: [
              Icon(
                Icons.shield_outlined,
                color: ParentTheme.primaryBlue,
                size: 18,
              ),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Unique Pickup OTP and Handover OTP codes will be generated for safe child verification.',
                  style: TextStyle(
                    fontSize: 12,
                    color: ParentTheme.primaryBlue,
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

  Widget _reviewItem(IconData icon, String label, String value) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 18, color: ParentTheme.primaryBlue),
        const SizedBox(width: 10),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: const TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                  color: ParentTheme.textMuted,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: ParentTheme.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
