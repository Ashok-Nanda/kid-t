import 'package:flutter/material.dart';

typedef IncidentSubmitCallback = Future<void> Function({
  required String category,
  required String summary,
});

/// Reusable exception/incident reporting dialog for Driver and Parent apps.
class IncidentReportDialog extends StatefulWidget {
  const IncidentReportDialog({
    super.key,
    required this.onSubmit,
  });

  final IncidentSubmitCallback onSubmit;

  static const List<String> categories = [
    'MISSED_PICKUP',
    'INCORRECT_DROP',
    'LATE_JOURNEY',
    'GPS_OUTAGE',
    'DISPUTED_EVENT',
    'VEHICLE_BREAKDOWN',
    'OTHER',
  ];

  @override
  State<IncidentReportDialog> createState() => _IncidentReportDialogState();
}

class _IncidentReportDialogState extends State<IncidentReportDialog> {
  String _category = IncidentReportDialog.categories.first;
  final _summaryController = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _summaryController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final summary = _summaryController.text.trim();
    if (summary.length < 5) return;
    setState(() => _submitting = true);
    try {
      await widget.onSubmit(category: _category, summary: summary);
      if (mounted) Navigator.of(context).pop(true);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Report Incident / Exception'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          DropdownButtonFormField<String>(
            initialValue: _category,
            decoration: const InputDecoration(
              labelText: 'Category',
              border: OutlineInputBorder(),
            ),
            items: IncidentReportDialog.categories
                .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                .toList(),
            onChanged: (v) {
              if (v != null) setState(() => _category = v);
            },
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _summaryController,
            maxLines: 3,
            decoration: const InputDecoration(
              labelText: 'Summary (min 5 characters)',
              border: OutlineInputBorder(),
            ),
          ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: _submitting ? null : () => Navigator.of(context).pop(false),
          child: const Text('Cancel'),
        ),
        ElevatedButton(
          onPressed: _submitting ? null : _submit,
          child: Text(_submitting ? 'Submitting...' : 'Submit'),
        ),
      ],
    );
  }
}
