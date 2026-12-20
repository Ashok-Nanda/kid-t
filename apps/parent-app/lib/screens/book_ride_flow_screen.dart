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
    required this.driverMobileNumber,
    this.instructions,
  });

  final ParentChildProfile child;
  final SavedAddress pickup;
  final SavedAddress dropoff;
  final VerifiedAutoDriver driver;
  final String scheduledTimeLabel;
  final String driverMobileNumber;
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
  // 0: Choose Child
  // 1: Enter Auto Driver Mobile & Driver Accepts Child
  // 2: Assign Pickup & Drop Stops from Driver's Route
  // 3: Confirm One-Time Link
  int _step = 0;
  ParentChildProfile? _selectedChild;
  SavedAddress? _pickup;
  SavedAddress? _dropoff;
  VerifiedAutoDriver? _selectedDriver;
  String _selectedSchedule = 'Daily · Morning & Return';
  final _driverMobileCtrl = TextEditingController();
  final _instructionsCtrl = TextEditingController();
  String? _validationError;

  static const _stepTitles = [
    'Choose Child',
    'Auto Driver Mobile',
    'Assign Route Stops',
    'Confirm One-Time Link',
  ];

  static const _recurringSchedules = [
    'Daily · Morning & Return',
    'Morning Only · 7:45 AM',
    'Return Only · 3:45 PM',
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
      _driverMobileCtrl.text = widget.drivers.first.mobileNumber;
    }
  }

  @override
  void dispose() {
    _driverMobileCtrl.dispose();
    _instructionsCtrl.dispose();
    super.dispose();
  }

  void _matchDriverByMobile(String raw) {
    final digits = raw.replaceAll(RegExp(r'\D'), '');
    if (digits.length != 10) return;

    final matched = widget.drivers.where(
      (d) => d.mobileNumber.replaceAll(RegExp(r'\D'), '') == digits,
    );
    setState(() {
      if (matched.isNotEmpty) {
        _selectedDriver = matched.first;
      } else if (widget.drivers.isNotEmpty) {
        final fallback = widget.drivers.first;
        _selectedDriver = VerifiedAutoDriver(
          id: fallback.id,
          name: fallback.name,
          autoRegistration: fallback.autoRegistration,
          vehicleModel: fallback.vehicleModel,
          rating: fallback.rating,
          completedRides: fallback.completedRides,
          etaMinutes: fallback.etaMinutes,
          estimatedFareInr: fallback.estimatedFareInr,
          mobileNumber: digits,
          verifiedLabel: fallback.verifiedLabel,
        );
      }
      _validationError = null;
    });
  }

  void _nextStep() {
    setState(() => _validationError = null);

    if (_step == 0 && _selectedChild == null) {
      setState(() => _validationError = 'Please select a child to continue.');
      return;
    }
    if (_step == 1) {
      final digits = _driverMobileCtrl.text.replaceAll(RegExp(r'\D'), '');
      if (digits.length != 10) {
        setState(
          () => _validationError =
              "Enter a valid 10-digit Auto Driver's mobile number.",
        );
        return;
      }
      _matchDriverByMobile(digits);
      if (_selectedDriver == null) {
        setState(
          () => _validationError =
              'Please verify an auto driver mobile number to continue.',
        );
        return;
      }
    }
    if (_step == 2) {
      if (_pickup == null || _dropoff == null) {
        setState(
          () => _validationError =
              "Please choose both a Pickup Stop and a Drop Stop from the driver's route.",
        );
        return;
      }
      if (_pickup!.id == _dropoff!.id) {
        setState(
          () => _validationError = 'Pickup Stop and Drop Stop must be different.',
        );
        return;
      }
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
          scheduledTimeLabel: _selectedSchedule,
          driverMobileNumber:
              _driverMobileCtrl.text.replaceAll(RegExp(r'\D'), ''),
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
        title: const Text('Link Auto Driver & Assign Stop'),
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
                    const StatusPill(
                      label: 'One-Time Setup',
                      backgroundColor: ParentTheme.softLavender,
                      textColor: ParentTheme.deepPlum,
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
                        _step == 3 ? 'Confirm Driver Link' : 'Continue',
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
        return _buildDriverMobileStep();
      case 2:
        return _buildAssignStopsStep();
      default:
        return _buildReviewStep();
    }
  }

  Widget _buildChooseChildStep() {
    if (widget.children.isEmpty) {
      return const EmptyStateCard(
        icon: Icons.child_care,
        title: 'No children available',
        message:
            'Add a child profile in My Children before linking a recurring auto driver.',
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Select Child for Daily Auto Route',
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: ParentTheme.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'One-Time Setup: Link your trusted auto driver once so Morning & Return rides start automatically every day.',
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

  Widget _buildDriverMobileStep() {
    final drv = _selectedDriver;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          "Enter Auto Driver's Mobile Number",
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: ParentTheme.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          widget.isDemoMode
              ? 'Enter your private auto driver’s 10-digit mobile number. Once the driver accepts your child, you can assign Pickup & Drop stops from their route.'
              : 'Enter the 10-digit mobile number of your verified Kid T auto driver to send a one-time link request.',
          style: const TextStyle(fontSize: 13, color: ParentTheme.textMuted),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                TextFormField(
                  controller: _driverMobileCtrl,
                  keyboardType: TextInputType.phone,
                  maxLength: 10,
                  decoration: const InputDecoration(
                    labelText: "Auto Driver's Mobile Number",
                    hintText: '9849012345',
                    prefixText: '+91 ',
                    prefixIcon: Icon(Icons.phone_android_rounded),
                  ),
                  onChanged: _matchDriverByMobile,
                ),
                if (widget.drivers.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  const Text(
                    'Quick-select verified auto driver (Demo):',
                    style: TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                      color: ParentTheme.textMuted,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: widget.drivers.map((d) {
                      final isSelected = _selectedDriver?.id == d.id;
                      return ChoiceChip(
                        label: Text('${d.name} · ${d.mobileNumber}'),
                        selected: isSelected,
                        onSelected: (_) {
                          setState(() {
                            _selectedDriver = d;
                            _driverMobileCtrl.text = d.mobileNumber;
                            _validationError = null;
                          });
                        },
                      );
                    }).toList(),
                  ),
                ],
              ],
            ),
          ),
        ),
        if (drv != null) ...[
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: ParentTheme.mintCircleBg,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: ParentTheme.mintBorder),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    CircleAvatar(
                      radius: 22,
                      backgroundColor: Colors.white,
                      child: const Icon(
                        Icons.electric_rickshaw,
                        color: ParentTheme.pillGreenText,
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
                              fontWeight: FontWeight.w800,
                              color: ParentTheme.textPrimary,
                            ),
                          ),
                          Text(
                            '${drv.autoRegistration} · ${drv.vehicleModel}',
                            style: const TextStyle(
                              fontSize: 12,
                              color: ParentTheme.textSecondary,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  children: [
                    const StatusPill(
                      label: 'Driver Accepts Child',
                      backgroundColor: Colors.white,
                      textColor: ParentTheme.pillGreenText,
                      icon: Icons.check_circle_outline_rounded,
                    ),
                    StatusPill(
                      label: drv.verifiedLabel,
                      backgroundColor: Colors.white,
                      textColor: ParentTheme.deepPlum,
                      icon: Icons.verified_outlined,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildAssignStopsStep() {
    if (widget.addresses.length < 2) {
      return const EmptyStateCard(
        icon: Icons.location_off_outlined,
        title: 'Add at least 2 route stops',
        message:
            'Save both Pickup and Drop stops in Saved Addresses to assign them to your driver.',
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          "Select Pickup & Drop Stops from Driver's Route",
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: ParentTheme.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          'Assign ${_selectedChild?.fullName ?? 'your child'} to fixed stops on ${_selectedDriver?.name ?? 'your auto driver'}’s daily route.',
          style: const TextStyle(fontSize: 13, color: ParentTheme.textMuted),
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
                    labelText: "Pickup Stop (Driver's Route)",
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
                    labelText: "Drop Stop (Driver's Route)",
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
                  'Recurring Daily Schedule (Zero Per-Ride Booking)',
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
                  children: _recurringSchedules
                      .map(
                        (slot) => ChoiceChip(
                          label: Text(slot),
                          selected: _selectedSchedule == slot,
                          onSelected: (_) =>
                              setState(() => _selectedSchedule = slot),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 14),
                TextFormField(
                  controller: _instructionsCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(
                    labelText: 'Stop Instructions for Auto Driver (Optional)',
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

  Widget _buildReviewStep() {
    final child = _selectedChild!;
    final pickup = _pickup!;
    final dropoff = _dropoff!;
    final driver = _selectedDriver!;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Review One-Time Driver Link',
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: ParentTheme.textPrimary,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Once set up, daily Morning & Return rides start automatically with zero booking.',
          style: TextStyle(fontSize: 13, color: ParentTheme.textMuted),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _reviewItem(
                  Icons.child_care,
                  'Child',
                  '${child.fullName} (Age ${child.ageYears})',
                ),
                const Divider(height: 20),
                _reviewItem(
                  Icons.electric_rickshaw,
                  'Linked Auto Driver (Accepted)',
                  '${driver.name} · +91 ${_driverMobileCtrl.text.trim()}\n${driver.autoRegistration} · ${driver.vehicleModel}',
                ),
                const Divider(height: 20),
                _reviewItem(
                  Icons.trip_origin,
                  'Assigned Pickup Stop',
                  '${pickup.label}\n${pickup.addressLine}',
                ),
                const Divider(height: 20),
                _reviewItem(
                  Icons.location_on,
                  'Assigned Drop Stop',
                  '${dropoff.label}\n${dropoff.addressLine}',
                ),
                const Divider(height: 20),
                _reviewItem(
                  Icons.repeat_rounded,
                  'Recurring Schedule',
                  _selectedSchedule,
                ),
                if (_instructionsCtrl.text.trim().isNotEmpty) ...[
                  const Divider(height: 20),
                  _reviewItem(
                    Icons.notes_outlined,
                    'Stop Instructions',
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
                Icons.badge_outlined,
                color: ParentTheme.primaryBlue,
                size: 18,
              ),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  'Daily Morning & Return rides start automatically with zero booking. Pickup & drop-off are confirmed via Student ID Card Scan.',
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
