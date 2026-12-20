import 'package:flutter/material.dart';
import '../models/journey_models.dart';

class PickupDropMilestoneTile extends StatelessWidget {
  const PickupDropMilestoneTile({
    super.key,
    required this.milestone,
  });

  final PickupDropMilestone milestone;

  @override
  Widget build(BuildContext context) {
    final isPickup = milestone.eventType.toUpperCase() == 'PICKUP';
    final localTime = milestone.recordedAt.toLocal();
    final formatted =
        '${localTime.hour.toString().padLeft(2, '0')}:${localTime.minute.toString().padLeft(2, '0')}';

    return ListTile(
      dense: true,
      leading: CircleAvatar(
        radius: 16,
        backgroundColor:
            isPickup ? const Color(0xFFE6F4EA) : const Color(0xFFE0F2FE),
        child: Icon(
          isPickup ? Icons.electric_rickshaw : Icons.check_circle_outline,
          size: 18,
          color: isPickup ? const Color(0xFF0F4C3A) : const Color(0xFF0369A1),
        ),
      ),
      title: Text(
        isPickup ? 'Pickup recorded' : 'Drop-off recorded',
        style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
      ),
      subtitle: Text('Recorded at $formatted'),
    );
  }
}
