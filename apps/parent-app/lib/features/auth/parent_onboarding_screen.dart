import 'package:flutter/material.dart';
import 'package:kid_t_flutter_kit/kid_t_flutter_kit.dart';
import '../../core/theme/parent_theme.dart';

/// 5-screen animated story ("flash screen") carousel for Kid T Parent App:
/// 1. Less than ₹1 a day (Purple BG + White Text + Shield GIF)
/// 2. Register child & Student ID Card
/// 3. Attach once to your neighborhood Auto Driver
/// 4. Pickup notifications & 2-minute stop countdown
/// 5. Full live GPS tracking & driving speed
class ParentOnboardingScreen extends StatefulWidget {
  const ParentOnboardingScreen({
    super.key,
    required this.onFinished,
  });

  final VoidCallback onFinished;

  @override
  State<ParentOnboardingScreen> createState() => _ParentOnboardingScreenState();
}

class _FlashSlide {
  const _FlashSlide({
    required this.gifAsset,
    required this.badge,
    required this.title,
    required this.story,
    this.isDarkPurpleTheme = false,
    this.accentColor = ParentTheme.vibrantMint,
    this.localizedTitleKey,
  });

  final String gifAsset;
  final String badge;
  final String title;
  final String story;
  final bool isDarkPurpleTheme;
  final Color accentColor;
  final String? localizedTitleKey;
}

class _ParentOnboardingScreenState extends State<ParentOnboardingScreen> {
  final PageController _pageCtrl = PageController();
  int _pageIndex = 0;

  static const List<_FlashSlide> _slides = [
    _FlashSlide(
      gifAsset: 'assets/animations/story_1_safety.gif',
      badge: 'LESS THAN ₹1 / DAY · ₹29/MO',
      title: "Less than ₹1 a day to monitor your child's safety.",
      localizedTitleKey: 'safety_banner_title',
      story:
          'Every morning pickup and afternoon drop protected for just ₹29/month per child — complete peace of mind for every parent.',
      isDarkPurpleTheme: true,
      accentColor: ParentTheme.vibrantMint,
    ),
    _FlashSlide(
      gifAsset: 'assets/animations/story_2_register.gif',
      badge: 'STEP 2 OF 5 · REGISTER',
      title: 'Quick 1-Minute Registration',
      story:
          'Sign in with your mobile number or Google, add your child profile, and link their Student ID Card for verified scans.',
      accentColor: Color(0xFF7C3AED),
    ),
    _FlashSlide(
      gifAsset: 'assets/animations/story_3_attach_driver.gif',
      badge: 'STEP 3 OF 5 · ATTACH TO DRIVER',
      title: 'Attach Your Regular Auto Driver',
      story:
          'Connect once using your neighborhood Auto Driver’s mobile number and select your pickup stop — zero daily booking.',
      accentColor: ParentTheme.vibrantMint,
    ),
    _FlashSlide(
      gifAsset: 'assets/animations/story_4_pickup_alert.gif',
      badge: 'STEP 4 OF 5 · PICKUP ALERTS',
      title: '2-Min Countdown & Pickup Alerts',
      story:
          'Get a live 2-minute countdown before the auto reaches your stop, plus instant Student ID scan proof with time & location.',
      accentColor: Color(0xFFD97706),
    ),
    _FlashSlide(
      gifAsset: 'assets/animations/story_5_live_tracking.gif',
      badge: 'STEP 5 OF 5 · FULL TRACKING',
      title: 'Full Live Tracking & Speed',
      story:
          'Watch your child’s auto on Google Maps with live location and driving speed (km/h) from trip start until safe drop.',
      accentColor: Color(0xFF0284C7),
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
        duration: const Duration(milliseconds: 320),
        curve: Curves.easeOutCubic,
      );
    } else {
      widget.onFinished();
    }
  }

  @override
  Widget build(BuildContext context) {
    final current = _slides[_pageIndex];
    final isPurple = current.isDarkPurpleTheme;
    final isLast = _pageIndex == _slides.length - 1;

    return AnimatedContainer(
      duration: const Duration(milliseconds: 350),
      curve: Curves.easeInOut,
      color: isPurple ? ParentTheme.deepPlum : const Color(0xFFFAF7FD),
      child: Scaffold(
        backgroundColor: Colors.transparent,
        body: SafeArea(
          child: Column(
            children: [
              // Top bar: Brand + Language + Skip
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
                        color: isPurple
                            ? Colors.white.withValues(alpha: 0.14)
                            : ParentTheme.deepPlum,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Image.asset(
                            'assets/kid-t-icon.png',
                            width: 18,
                            height: 18,
                            fit: BoxFit.contain,
                          ),
                          const SizedBox(width: 6),
                          const Text(
                            'Kid T Parent',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Spacer(),
                    if (KidTLanguageScope.maybeOf(context) != null)
                      PopupMenuButton<String>(
                        tooltip: 'Language',
                        onSelected: (code) => KidTLanguageScope.of(context)
                            .setLanguageByCode(code),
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
                            color: isPurple
                                ? Colors.white.withValues(alpha: 0.14)
                                : ParentTheme.softLavender,
                            borderRadius: BorderRadius.circular(999),
                          ),
                          child: Text(
                            KidTLocalizations.nativeName(
                              KidTLanguageScope.of(context).lang,
                            ),
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: FontWeight.w800,
                              color: isPurple
                                  ? Colors.white
                                  : ParentTheme.deepPlum,
                            ),
                          ),
                        ),
                      ),
                    TextButton(
                      key: const Key('btn_parent_onboarding_skip'),
                      onPressed: widget.onFinished,
                      child: Text(
                        KidTLanguageScope.tr(context, 'skip'),
                        style: TextStyle(
                          color: isPurple
                              ? Colors.white70
                              : ParentTheme.textMuted,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              // 5-Slide Animated Story PageView
              Expanded(
                child: PageView.builder(
                  controller: _pageCtrl,
                  itemCount: _slides.length,
                  onPageChanged: (i) => setState(() => _pageIndex = i),
                  itemBuilder: (context, index) {
                    final slide = _slides[index];
                    final dark = slide.isDarkPurpleTheme;
                    final titleText = slide.localizedTitleKey != null
                        ? KidTLanguageScope.tr(context, slide.localizedTitleKey!)
                        : slide.title;

                    return TweenAnimationBuilder<double>(
                      key: ValueKey('slide_${index}_$_pageIndex'),
                      tween: Tween(begin: 0.0, end: 1.0),
                      duration: const Duration(milliseconds: 420),
                      curve: Curves.easeOutCubic,
                      builder: (context, value, _) {
                        return Opacity(
                          opacity: value,
                          child: Transform.translate(
                            offset: Offset(0, 18 * (1 - value)),
                            child: Padding(
                              padding:
                                  const EdgeInsets.symmetric(horizontal: 26),
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  // Animated Illustration GIF (borderless)
                                  Container(
                                    width: 260,
                                    height: 196,
                                    decoration: BoxDecoration(
                                      color: dark
                                          ? const Color(0xFF26043A)
                                          : const Color(0xFFFAF7FD),
                                      borderRadius: BorderRadius.circular(28),
                                    ),
                                    clipBehavior: Clip.antiAlias,
                                    child: Image.asset(
                                      slide.gifAsset,
                                      fit: BoxFit.cover,
                                      gaplessPlayback: true,
                                    ),
                                  ),
                                  const SizedBox(height: 26),

                                  // Step Badge
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 13,
                                      vertical: 5,
                                    ),
                                    decoration: BoxDecoration(
                                      color: dark
                                          ? ParentTheme.vibrantMint
                                          : ParentTheme.softLavender,
                                      borderRadius: BorderRadius.circular(999),
                                    ),
                                    child: Text(
                                      slide.badge,
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w900,
                                        color: dark
                                            ? Colors.white
                                            : ParentTheme.deepPlum,
                                        letterSpacing: 0.7,
                                      ),
                                    ),
                                  ),
                                  const SizedBox(height: 14),

                                  // Title (White text on Slide 1 purple BG!)
                                  Text(
                                    titleText,
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      fontSize: 23,
                                      fontWeight: FontWeight.w900,
                                      color: dark
                                          ? Colors.white
                                          : ParentTheme.deepPlum,
                                      height: 1.2,
                                      letterSpacing: -0.3,
                                    ),
                                  ),
                                  const SizedBox(height: 12),

                                  // Story Copy
                                  Text(
                                    slide.story,
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      fontSize: 14.5,
                                      color: dark
                                          ? Colors.white.withValues(alpha: 0.9)
                                          : ParentTheme.textSecondary,
                                      height: 1.5,
                                      fontWeight: FontWeight.w500,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        );
                      },
                    );
                  },
                ),
              ),

              // Dots + Next / Get Started CTA
              Padding(
                padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: List.generate(
                        _slides.length,
                        (i) => AnimatedContainer(
                          duration: const Duration(milliseconds: 240),
                          margin: const EdgeInsets.symmetric(horizontal: 4),
                          height: 8,
                          width: _pageIndex == i ? 26 : 8,
                          decoration: BoxDecoration(
                            color: _pageIndex == i
                                ? (isPurple
                                    ? ParentTheme.vibrantMint
                                    : ParentTheme.deepPlum)
                                : (isPurple
                                    ? Colors.white24
                                    : ParentTheme.cardBorder),
                            borderRadius: BorderRadius.circular(999),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 22),
                    FilledButton(
                      key: const Key('btn_parent_onboarding_next'),
                      style: FilledButton.styleFrom(
                        backgroundColor: isPurple || isLast
                            ? ParentTheme.vibrantMint
                            : ParentTheme.deepPlum,
                        foregroundColor: Colors.white,
                        minimumSize: const Size.fromHeight(54),
                        shape: const StadiumBorder(),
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
      ),
    );
  }
}
