import 'package:flutter/material.dart';

void main() => runApp(const KidTApp());

const teal = Color(0xFF0D9488);
const orange = Color(0xFFF59E0B);
const ink = Color(0xFF1E293B);
const canvas = Color(0xFFF8FAFC);

class KidTApp extends StatelessWidget {
  const KidTApp({super.key});

  @override
  Widget build(BuildContext context) {
    final scheme = ColorScheme.fromSeed(
      seedColor: teal,
      primary: teal,
      secondary: orange,
      surface: Colors.white,
    );
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'Kid T',
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: scheme,
        scaffoldBackgroundColor: canvas,
        textTheme: ThemeData.light().textTheme.apply(
          bodyColor: ink,
          displayColor: ink,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: canvas,
          foregroundColor: ink,
          elevation: 0,
          centerTitle: false,
        ),
        cardTheme: CardThemeData(
          color: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
            side: const BorderSide(color: Color(0xFFE8EEF2)),
          ),
        ),
      ),
      home: const ParentShell(),
    );
  }
}

class ParentShell extends StatefulWidget {
  const ParentShell({super.key});

  @override
  State<ParentShell> createState() => _ParentShellState();
}

class _ParentShellState extends State<ParentShell> {
  int selected = 0;

  final pages = const [
    HomePage(),
    ChildrenPage(),
    RidesPage(),
    ProfilePage(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(child: AnimatedSwitcher(
        duration: const Duration(milliseconds: 220),
        child: pages[selected],
      )),
      bottomNavigationBar: NavigationBar(
        selectedIndex: selected,
        onDestinationSelected: (value) => setState(() => selected = value),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.child_care_outlined), selectedIcon: Icon(Icons.child_care), label: 'Children'),
          NavigationDestination(icon: Icon(Icons.directions_car_outlined), selectedIcon: Icon(Icons.directions_car), label: 'Rides'),
          NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'Profile'),
        ],
      ),
    );
  }
}

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 28),
      children: [
        Row(children: [
          Container(
            height: 46, width: 46,
            decoration: BoxDecoration(color: teal, borderRadius: BorderRadius.circular(15)),
            child: const Icon(Icons.route_rounded, color: Colors.white, size: 26),
          ),
          const SizedBox(width: 12),
          const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('KID T', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900, letterSpacing: 1.2)),
            Text('Trust. Track. Transparency.', style: TextStyle(fontSize: 11, color: teal, fontWeight: FontWeight.w700)),
          ])),
          IconButton(onPressed: () => _notice(context), icon: const Icon(Icons.notifications_none_rounded)),
        ]),
        const SizedBox(height: 26),
        const Text('Good afternoon!', style: TextStyle(fontSize: 25, fontWeight: FontWeight.w800)),
        const SizedBox(height: 5),
        const Text('Your family’s rides, all in one place.', style: TextStyle(color: Color(0xFF64748B))),
        const SizedBox(height: 22),
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [teal, Color(0xFF0F766E)]),
            borderRadius: BorderRadius.circular(24),
          ),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              const Expanded(child: Text('Need a ride for your child?', style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800))),
              Icon(Icons.route, color: Colors.white.withValues(alpha: .85), size: 34),
            ]),
            const SizedBox(height: 8),
            Text('Request a trusted pickup in a few simple steps.', style: TextStyle(color: Colors.white.withValues(alpha: .85))),
            const SizedBox(height: 18),
            FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: orange, foregroundColor: ink),
              onPressed: () => _notice(context),
              icon: const Icon(Icons.add_location_alt_outlined),
              label: const Text('Request a ride'),
            ),
          ]),
        ),
        const SizedBox(height: 22),
        const SectionTitle(title: 'Today’s overview', action: 'Demo data'),
        const SizedBox(height: 12),
        Row(children: const [
          Expanded(child: StatCard(icon: Icons.child_care, title: 'Children', value: '1', color: teal)),
          SizedBox(width: 12),
          Expanded(child: StatCard(icon: Icons.directions_car, title: 'Upcoming rides', value: '1', color: orange)),
        ]),
        const SizedBox(height: 22),
        const SectionTitle(title: 'Upcoming ride'),
        const SizedBox(height: 12),
        Card(child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(children: [
            Row(children: [
              const CircleAvatar(backgroundColor: Color(0xFFE0F2F1), child: Icon(Icons.directions_car, color: teal)),
              const SizedBox(width: 12),
              const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('School pickup', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                Text('Today · 4:15 PM', style: TextStyle(color: Color(0xFF64748B), fontSize: 13)),
              ])),
              const StatusPill(label: 'Scheduled', color: teal),
            ]),
            const Divider(height: 26),
            const RouteLine(from: 'Green Valley School', to: 'Home · Lake View Road'),
            const SizedBox(height: 12),
            Row(children: [
              const Expanded(child: Text('Driver and vehicle details appear after confirmation.', style: TextStyle(fontSize: 12, color: Color(0xFF64748B)))),
              TextButton(onPressed: () => _notice(context), child: const Text('View details')),
            ]),
          ]),
        )),
        const SizedBox(height: 20),
        const Center(child: Text('A safer journey starts with trust.', style: TextStyle(color: Color(0xFF64748B), fontSize: 12))),
      ],
    );
  }
}

class ChildrenPage extends StatelessWidget {
  const ChildrenPage({super.key});
  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.all(20),
    children: [
      const PageHeading(title: 'Children', subtitle: 'Manage the passenger profiles linked to your account.'),
      Card(child: ListTile(
        contentPadding: const EdgeInsets.all(16),
        leading: const CircleAvatar(radius: 26, backgroundColor: Color(0xFFFFF3D6), child: Icon(Icons.face_rounded, color: Color(0xFFB7791F))),
        title: const Text('Aarav Nanda', style: TextStyle(fontWeight: FontWeight.w800)),
        subtitle: const Text('Student profile · Demo information'),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => _notice(context),
      )),
      const SizedBox(height: 12),
      OutlinedButton.icon(onPressed: () => _notice(context), icon: const Icon(Icons.add), label: const Text('Add child profile')),
      const SizedBox(height: 12),
      const InfoNote(text: 'Demo profile only. Real child information is not stored or transmitted in this preview.'),
    ],
  );
}

class RidesPage extends StatelessWidget {
  const RidesPage({super.key});
  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.all(20),
    children: [
      const PageHeading(title: 'Rides', subtitle: 'Your upcoming and previous ride requests.'),
      const SectionTitle(title: 'Upcoming'),
      Card(child: ListTile(
        leading: const CircleAvatar(backgroundColor: Color(0xFFE0F2F1), child: Icon(Icons.directions_car, color: teal)),
        title: const Text('School pickup', style: TextStyle(fontWeight: FontWeight.w800)),
        subtitle: const Text('Today · 4:15 PM\nGreen Valley School → Home'),
        isThreeLine: true,
        trailing: const StatusPill(label: 'Scheduled', color: teal),
        onTap: () => _notice(context),
      )),
      const SizedBox(height: 18),
      const SectionTitle(title: 'Recent activity'),
      const Card(child: ListTile(
        leading: CircleAvatar(backgroundColor: Color(0xFFFFF3D6), child: Icon(Icons.history, color: Color(0xFFB7791F))),
        title: Text('No completed rides yet'),
        subtitle: Text('Your completed rides will appear here.'),
      )),
      const InfoNote(text: 'Ride status and tracking in this preview are illustrative only. No live driver or GPS connection is active.'),
    ],
  );
}

class ProfilePage extends StatelessWidget {
  const ProfilePage({super.key});
  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.all(20),
    children: [
      const PageHeading(title: 'Profile', subtitle: 'Your account and family settings.'),
      const Card(child: ListTile(
        leading: CircleAvatar(backgroundColor: Color(0xFFE0F2F1), child: Icon(Icons.person, color: teal)),
        title: Text('Parent account'),
        subtitle: Text('Demo account · Not signed in'),
      )),
      for (final item in [
        (Icons.location_on_outlined, 'Saved addresses'),
        (Icons.notifications_outlined, 'Notifications'),
        (Icons.help_outline, 'Help & support'),
        (Icons.privacy_tip_outlined, 'Privacy and safety'),
      ]) Card(child: ListTile(
        leading: Icon(item.$1, color: teal),
        title: Text(item.$2),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => _notice(context),
      )),
      const InfoNote(text: 'Authentication, account settings and support actions will connect to approved services in a later integration stage.'),
    ],
  );
}

class PageHeading extends StatelessWidget {
  final String title;
  final String subtitle;
  const PageHeading({super.key, required this.title, required this.subtitle});
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 22, top: 8),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(title, style: const TextStyle(fontSize: 27, fontWeight: FontWeight.w900)),
      const SizedBox(height: 6),
      Text(subtitle, style: const TextStyle(color: Color(0xFF64748B), height: 1.4)),
    ]),
  );
}

class SectionTitle extends StatelessWidget {
  final String title;
  final String? action;
  const SectionTitle({super.key, required this.title, this.action});
  @override
  Widget build(BuildContext context) => Row(children: [
    Expanded(child: Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800))),
    if (action != null) Text(action!, style: const TextStyle(color: teal, fontSize: 11, fontWeight: FontWeight.w700)),
  ]);
}

class StatCard extends StatelessWidget {
  final IconData icon;
  final String title;
  final String value;
  final Color color;
  const StatCard({super.key, required this.icon, required this.title, required this.value, required this.color});
  @override
  Widget build(BuildContext context) => Card(child: Padding(
    padding: const EdgeInsets.all(16),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Icon(icon, color: color),
      const SizedBox(height: 12),
      Text(value, style: const TextStyle(fontSize: 25, fontWeight: FontWeight.w900)),
      Text(title, style: const TextStyle(color: Color(0xFF64748B), fontSize: 12)),
    ]),
  ));
}

class RouteLine extends StatelessWidget {
  final String from;
  final String to;
  const RouteLine({super.key, required this.from, required this.to});
  @override
  Widget build(BuildContext context) => Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
    const Column(children: [
      Icon(Icons.radio_button_checked, size: 16, color: teal),
      SizedBox(height: 3),
      SizedBox(height: 20, child: VerticalDivider(color: Color(0xFFCBD5E1), thickness: 1.5)),
      Icon(Icons.location_on, size: 17, color: orange),
    ]),
    const SizedBox(width: 10),
    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(from, style: const TextStyle(fontWeight: FontWeight.w700)),
      const SizedBox(height: 20),
      Text(to, style: const TextStyle(fontWeight: FontWeight.w700)),
    ])),
  ]);
}

class StatusPill extends StatelessWidget {
  final String label;
  final Color color;
  const StatusPill({super.key, required this.label, required this.color});
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(color: color.withValues(alpha: .10), borderRadius: BorderRadius.circular(30)),
    child: Text(label, style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w800)),
  );
}

class InfoNote extends StatelessWidget {
  final String text;
  const InfoNote({super.key, required this.text});
  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.only(top: 18),
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(color: const Color(0xFFFFF7E6), borderRadius: BorderRadius.circular(14)),
    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Icon(Icons.info_outline, color: Color(0xFFB7791F), size: 19),
      const SizedBox(width: 9),
      Expanded(child: Text(text, style: const TextStyle(fontSize: 12, height: 1.4, color: ink))),
    ]),
  );
}

void _notice(BuildContext context) {
  ScaffoldMessenger.of(context).showSnackBar(
    const SnackBar(content: Text('This is a UI preview. Live service integration is not active yet.')),
  );
}
