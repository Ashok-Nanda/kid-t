import 'package:flutter/material.dart';
import '../../core/models/driver_models.dart';
import '../../core/theme/driver_theme.dart';
import '../../shared/widgets/driver_curved_header.dart';

class DriverChildrenListScreen extends StatefulWidget {
  const DriverChildrenListScreen({
    super.key,
    required this.routes,
    this.notificationCount = 0,
    this.onOpenAlerts,
  });

  final List<DriverRoute> routes;
  final int notificationCount;
  final VoidCallback? onOpenAlerts;

  @override
  State<DriverChildrenListScreen> createState() =>
      _DriverChildrenListScreenState();
}

class _DriverChildrenListScreenState extends State<DriverChildrenListScreen> {
  final TextEditingController _searchCtrl = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<({RouteStudent student, String routeName, String stopName})>
      get _allChildren {
    final rows =
        <({RouteStudent student, String routeName, String stopName})>[];
    final seen = <String>{};

    for (final route in widget.routes) {
      for (final stop in route.stops) {
        for (final student in stop.students) {
          final dedupeKey = '${route.id}::${student.id}';
          if (!seen.add(dedupeKey)) continue;
          rows.add((
            student: student,
            routeName: route.name,
            stopName: stop.name,
          ));
        }
      }
    }

    if (_query.isEmpty) return rows;
    final q = _query.toLowerCase();
    return rows.where((item) {
      return item.student.childName.toLowerCase().contains(q) ||
          item.student.parentName.toLowerCase().contains(q) ||
          item.routeName.toLowerCase().contains(q) ||
          item.stopName.toLowerCase().contains(q) ||
          item.student.childCode.toLowerCase().contains(q);
    }).toList();
  }

  String _initialsFor(String name) {
    final parts =
        name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return 'C';
    if (parts.length == 1) return parts.first.substring(0, 1).toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final children = _allChildren;

    return Scaffold(
      backgroundColor: DriverTheme.canvas,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            DriverCurvedHeader(
              isSignedIn: true,
              screenTitle: 'Assigned Children (${children.length})',
              notificationCount: widget.notificationCount,
              onBackToHome: () => Navigator.of(context).pop(),
              onOpenAlerts: widget.onOpenAlerts,
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 10),
              child: TextField(
                controller: _searchCtrl,
                onChanged: (v) => setState(() => _query = v.trim()),
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: DriverTheme.inkDark,
                ),
                decoration: InputDecoration(
                  hintText: 'Search child, parent, route or stop...',
                  hintStyle: TextStyle(
                    fontSize: 13.5,
                    color: DriverTheme.inkMuted,
                  ),
                  prefixIcon: Icon(
                    Icons.search_rounded,
                    size: 22,
                    color: DriverTheme.inkMuted,
                  ),
                  suffixIcon: _query.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.close_rounded, size: 20),
                          onPressed: () {
                            _searchCtrl.clear();
                            setState(() => _query = '');
                          },
                        )
                      : null,
                  filled: true,
                  fillColor: DriverTheme.surface,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 12,
                  ),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide: BorderSide(color: DriverTheme.cardBorder),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide: BorderSide(color: DriverTheme.cardBorder),
                  ),
                ),
              ),
            ),
            Expanded(
              child: children.isEmpty
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 64,
                              height: 64,
                              decoration: BoxDecoration(
                                color: DriverTheme.primarySoft,
                                shape: BoxShape.circle,
                              ),
                              child: Icon(
                                Icons.child_care_rounded,
                                size: 32,
                                color: DriverTheme.inkDark,
                              ),
                            ),
                            const SizedBox(height: 12),
                            Text(
                              _query.isEmpty
                                  ? 'No children assigned to your routes yet'
                                  : 'No matching child found',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                                color: DriverTheme.inkDark,
                              ),
                            ),
                          ],
                        ),
                      ),
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.fromLTRB(16, 4, 16, 28),
                      itemCount: children.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 12),
                      itemBuilder: (context, index) {
                        final item = children[index];
                        final st = item.student;
                        return Container(
                          padding: const EdgeInsets.all(15),
                          decoration: DriverTheme.cardDecoration(radius: 18),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              CircleAvatar(
                                radius: 22,
                                backgroundColor: DriverTheme.primary,
                                child: Text(
                                  _initialsFor(st.childName),
                                  style: TextStyle(
                                    color: DriverTheme.onPrimary,
                                    fontSize: 15,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 13),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            st.childName,
                                            style: TextStyle(
                                              fontSize: 15.5,
                                              fontWeight: FontWeight.w800,
                                              color: DriverTheme.inkDark,
                                            ),
                                          ),
                                        ),
                                        if (st.childCode.isNotEmpty)
                                          Container(
                                            padding: const EdgeInsets.symmetric(
                                              horizontal: 8,
                                              vertical: 3,
                                            ),
                                            decoration: BoxDecoration(
                                              color: DriverTheme.secondary,
                                              borderRadius:
                                                  BorderRadius.circular(999),
                                            ),
                                            child: Text(
                                              st.childCode,
                                              style: TextStyle(
                                                fontSize: 10.5,
                                                fontWeight: FontWeight.w800,
                                                color: DriverTheme.onSecondary,
                                              ),
                                            ),
                                          ),
                                      ],
                                    ),
                                    const SizedBox(height: 6),
                                    _infoRow(
                                      Icons.person_outline_rounded,
                                      'Parent: ${st.parentName}',
                                    ),
                                    const SizedBox(height: 4),
                                    _infoRow(
                                      Icons.alt_route_rounded,
                                      'Route: ${item.routeName}',
                                    ),
                                    const SizedBox(height: 4),
                                    _infoRow(
                                      Icons.location_on_outlined,
                                      'Stop: ${item.stopName}',
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _infoRow(IconData icon, String text) {
    return Row(
      children: [
        Icon(icon, size: 16, color: DriverTheme.inkMuted),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            text,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: DriverTheme.inkBody,
            ),
          ),
        ),
      ],
    );
  }
}
