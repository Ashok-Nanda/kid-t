import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../../core/theme/driver_theme.dart';

/// 4-screen Driver onboarding ("flash screen") carousel explaining how Kid T
/// works for private auto-rickshaw drivers.
class DriverOnboardingScreen extends StatefulWidget {
  const DriverOnboardingScreen({
    super.key,
    required this.onFinished,
  });

  final VoidCallback onFinished;

  @override
  State<DriverOnboardingScreen> createState() => _DriverOnboardingScreenState();
}

class _OnboardingSlide {
  const _OnboardingSlide({
    required this.icon,
    required this.accentColor,
    required this.badge,
    required this.title,
    required this.description,
  });

  final IconData icon;
  final Color accentColor;
  final String badge;
  final String title;
  final String description;
}

class _DriverOnboardingScreenState extends State<DriverOnboardingScreen> {
  final PageController _pageCtrl = PageController();
  int _pageIndex = 0;

  static List<_OnboardingSlide> _slides = [
    _OnboardingSlide(
      icon: Icons.add_location_alt_rounded,
      accentColor: DriverTheme.vibrantMint,
      badge: 'STEP 1 OF 4',
      title: 'Pin Your Route & Stops',
      description:
          'Set your daily pickup and drop stops directly on Google Maps. Add or insert new stops between any two stops anytime.',
    ),
    _OnboardingSlide(
      icon: Icons.groups_rounded,
      accentColor: Color(0xFF7C3AED),
      badge: 'STEP 2 OF 4',
      title: 'Attach Kids Once',
      description:
          'Parents link their child using your mobile number and choose their stop. Accept once — zero daily ride requests.',
    ),
    _OnboardingSlide(
      icon: Icons.speed_rounded,
      accentColor: Color(0xFF0284C7),
      badge: 'STEP 3 OF 4',
      title: 'Start Ride & Share Live Speed',
      description:
          'No online/offline switch needed. Your GPS location and driving speed share only while an actual trip is running.',
    ),
    _OnboardingSlide(
      icon: Icons.qr_code_scanner_rounded,
      accentColor: Color(0xFFD97706),
      badge: 'STEP 4 OF 4',
      title: 'Scan ID & Earn ₹11/Child',
      description:
          'Scan each child\'s ID card at pickup and drop for instant parent alerts, 2-min countdowns, and monthly UPI payouts.',
    ),
  ];

  @override
  void dispose() {
    _pageCtrl.dispose();
    super.dispose();
  }

  void _next() {
    if (_pageIndex < _slides.length - 1) {
      _pageCtrl.nextPage(
        duration: const Duration(milliseconds: 280),
        curve: Curves.easeOutCubic,
      );
    } else {
      widget.onFinished();
    }
  }

  @override
  Widget build(BuildContext context) {
    final isLast = _pageIndex == _slides.length - 1;
    return Scaffold(
      backgroundColor: DriverTheme.canvas,
      body: SafeArea(
        child: Column(
          children: [
            // Top bar with Brand, Language Picker & Skip
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 12, 4),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 5,
                    ),
                    decoration: BoxDecoration(
                      color: DriverTheme.vibrantMint,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      'Kid T Driver',
                      style: TextStyle(
                        color: DriverTheme.onPrimary,
                        fontSize: 13,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                  const Spacer(),
                  if (KidTLanguageScope.maybeOf(context) != null)
                    PopupMenuButton<String>(
                      tooltip: 'Language',
                      onSelected: (code) =>
                          KidTLanguageScope.of(context).setLanguageByCode(code),
                      itemBuilder: (_) => KidTLocalizations.languageOptions
                          .map(
                            (o) => PopupMenuItem<String>(
                              value: o['code'],
                              child: Text(o['native'] ?? ''),
                            ),
                          )
                          .toList(),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: DriverTheme.softLavender,
                          borderRadius: BorderRadius.circular(999),
                        ),
                        child: Text(
                          KidTLocalizations.nativeName(
                            KidTLanguageScope.of(context).lang,
                          ),
                          style: TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w800,
                            color: DriverTheme.deepPlum,
                          ),
                        ),
                      ),
                    ),
                  TextButton(
                    key: const Key('btn_onboarding_skip'),
                    onPressed: widget.onFinished,
                    child: Text(
                      KidTLanguageScope.tr(context, 'skip'),
                      style: TextStyle(
                        color: DriverTheme.inkMuted,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Swipeable 4-slide PageView
            Expanded(
              child: PageView.builder(
                controller: _pageCtrl,
                itemCount: _slides.length,
                onPageChanged: (i) => setState(() => _pageIndex = i),
                itemBuilder: (context, index) {
                  final slide = _slides[index];
                  return Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 28),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          width: 148,
                          height: 148,
                          decoration: BoxDecoration(
                            color: slide.accentColor.withValues(alpha: 0.12),
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: slide.accentColor.withValues(alpha: 0.35),
                              width: 2,
                            ),
                          ),
                          child: Icon(
                            slide.icon,
                            size: 68,
                            color: slide.accentColor,
                          ),
                        ),
                        const SizedBox(height: 30),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: DriverTheme.softLavender,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            slide.badge,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: DriverTheme.vibrantMint,
                              letterSpacing: 0.8,
                            ),
                          ),
                        ),
                        const SizedBox(height: 14),
                        Text(
                          slide.title,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w900,
                            color: DriverTheme.inkDark,
                            height: 1.2,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          slide.description,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 14.5,
                            color: DriverTheme.inkBody,
                            height: 1.5,
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),

            // Indicators + Next / Get Started CTA
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                      _slides.length,
                      (i) => AnimatedContainer(
                        duration: const Duration(milliseconds: 220),
                        margin: const EdgeInsets.symmetric(horizontal: 4),
                        height: 8,
                        width: _pageIndex == i ? 26 : 8,
                        decoration: BoxDecoration(
                          color: _pageIndex == i
                              ? DriverTheme.deepPlum
                              : DriverTheme.cardBorder,
                          borderRadius: BorderRadius.circular(999),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 22),
                  FilledButton(
                    key: const Key('btn_onboarding_next'),
                    style: FilledButton.styleFrom(
                      backgroundColor: DriverTheme.vibrantMint,
                      foregroundColor: DriverTheme.onPrimary,
                      minimumSize: const Size.fromHeight(54),
                      shape: DriverTheme.pillShape,
                    ),
                    onPressed: _next,
                    child: Text(
                      isLast
                          ? KidTLanguageScope.tr(context, 'get_started')
                          : KidTLanguageScope.tr(context, 'next'),
                      style: const TextStyle(
                        fontSize: 15.5,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
