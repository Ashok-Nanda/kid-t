import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';

import '../../core/theme/driver_theme.dart';

Future<void> showTripCompletedDialog({
  required BuildContext context,
  required String routeName,
  required String directionLabel,
  required String durationLabel,
  required int handledKids,
  required int totalKids,
  required int completedStops,
  required int totalStops,
  required List<Map<String, dynamic>> studentSummaries,
}) {
  return showDialog<void>(
    context: context,
    builder: (ctx) => TripCompletedDialog(
      routeName: routeName,
      directionLabel: directionLabel,
      durationLabel: durationLabel,
      handledKids: handledKids,
      totalKids: totalKids,
      completedStops: completedStops,
      totalStops: totalStops,
      studentSummaries: studentSummaries,
    ),
  );
}

class TripCompletedDialog extends StatelessWidget {
  const TripCompletedDialog({
    super.key,
    required this.routeName,
    required this.directionLabel,
    required this.durationLabel,
    required this.handledKids,
    required this.totalKids,
    required this.completedStops,
    required this.totalStops,
    required this.studentSummaries,
  });

  final String routeName;
  final String directionLabel;
  final String durationLabel;
  final int handledKids;
  final int totalKids;
  final int completedStops;
  final int totalStops;
  final List<Map<String, dynamic>> studentSummaries;

  Widget _tripSummaryMetric(String label, String value) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
      decoration: BoxDecoration(
        color: DriverTheme.cardElevated,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: DriverTheme.cardBorder),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w800,
              color: DriverTheme.inkDark,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: TextStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w600,
              color: DriverTheme.inkMuted,
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
      ),
      title: Row(
        children: [
          Icon(
            Icons.check_circle_rounded,
            color: DriverTheme.inkDark,
            size: 26,
          ),
          const SizedBox(width: 8),
          Text(
            KidTLanguageScope.tr(context, 'trip_completed'),
            style: const TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            '$routeName ($directionLabel)',
            style: TextStyle(
              fontSize: 13.5,
              fontWeight: FontWeight.w700,
              color: DriverTheme.inkBody,
            ),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _tripSummaryMetric(
                  KidTLanguageScope.tr(context, 'trip_time'),
                  durationLabel,
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _tripSummaryMetric(
                  KidTLanguageScope.tr(context, 'kids_label'),
                  '$handledKids / $totalKids',
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: _tripSummaryMetric(
                  KidTLanguageScope.tr(context, 'stops'),
                  '$completedStops / $totalStops',
                ),
              ),
            ],
          ),
          if (studentSummaries.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(
              'Student Summary',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w800,
                color: DriverTheme.inkDark,
              ),
            ),
            const SizedBox(height: 6),
            ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 160),
              child: SingleChildScrollView(
                child: Column(
                  children: studentSummaries.map((st) {
                    final done = st['status'] == 'COMPLETED';
                    final onboard = st['onboardType'] == 'ID_SCAN'
                        ? 'ID Scan'
                        : (st['onboardType'] == 'LIST_CHECK'
                            ? 'Confirm'
                            : 'Pending');
                    return Padding(
                      padding: const EdgeInsets.symmetric(vertical: 3),
                      child: Row(
                        children: [
                          Icon(
                            done
                                ? Icons.check_circle_rounded
                                : Icons.schedule,
                            size: 14,
                            color: done
                                ? DriverTheme.active.success
                                : DriverTheme.inkMuted,
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              '${st['childName']} · ${st['stopName']}',
                              style: const TextStyle(
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          Text(
                            onboard,
                            style: TextStyle(
                              fontSize: 10.5,
                              color: DriverTheme.inkMuted,
                            ),
                          ),
                        ],
                      ),
                    );
                  }).toList(),
                ),
              ),
            ),
          ],
        ],
      ),
      actions: [
        FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: DriverTheme.vibrantMint,
            foregroundColor: DriverTheme.onPrimary,
            shape: DriverTheme.pillShape,
          ),
          onPressed: () => Navigator.of(context).pop(),
          child: Text(
            KidTLanguageScope.tr(context, 'done'),
            style: const TextStyle(fontWeight: FontWeight.w900),
          ),
        ),
      ],
    );
  }
}
