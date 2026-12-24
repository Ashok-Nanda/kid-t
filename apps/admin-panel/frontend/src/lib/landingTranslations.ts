export type LandingLang = 'en' | 'ta' | 'te' | 'kn' | 'hi' | 'ml';

export const LANG_OPTIONS: Array<{ code: LandingLang; label: string; native: string }> = [
  { code: 'en', label: 'EN', native: 'English' },
  { code: 'ta', label: 'த', native: 'தமிழ்' },
  { code: 'te', label: 'తె', native: 'తెలుగు' },
  { code: 'kn', label: 'ಕ', native: 'ಕನ್ನಡ' },
  { code: 'hi', label: 'हि', native: 'हिन्दी' },
  { code: 'ml', label: 'മ', native: 'മലയാളം' },
];

export interface LandingCopy {
  tagline: string;
  nav: {
    rideStory: string;
    setup: string;
    pricing: string;
    refer: string;
    policies: string;
    parentApp: string;
    driverApp: string;
    opsPanel: string;
  };
  marquee: string[];
  setup: {
    badge: string;
    headingPrefix: string;
    headingParent: string;
    headingAnd: string;
    headingDriver: string;
    subtext: string;
    tabParent: string;
    tabDriver: string;
    parentSteps: Array<{ step: string; badge: string; title: string; body: string }>;
    driverSteps: Array<{ step: string; badge: string; title: string; body: string }>;
    bannerBadge: string;
    bannerTitle: string;
    bannerBody: string;
    openParent: string;
    openDriver: string;
  };
  safety: {
    heading: string;
    subtext: string;
    cards: Array<{ title: string; body: string }>;
  };
  pricing: {
    badge: string;
    heading: string;
    subtext: string;
    parentPlanBadge: string;
    lessThanRupee: string;
    perMonth: string;
    perChildNote: string;
    parentFeatures: string[];
    subscribeCta: string;
    fareNote: string;
    driverBadge: string;
    driverFreeBadge: string;
    driverEarnTitle: string;
    driverEarnSub: string;
    driverBody: string;
    driverCta: string;
    paymentTitle: string;
    billingCycle: string;
    billingValue: string;
    driverPayout: string;
    driverPayoutValue: string;
    referralBenefit: string;
    referralBenefitValue: string;
  };
  refer: {
    badge: string;
    headingPrefix: string;
    headingHighlight: string;
    headingSuffix: string;
    subtext: string;
    steps: Array<{ step: string; title: string; desc: string }>;
    walletTitle: string;
    maxPill: string;
    codeLabel: string;
    copy: string;
    copied: string;
    trackerLabel: string;
    cta: string;
  };
  footer: {
    about: string;
    explore: string;
    apps: string;
    policiesTitle: string;
    copyrightRight: string;
  };
}

export const LANDING_TRANSLATIONS: Record<LandingLang, LandingCopy> = {
  en: {
    tagline: 'Trust. Track. Transparency.',
    nav: {
      rideStory: '3D Ride Story',
      setup: 'Setup Guide',
      pricing: 'Pricing (₹29/mo)',
      refer: 'Refer & Earn',
      policies: 'Policies',
      parentApp: 'Parent App',
      driverApp: 'Driver App',
      opsPanel: 'Operations Panel',
    },
    marquee: [
      '₹29 / Month per Child',
      'Auto Drivers Earn ₹11 / Child',
      'Refer up to 6 Friends · 1 Month Free Each',
      'Zero Daily Booking',
      '2-Minute Live Stop Countdown',
      'Student ID Card Pickup & Drop Scan',
      'Live GPS + Driving Speed (km/h)',
      'Multi-Language Support',
    ],
    setup: {
      badge: 'One-Time Setup · Zero Daily Booking',
      headingPrefix: 'See How Setup Works Inside the App for ',
      headingParent: 'Parents',
      headingAnd: ' & ',
      headingDriver: 'Auto Drivers',
      subtext:
        'Tap any step below to preview the exact mobile screen. Parents never book daily rides, and Auto Drivers never accept daily requests.',
      tabParent: 'For Parents',
      tabDriver: 'For Auto Drivers',
      parentSteps: [
        {
          step: '01',
          badge: '1 Min',
          title: 'Add Child & Student ID',
          body: 'Create your child profile and link their Student ID Card for verified pickup & drop scans.',
        },
        {
          step: '02',
          badge: 'Mobile Number',
          title: 'Link Regular Auto Driver',
          body: 'Enter your neighborhood Auto Driver’s mobile number once—no daily booking or bidding.',
        },
        {
          step: '03',
          badge: 'One-Time',
          title: 'Assign Stop on Driver Route',
          body: 'Pick your child’s morning pickup and afternoon drop stops from your driver’s published route.',
        },
        {
          step: '04',
          badge: 'Automatic',
          title: 'Live Countdown, ID Scan & Speed',
          body: 'Get 2-minute stop countdowns, Student ID scan proofs (time & GPS), and live driving speed.',
        },
      ],
      driverSteps: [
        {
          step: '01',
          badge: 'Earn ₹11/Child',
          title: 'Register Free with Mobile',
          body: 'Join free with your mobile number & auto details—plus earn ₹11/- per active child every month.',
        },
        {
          step: '02',
          badge: 'Accept Once',
          title: 'Accept Regular Children',
          body: 'Approve linked children from your regular families once onto your daily roster.',
        },
        {
          step: '03',
          badge: 'Daily Route',
          title: 'Create Morning & Return Stops',
          body: 'Set up your daily stops once so parents can assign their child’s exact pickup & drop points.',
        },
        {
          step: '04',
          badge: '1-Tap Start',
          title: 'Start Ride & Scan Student ID',
          body: 'Tap Start Ride and scan each child’s Student ID Card at pickup & drop—parents get alerted automatically.',
        },
      ],
      bannerBadge: 'After One-Time Setup · 100% Automatic Every Day',
      bannerTitle: 'Morning Pickup & Afternoon Return — Zero Daily Hassle',
      bannerBody:
        'Driver starts the ride → Parent gets instant alert → 2-minute live stop countdown → Student ID Card scan sends exact time & location → Live map + driving speed → Safe drop notification.',
      openParent: 'Open Parent App →',
      openDriver: 'Open Driver App',
    },
    safety: {
      heading: 'Built Around Parent Peace of Mind',
      subtext:
        'Every daily auto commute combines verified Student ID Card scans, transparent driving speed telemetry, and privacy-first active-only GPS.',
      cards: [
        {
          title: 'Student ID Card Scan',
          body: 'Driver scans your child’s Student ID Card at pickup & drop-off, sending an instant timestamp and GPS location alert.',
        },
        {
          title: '2-Minute Stop Countdown',
          body: 'A live 02:00 → 00:00 countdown alerts you right before the auto arrives so your child never waits outside alone.',
        },
        {
          title: 'Live GPS & Driving Speed',
          body: 'Track real-time map location and driving speed (km/h) during active rides with honest Live / Stale signal transparency.',
        },
        {
          title: 'Trusted Regular Drivers',
          body: 'Built exclusively for Parents & verified neighborhood Auto Drivers with encrypted parent-child access control.',
        },
      ],
    },
    pricing: {
      badge: 'Simple, Transparent Pricing & Driver Rewards',
      heading: '₹29 / Month per Child for Parents. Auto Drivers Earn ₹11 / Child.',
      subtext:
        'Complete daily safety tracking for less than ₹1 a day. Auto Drivers use the app free and earn ₹11/- per subscribed child every month.',
      parentPlanBadge: 'Parent Safety Plan',
      lessThanRupee: 'Less than ₹1 / day',
      perMonth: '/ month',
      perChildNote: '₹29/- per child',
      parentFeatures: [
        'Morning & Afternoon recurring trip alerts',
        'Live 2-minute stop arrival countdown',
        'Student ID Card pickup & drop scan proof',
        'Real-time GPS map & driving speed (km/h)',
        'Up to 6 referrals = 6 Months Free!',
        'Cancel or pause anytime · Zero lock-in',
      ],
      subscribeCta: 'Subscribe in Parent App',
      fareNote:
        'Note: ₹29/month covers Kid T live tracking & safety notifications. Regular auto fare is paid directly to your Auto Driver as usual.',
      driverBadge: 'Auto Driver Reward',
      driverFreeBadge: '₹0 App Fee + Earn Monthly',
      driverEarnTitle: '₹11',
      driverEarnSub: '/ child / month earned by Driver',
      driverBody:
        'Auto Drivers use Kid T completely free, keep 100% of their regular auto fare, AND earn ₹11/- every month for each subscribed child on their route!',
      driverCta: 'Join Free Auto Driver App →',
      paymentTitle: 'Supported Payment Methods',
      billingCycle: 'Parent Subscription',
      billingValue: '₹29/- per child / month',
      driverPayout: 'Auto Driver Earning',
      driverPayoutValue: '₹11/- per child / month (UPI)',
      referralBenefit: 'Referral Reward',
      referralBenefitValue: '1 Month Free per referral (Max 6)',
    },
    refer: {
      badge: 'Refer & Earn · Max 6 Referrals',
      headingPrefix: 'Refer Fellow Parents. Get ',
      headingHighlight: '1 Month Free',
      headingSuffix: ' for Each Referral (Max 6).',
      subtext:
        'Share your referral code with up to 6 fellow parents. Every time a referred parent activates their ₹29/month child subscription, you get 1 full month free—up to 6 free months!',
      steps: [
        {
          step: '1',
          title: 'Share Your Code',
          desc: 'Invite up to 6 neighbors or fellow parents.',
        },
        {
          step: '2',
          title: 'Friend Subscribes (₹29/mo)',
          desc: 'They activate their monthly child plan.',
        },
        {
          step: '3',
          title: 'Get 1 Month Free',
          desc: 'Credited automatically · Up to 6 months free!',
        },
      ],
      walletTitle: 'Parent Referral Tracker',
      maxPill: 'Max 6 Referrals · 1 Mo Free Each',
      codeLabel: 'Your Sample Referral Code',
      copy: 'Copy',
      copied: 'Copied ✓',
      trackerLabel: '6 Referral Reward Slots (1 Month Free Each)',
      cta: 'Open Parent App to Refer Friends',
    },
    footer: {
      about:
        'Daily recurring auto-rickshaw tracking built exclusively for Parents and their trusted neighborhood Auto Drivers. ₹29/month per child, and Auto Drivers earn ₹11/child.',
      explore: 'Explore',
      apps: 'Applications',
      policiesTitle: 'Policies & Legal',
      copyrightRight:
        '₹29/month per child (Parents) · ₹11/child reward (Auto Drivers) · Max 6 Referrals (1 Month Free Each)',
    },
  },

  ta: {
    tagline: 'நம்பிக்கை. கண்காணிப்பு. வெளிப்படைத்தன்மை.',
    nav: {
      rideStory: '3D பயணக் கதை',
      setup: 'அமைப்பு வழிகாட்டி',
      pricing: 'கட்டணம் (₹29/மாதம்)',
      refer: 'பரிந்துரை & இலவசம்',
      policies: 'கொள்கைகள்',
      parentApp: 'பெற்றோர் செயலி',
      driverApp: 'ஓட்டுநர் செயலி',
      opsPanel: 'நிர்வாக தளம்',
    },
    marquee: [
      'குழந்தைக்கு மாதம் ₹29 மட்டுமே',
      'ஆட்டோ ஓட்டுநருக்கு ஒரு குழந்தைக்கு ₹11 வருமானம்',
      'அதிகபட்சம் 6 பரிந்துரைகள் · ஒவ்வொன்றிற்கும் 1 மாதம் இலவசம்',
      'தினசரி முன்பதிவு தேவையில்லை',
      '2 நிமிட நேரலை கவுண்டவுன்',
      'மாணவர் ID கார்டு ஸ்கேன்',
      'நேரலை GPS & வேகம் (km/h)',
      'பல மொழி ஆதரவு',
    ],
    setup: {
      badge: 'ஒருமுறை அமைப்பு · தினசரி முன்பதிவு இல்லை',
      headingPrefix: 'மொபைல் செயலியில் அமைப்பு முறையைப் பாருங்கள் — ',
      headingParent: 'பெற்றோர்',
      headingAnd: ' & ',
      headingDriver: 'ஆட்டோ ஓட்டுநர்கள்',
      subtext:
        'ஒவ்வொரு படியையும் தட்டி மொபைல் திரையைப் பாருங்கள். பெற்றோர் தினமும் ஆட்டோ புக் செய்ய வேண்டாம்; ஓட்டுநர் தினமும் ஏற்க வேண்டாம்.',
      tabParent: 'பெற்றோருக்கு',
      tabDriver: 'ஆட்டோ ஓட்டுநர்களுக்கு',
      parentSteps: [
        {
          step: '01',
          badge: '1 நிமிடம்',
          title: 'குழந்தை & மாணவர் ID சேர்க்கவும்',
          body: 'பெற்றோர் செயலியில் குழந்தையின் விவரம் மற்றும் மாணவர் ID கார்டை சேர்க்கவும்.',
        },
        {
          step: '02',
          badge: 'மொபைல் எண்',
          title: 'வழக்கமான ஆட்டோ ஓட்டுநரை இணைக்கவும்',
          body: 'உங்கள் வழக்கமான ஆட்டோ ஓட்டுநரின் மொபைல் எண்ணை ஒருமுறை இணைக்கவும்.',
        },
        {
          step: '03',
          badge: 'ஒருமுறை',
          title: 'நிறுத்தங்களைத் தேர்ந்தெடுக்கவும்',
          body: 'ஓட்டுநர் உருவாக்கிய வழித்தடத்தில் குழந்தையின் காலை/மாலை நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்.',
        },
        {
          step: '04',
          badge: 'தானியங்கி',
          title: 'நேரலை கவுண்டவுன், ID ஸ்கேன் & வேகம்',
          body: '2 நிமிட கவுண்டவுன், ID ஸ்கேன் நேரம்/இடம் மற்றும் நேரலை ஆட்டோ வேகத்தைப் பெறுங்கள்.',
        },
      ],
      driverSteps: [
        {
          step: '01',
          badge: '₹11/குழந்தை',
          title: 'இலவசமாகப் பதிவு செய்யவும்',
          body: 'மொபைல் எண்ணுடன் இலவசமாகப் பதிவு செய்து, ஒரு குழந்தைக்கு மாதம் ₹11/- பெறுங்கள்.',
        },
        {
          step: '02',
          badge: 'ஒருமுறை ஏற்பு',
          title: 'வழக்கமான குழந்தைகளை ஏற்கவும்',
          body: 'உங்கள் வழக்கமான குடும்பங்களின் குழந்தைகளை ஒருமுறை பட்டியலில் ஏற்கவும்.',
        },
        {
          step: '03',
          badge: 'தினசரி வழி',
          title: 'காலை & மாலை நிறுத்தங்களை அமைக்கவும்',
          body: 'உங்கள் தினசரி வழித்தட நிறுத்தங்களை ஒருமுறை உருவாக்கவும்.',
        },
        {
          step: '04',
          badge: '1-தட்டல்',
          title: 'பயணம் தொடங்கி ID ஸ்கேன் செய்யவும்',
          body: 'பயணத்தைத் தொடங்கி மாணவர் ID கார்டை ஸ்கேன் செய்தால் பெற்றோருக்கு உடனே அறிவிப்பு செல்லும்.',
        },
      ],
      bannerBadge: 'ஒருமுறை அமைத்தபின் · தினமும் 100% தானியங்கி',
      bannerTitle: 'காலை பிக்-அப் & மாலை திரும்புதல் — எளிமையான பயணம்',
      bannerBody:
        'ஓட்டுநர் பயணம் தொடங்குவார் → பெற்றோருக்கு அறிவிப்பு → 2 நிமிட கவுண்டவுன் → மாணவர் ID ஸ்கேன் → நேரலை GPS & வேகம் → பாதுகாப்பான இறக்கம்.',
      openParent: 'பெற்றோர் செயலி →',
      openDriver: 'ஓட்டுநர் செயலி',
    },
    safety: {
      heading: 'பெற்றோரின் மனநிம்மதிக்காக உருவாக்கப்பட்டது',
      subtext:
        'ஒவ்வொரு ஆட்டோ பயணத்திலும் மாணவர் ID ஸ்கேன், நேரலை வேகம் மற்றும் பாதுகாப்பான GPS கண்காணிப்பு.',
      cards: [
        {
          title: 'மாணவர் ID கார்டு ஸ்கேன்',
          body: 'ஏறும் போதும் இறங்கும் போதும் ID ஸ்கேன் செய்து நேரம் & இடத்தை பெற்றோருக்கு அனுப்பும்.',
        },
        {
          title: '2 நிமிட நேரலை கவுண்டவுன்',
          body: 'ஆட்டோ நிறுத்தத்திற்கு வருவதற்கு 2 நிமிடம் முன் நேரலை கவுண்டவுன் அறிவிப்பு.',
        },
        {
          title: 'நேரலை GPS & வேகம்',
          body: 'பயணத்தின் போது ஆட்டோவின் இடத்தையும் வேகத்தையும் (km/h) நேரலையில் பார்க்கலாம்.',
        },
        {
          title: 'நம்பகமான ஆட்டோ ஓட்டுநர்கள்',
          body: 'பெற்றோர் மற்றும் வழக்கமான ஆட்டோ ஓட்டுநர்களுக்காக மட்டுமே பாதுகாப்பாக உருவாக்கப்பட்டது.',
        },
      ],
    },
    pricing: {
      badge: 'எளிய கட்டணம் & ஓட்டுநர் ஊக்கத்தொகை',
      heading: 'பெற்றோருக்கு மாதம் ₹29/குழந்தை. ஆட்டோ ஓட்டுநருக்கு ₹11/குழந்தை.',
      subtext:
        'ஒரு நாளைக்கு ₹1-க்கும் குறைவான கட்டணத்தில் முழு பாதுகாப்பு. ஆட்டோ ஓட்டுநர்கள் இலவசமாகப் பயன்படுத்தி மாதம் ₹11/- ஒரு குழந்தைக்கு சம்பாதிக்கலாம்.',
      parentPlanBadge: 'பெற்றோர் பாதுகாப்புத் திட்டம்',
      lessThanRupee: 'நாளைக்கு ₹1-க்கும் குறைவு',
      perMonth: '/ மாதம்',
      perChildNote: 'ஒரு குழந்தைக்கு ₹29/-',
      parentFeatures: [
        'காலை & மாலை பயண அறிவிப்புகள்',
        '2 நிமிட நேரலை நிறுத்த கவுண்டவுன்',
        'மாணவர் ID ஸ்கேன் நேரம் & இடம்',
        'நேரலை GPS வரைபடம் & வேகம் (km/h)',
        'அதிகபட்சம் 6 பரிந்துரைகள் = 6 மாதம் இலவசம்!',
        'எப்போது வேண்டுமானாலும் ரத்து செய்யலாம்',
      ],
      subscribeCta: 'பெற்றோர் செயலியில் இணையுங்கள்',
      fareNote:
        'குறிப்பு: ₹29/மாதம் Kid T கண்காணிப்பு சேவைக்கானது. வழக்கமான ஆட்டோ வாடகை ஓட்டுநரிடம் நேரடியாக வழங்கப்படும்.',
      driverBadge: 'ஆட்டோ ஓட்டுநர் வருமானம்',
      driverFreeBadge: '₹0 கட்டணம் + மாத வருமானம்',
      driverEarnTitle: '₹11',
      driverEarnSub: '/ குழந்தை / மாதம் ஓட்டுநருக்கு',
      driverBody:
        'ஆட்டோ ஓட்டுநர்களுக்கு செயலி முற்றிலும் இலவசம்; வழக்கமான வாடகையுடன் ஒவ்வொரு சந்தா குழந்தைக்கும் மாதம் ₹11/- கூடுதல் வருமானம்!',
      driverCta: 'இலவச ஓட்டுநர் செயலி →',
      paymentTitle: 'ஏற்கப்படும் கட்டண முறைகள்',
      billingCycle: 'பெற்றோர் சந்தா',
      billingValue: 'ஒரு குழந்தைக்கு ₹29/- மாதம்',
      driverPayout: 'ஆட்டோ ஓட்டுநர் வருமானம்',
      driverPayoutValue: 'ஒரு குழந்தைக்கு ₹11/- மாதம் (UPI)',
      referralBenefit: 'பரிந்துரை சலுகை',
      referralBenefitValue: 'ஒவ்வொரு பரிந்துரைக்கும் 1 மாதம் இலவசம் (அதிகபட்சம் 6)',
    },
    refer: {
      badge: 'பரிந்துரை & இலவசம் · அதிகபட்சம் 6',
      headingPrefix: 'நண்பர்களை அழைத்து ஒவ்வொரு பரிந்துரைக்கும் ',
      headingHighlight: '1 மாதம் இலவசம்',
      headingSuffix: ' பெறுங்கள் (அதிகபட்சம் 6).',
      subtext:
        'அதிகபட்சம் 6 பெற்றோர்களுக்கு உங்கள் குறியீட்டைப் பகிருங்கள். அவர்கள் ₹29/மாதம் சந்தா செலுத்தும் போது உங்களுக்கு 1 மாதம் இலவசம் கிடைக்கும்.',
      steps: [
        { step: '1', title: 'குறியீட்டைப் பகிருங்கள்', desc: 'அதிகபட்சம் 6 பெற்றோர்களை அழையுங்கள்.' },
        { step: '2', title: '₹29 சந்தா செயல்பாடு', desc: 'அவர்கள் மாதத் திட்டத்தில் இணைய வேண்டும்.' },
        { step: '3', title: '1 மாதம் இலவசம்', desc: 'தானாக இணையும் · 6 மாதங்கள் வரை இலவசம்!' },
      ],
      walletTitle: 'பரிந்துரை நிலை',
      maxPill: 'அதிகபட்சம் 6 · தலா 1 மாதம் இலவசம்',
      codeLabel: 'மாதிரி பரிந்துரை குறியீடு',
      copy: 'நகலெடு',
      copied: 'நகலெடுக்கப்பட்டது ✓',
      trackerLabel: '6 பரிந்துரை நிலைகள் (ஒவ்வொன்றும் 1 மாதம் இலவசம்)',
      cta: 'பெற்றோர் செயலியில் பரிந்துரைக்கவும்',
    },
    footer: {
      about:
        'பெற்றோர் மற்றும் வழக்கமான ஆட்டோ ஓட்டுநர்களுக்கான தினசரி பாதுகாப்பு கண்காணிப்பு. குழந்தைக்கு ₹29/மாதம்; ஓட்டுநருக்கு ₹11/குழந்தை.',
      explore: 'பக்கங்கள்',
      apps: 'செயலிகள்',
      policiesTitle: 'கொள்கைகள் & விதிமுறைகள்',
      copyrightRight:
        'பெற்றோர் ₹29/மாதம் · ஆட்டோ ஓட்டுநர் ₹11/குழந்தை · அதிகபட்சம் 6 பரிந்துரைகள் (தலா 1 மாதம் இலவசம்)',
    },
  },

  te: {
    tagline: 'నమ్మకం. ట్రాకింగ్. పారదర్శకత.',
    nav: {
      rideStory: '3D ప్రయాణ కథ',
      setup: 'సెటప్ గైడ్',
      pricing: 'ధర (₹29/నెల)',
      refer: 'రిఫర్ & ఫ్రీ',
      policies: 'పాలసీలు',
      parentApp: 'పేరెంట్ యాప్',
      driverApp: 'డ్రైవర్ యాప్',
      opsPanel: 'ఆపరేషన్స్ ప్యానెల్',
    },
    marquee: [
      'పిల్లవాడికి నెలకు ₹29 మాత్రమే',
      'ఆటో డ్రైవర్‌కు ప్రతి పిల్లవాడికి ₹11 ఆదాయం',
      'గరిష్టంగా 6 రిఫరల్స్ · ప్రతి దానికి 1 నెల ఉచితం',
      'రోజువారీ బుకింగ్ అవసరం లేదు',
      '2 నిమిషాల లైవ్ కౌంట్‌డౌన్',
      'స్టూడెంట్ ID కార్డ్ స్కాన్',
      'లైవ్ GPS & స్పీడ్ (km/h)',
      'బహుళ భాషా మద్దతు',
    ],
    setup: {
      badge: 'ఒక్కసారి సెటప్ · రోజువారీ బుకింగ్ లేదు',
      headingPrefix: 'మొబైల్ యాప్‌లో సెటప్ ప్రక్రియ చూడండి — ',
      headingParent: 'తల్లిదండ్రులు',
      headingAnd: ' & ',
      headingDriver: 'ఆటో డ్రైవర్లు',
      subtext:
        'ప్రతి స్టెప్‌పై క్లిక్ చేసి మొబైల్ స్క్రీన్ చూడండి. తల్లిదండ్రులు రోజువారీ బుక్ చేయాల్సిన అవసరం లేదు; డ్రైవర్లు రోజువారీ అంగీకరించాల్సిన అవసరం లేదు.',
      tabParent: 'తల్లిదండ్రులకు',
      tabDriver: 'ఆటో డ్రైవర్లకు',
      parentSteps: [
        {
          step: '01',
          badge: '1 నిమిషం',
          title: 'పిల్లవాడు & స్టూడెంట్ ID జోడించండి',
          body: 'పేరెంట్ యాప్‌లో మీ పిల్లవాడి ప్రొఫైల్ మరియు స్టూడెంట్ ID కార్డ్ జోడించండి.',
        },
        {
          step: '02',
          badge: 'మొబైల్ నంబర్',
          title: 'మీ ఆటో డ్రైవర్‌ను లింక్ చేయండి',
          body: 'మీ రెగ్యులర్ ఆటో డ్రైవర్ మొబైల్ నంబర్‌తో ఒక్కసారి లింక్ చేయండి.',
        },
        {
          step: '03',
          badge: 'ఒక్కసారి',
          title: 'డ్రైవర్ రూట్‌లో స్టాప్ ఎంచుకోండి',
          body: 'డ్రైవర్ రూట్ నుండి మీ పిల్లవాడి పికప్ & డ్రాప్ స్టాప్‌లను ఎంచుకోండి.',
        },
        {
          step: '04',
          badge: 'ఆటోమేటిక్',
          title: 'లైవ్ కౌంట్‌డౌన్, ID స్కాన్ & స్పీడ్',
          body: '2 నిమిషాల కౌంట్‌డౌన్, ID స్కాన్ సమయం/లొకేషన్ మరియు లైవ్ స్పీడ్ పొందండి.',
        },
      ],
      driverSteps: [
        {
          step: '01',
          badge: '₹11/పిల్లవాడు',
          title: 'ఉచితంగా రిజిస్టర్ అవ్వండి',
          body: 'మొబైల్ నంబర్‌తో ఉచితంగా చేరి, ప్రతి యాక్టివ్ పిల్లవాడికి నెలకు ₹11/- సంపాదించండి.',
        },
        {
          step: '02',
          badge: 'ఒక్కసారి యాక్సెప్ట్',
          title: 'రెగ్యులర్ పిల్లలను అంగీకరించండి',
          body: 'మీ రెగ్యులర్ కుటుంబాల పిల్లలను ఒక్కసారి మీ జాబితాలో అంగీకరించండి.',
        },
        {
          step: '03',
          badge: 'రోజువారీ రూట్',
          title: 'ఉదయం & మధ్యాహ్నం స్టాప్‌లు',
          body: 'మీ రోజువారీ రూట్ స్టాప్‌లను ఒక్కసారి సెటప్ చేయండి.',
        },
        {
          step: '04',
          badge: '1-ట్యాప్ స్టార్ట్',
          title: 'రైడ్ స్టార్ట్ & స్టూడెంట్ ID స్కాన్',
          body: 'రైడ్ స్టార్ట్ చేసి స్టూడెంట్ ID స్కాన్ చేస్తే తల్లిదండ్రులకు వెంటనే అలర్ట్ వెళ్తుంది.',
        },
      ],
      bannerBadge: 'ఒక్కసారి సెటప్ తర్వాత · ప్రతిరోజూ 100% ఆటోమేటిక్',
      bannerTitle: 'ఉదయం పికప్ & మధ్యాహ్నం రిటర్న్ — పూర్తిగా సులభం',
      bannerBody:
        'డ్రైవర్ రైడ్ స్టార్ట్ చేస్తారు → పేరెంట్‌కు అలర్ట్ → 2 నిమిషాల కౌంట్‌డౌన్ → స్టూడెంట్ ID స్కాన్ → లైవ్ GPS & స్పీడ్ → సురక్షిత డ్రాప్.',
      openParent: 'పేరెంట్ యాప్ →',
      openDriver: 'డ్రైవర్ యాప్',
    },
    safety: {
      heading: 'తల్లిదండ్రుల మనశ్శాంతి కోసం రూపొందించబడింది',
      subtext:
        'ప్రతి ఆటో ప్రయాణంలో వెరిఫైడ్ స్టూడెంట్ ID స్కాన్, డ్రైవింగ్ స్పీడ్ మరియు సురక్షిత GPS ట్రాకింగ్.',
      cards: [
        {
          title: 'స్టూడెంట్ ID కార్డ్ స్కాన్',
          body: 'పికప్ & డ్రాప్ సమయంలో ID స్కాన్ చేసి ఖచ్చితమైన సమయం & లొకేషన్ పంపుతుంది.',
        },
        {
          title: '2 నిమిషాల స్టాప్ కౌంట్‌డౌన్',
          body: 'ఆటో రావడానికి 2 నిమిషాల ముందు లైవ్ కౌంట్‌డౌన్ అలర్ట్ వస్తుంది.',
        },
        {
          title: 'లైవ్ GPS & డ్రైవింగ్ స్పీడ్',
          body: 'రైడ్ సమయంలో ఆటో లొకేషన్ మరియు వేగాన్ని (km/h) లైవ్‌లో చూడండి.',
        },
        {
          title: 'నమ్మకమైన ఆటో డ్రైవర్లు',
          body: 'తల్లిదండ్రులు & రెగ్యులర్ ఆటో డ్రైవర్ల కోసం ప్రత్యేకంగా సురక్షితంగా నిర్మించబడింది.',
        },
      ],
    },
    pricing: {
      badge: 'పారదర్శక ధర & డ్రైవర్ రివార్డులు',
      heading: 'తల్లిదండ్రులకు నెలకు ₹29/పిల్లవాడు. ఆటో డ్రైవర్‌కు ₹11/పిల్లవాడు.',
      subtext:
        'రోజుకు ₹1 కంటే తక్కువ ఖర్చుతో పూర్తి భద్రత. ఆటో డ్రైవర్లకు యాప్ ఉచితం మరియు ప్రతి పిల్లవాడికి నెలకు ₹11/- ఆదాయం.',
      parentPlanBadge: 'పేరెంట్ సేఫ్టీ ప్లాన్',
      lessThanRupee: 'రోజుకు ₹1 కంటే తక్కువ',
      perMonth: '/ నెల',
      perChildNote: 'పిల్లవాడికి ₹29/-',
      parentFeatures: [
        'ఉదయం & మధ్యాహ్నం ట్రిప్ అలర్ట్‌లు',
        '2 నిమిషాల లైవ్ స్టాప్ కౌంట్‌డౌన్',
        'స్టూడెంట్ ID స్కాన్ సమయం & GPS',
        'లైవ్ GPS మ్యాప్ & వేగం (km/h)',
        'గరిష్టంగా 6 రిఫరల్స్ = 6 నెలలు ఉచితం!',
        'ఎప్పుడైనా క్యాన్సిల్ చేయవచ్చు',
      ],
      subscribeCta: 'పేరెంట్ యాప్‌లో సబ్‌స్క్రైబ్ చేయండి',
      fareNote:
        'గమనిక: ₹29/నెల Kid T ట్రాకింగ్ & భద్రతా సేవకు మాత్రమే. రెగ్యులర్ ఆటో చార్జీ డ్రైవర్‌కు నేరుగా చెల్లించాలి.',
      driverBadge: 'ఆటో డ్రైవర్ ఆదాయం',
      driverFreeBadge: '₹0 ఫీజు + నెలవారీ ఆదాయం',
      driverEarnTitle: '₹11',
      driverEarnSub: '/ పిల్లవాడు / నెల డ్రైవర్‌కు',
      driverBody:
        'ఆటో డ్రైవర్లకు యాప్ పూర్తిగా ఉచితం; రెగ్యులర్ చార్జీతో పాటు ప్రతి సబ్‌స్క్రైబ్డ్ పిల్లవాడికి నెలకు ₹11/- అదనపు ఆదాయం!',
      driverCta: 'ఉచిత ఆటో డ్రైవర్ యాప్ →',
      paymentTitle: 'చెల్లింపు పద్ధతులు',
      billingCycle: 'పేరెంట్ సబ్‌స్క్రిప్షన్',
      billingValue: 'పిల్లవాడికి ₹29/- నెల',
      driverPayout: 'ఆటో డ్రైవర్ ఆదాయం',
      driverPayoutValue: 'పిల్లవాడికి ₹11/- నెల (UPI)',
      referralBenefit: 'రిఫరల్ రివార్డ్',
      referralBenefitValue: 'ప్రతి రిఫరల్‌కు 1 నెల ఉచితం (గరిష్టంగా 6)',
    },
    refer: {
      badge: 'రిఫర్ & ఫ్రీ · గరిష్టంగా 6 రిఫరల్స్',
      headingPrefix: 'స్నేహితులను ఆహ్వానించి ప్రతి రిఫరల్‌కు ',
      headingHighlight: '1 నెల ఉచితం',
      headingSuffix: ' పొందండి (గరిష్టంగా 6).',
      subtext:
        'గరిష్టంగా 6 మంది తల్లిదండ్రులకు మీ కోడ్ షేర్ చేయండి. వారు ₹29/నెల ప్లాన్ తీసుకున్నప్పుడు మీకు 1 నెల ఉచితంగా లభిస్తుంది.',
      steps: [
        { step: '1', title: 'కోడ్ షేర్ చేయండి', desc: 'గరిష్టంగా 6 మంది తల్లిదండ్రులను ఆహ్వానించండి.' },
        { step: '2', title: '₹29 సబ్‌స్క్రిప్షన్', desc: 'వారు నెలవారీ ప్లాన్ యాక్టివేట్ చేయాలి.' },
        { step: '3', title: '1 నెల ఉచితం', desc: 'ఆటోమేటిక్‌గా లభిస్తుంది · 6 నెలల వరకు ఉచితం!' },
      ],
      walletTitle: 'రిఫరల్ ట్రాకర్',
      maxPill: 'గరిష్టంగా 6 · ప్రతి దానికి 1 నెల ఫ్రీ',
      codeLabel: 'నమూనా రిఫరల్ కోడ్',
      copy: 'కాపీ',
      copied: 'కాపీ అయింది ✓',
      trackerLabel: '6 రిఫరల్ స్లాట్‌లు (ప్రతి దానికి 1 నెల ఉచితం)',
      cta: 'పేరెంట్ యాప్‌లో రిఫర్ చేయండి',
    },
    footer: {
      about:
        'తల్లిదండ్రులు & రెగ్యులర్ ఆటో డ్రైవర్ల కోసం రోజువారీ ట్రాకింగ్. పిల్లవాడికి ₹29/నెల; డ్రైవర్‌కు ₹11/పిల్లవాడు.',
      explore: 'విభాగాలు',
      apps: 'యాప్‌లు',
      policiesTitle: 'పాలసీలు & నిబంధనలు',
      copyrightRight:
        'తల్లిదండ్రులు ₹29/నెల · ఆటో డ్రైవర్లు ₹11/పిల్లవాడు · గరిష్టంగా 6 రిఫరల్స్ (ప్రతి దానికి 1 నెల ఫ్రీ)',
    },
  },

  kn: {
    tagline: 'ನಂಬಿಕೆ. ಟ್ರ್ಯಾಕಿಂಗ್. ಪಾರದರ್ಶಕತೆ.',
    nav: {
      rideStory: '3D ಪ್ರಯಾಣ ಕಥೆ',
      setup: 'ಸೆಟಪ್ ಮಾರ್ಗದರ್ಶಿ',
      pricing: 'ದರ (₹29/ತಿಂಗಳು)',
      refer: 'ರೆಫರ್ & ಉಚಿತ',
      policies: 'ನೀತಿಗಳು',
      parentApp: 'ಪೋಷಕರ ಆ್ಯಪ್',
      driverApp: 'ಚಾಲಕರ ಆ್ಯಪ್',
      opsPanel: 'ನಿರ್ವಹಣಾ ಪ್ಯಾನೆಲ್',
    },
    marquee: [
      'ಮಗುವಿಗೆ ತಿಂಗಳಿಗೆ ₹29 ಮಾತ್ರ',
      'ಆಟೋ ಚಾಲಕರಿಗೆ ಪ್ರತಿ ಮಗುವಿಗೆ ₹11 ಆದಾಯ',
      'ಗರಿಷ್ಠ 6 ರೆಫರಲ್ · ಪ್ರತಿ ಬಾರಿ 1 ತಿಂಗಳು ಉಚಿತ',
      'ದೈನಂದಿನ ಬುಕಿಂಗ್ ಇಲ್ಲ',
      '2 ನಿಮಿಷಗಳ ಲೈವ್ ಕೌಂಟ್‌ಡೌನ್',
      'ವಿದ್ಯಾರ್ಥಿ ID ಕಾರ್ಡ್ ಸ್ಕ್ಯಾನ್',
      'ಲೈವ್ GPS & ವೇಗ (km/h)',
      'ಬಹು ಭಾಷಾ ಬೆಂಬಲ',
    ],
    setup: {
      badge: 'ಒಮ್ಮೆ ಸೆಟಪ್ · ದೈನಂದಿನ ಬುಕಿಂಗ್ ಇಲ್ಲ',
      headingPrefix: 'ಮೊಬೈಲ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ಸೆಟಪ್ ಪ್ರಕ್ರಿಯೆ ನೋಡಿ — ',
      headingParent: 'ಪೋಷಕರು',
      headingAnd: ' & ',
      headingDriver: 'ಆಟೋ ಚಾಲಕರು',
      subtext:
        'ಯಾವುದೇ ಹಂತವನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ ಮೊಬೈಲ್ ಸ್ಕ್ರೀನ್ ನೋಡಿ. ಪೋಷಕರು ದಿನವೂ ಬುಕ್ ಮಾಡಬೇಕಾಗಿಲ್ಲ; ಚಾಲಕರು ದಿನವೂ ಸ್ವೀಕರಿಸಬೇಕಾಗಿಲ್ಲ.',
      tabParent: 'ಪೋಷಕರಿಗೆ',
      tabDriver: 'ಆಟೋ ಚಾಲಕರಿಗೆ',
      parentSteps: [
        {
          step: '01',
          badge: '1 ನಿಮಿಷ',
          title: 'ಮಗು & ವಿದ್ಯಾರ್ಥಿ ID ಸೇರಿಸಿ',
          body: 'ಪೋಷಕರ ಆ್ಯಪ್‌ನಲ್ಲಿ ಮಗುವಿನ ಪ್ರೊಫೈಲ್ ಮತ್ತು ವಿದ್ಯಾರ್ಥಿ ID ಕಾರ್ಡ್ ಸೇರಿಸಿ.',
        },
        {
          step: '02',
          badge: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
          title: 'ನಿಯಮಿತ ಆಟೋ ಚಾಲಕರನ್ನು ಲಿಂಕ್ ಮಾಡಿ',
          body: 'ನಿಮ್ಮ ನಿಯಮಿತ ಆಟೋ ಚಾಲಕರ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯೊಂದಿಗೆ ಒಮ್ಮೆ ಲಿಂಕ್ ಮಾಡಿ.',
        },
        {
          step: '03',
          badge: 'ಒಮ್ಮೆ',
          title: 'ಚಾಲಕರ ರೂಟ್‌ನಲ್ಲಿ ಸ್ಟಾಪ್ ಆಯ್ಕೆ ಮಾಡಿ',
          body: 'ಚಾಲಕರ ರೂಟ್‌ನಿಂದ ಬೆಳಗಿನ ಪಿಕಪ್ & ಮಧ್ಯಾಹ್ನದ ಡ್ರಾಪ್ ಸ್ಟಾಪ್ ಆಯ್ಕೆ ಮಾಡಿ.',
        },
        {
          step: '04',
          badge: 'ಸ್ವಯಂಚಾಲಿತ',
          title: 'ಲೈವ್ ಕೌಂಟ್‌ಡೌನ್, ID ಸ್ಕ್ಯಾನ್ & ವೇಗ',
          body: '2 ನಿಮಿಷಗಳ ಕೌಂಟ್‌ಡೌನ್, ID ಸ್ಕ್ಯಾನ್ ಸಮಯ/ಸ್ಥಳ ಮತ್ತು ಲೈವ್ ವೇಗ ಪಡೆಯಿರಿ.',
        },
      ],
      driverSteps: [
        {
          step: '01',
          badge: '₹11/ಮಗು',
          title: 'ಉಚಿತವಾಗಿ ನೋಂದಾಯಿಸಿ',
          body: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯೊಂದಿಗೆ ಉಚಿತವಾಗಿ ಸೇರಿ, ಪ್ರತಿ ಮಗುವಿಗೆ ತಿಂಗಳಿಗೆ ₹11/- ಗಳಿಸಿ.',
        },
        {
          step: '02',
          badge: 'ಒಮ್ಮೆ ಸ್ವೀಕರಿಸಿ',
          title: 'ನಿಯಮಿತ ಮಕ್ಕಳನ್ನು ಸ್ವೀಕರಿಸಿ',
          body: 'ನಿಮ್ಮ ನಿಯಮಿತ ಕುಟುಂಬಗಳ ಮಕ್ಕಳನ್ನು ಒಮ್ಮೆ ಪಟ್ಟಿಯಲ್ಲಿ ಸ್ವೀಕರಿಸಿ.',
        },
        {
          step: '03',
          badge: 'ದೈನಂದಿನ ರೂಟ್',
          title: 'ಬೆಳಗಿನ & ಮಧ್ಯಾಹ್ನದ ಸ್ಟಾಪ್ ರಚಿಸಿ',
          body: 'ನಿಮ್ಮ ದೈನಂದಿನ ಸ್ಟಾಪ್‌ಗಳನ್ನು ಒಮ್ಮೆ ಸೆಟಪ್ ಮಾಡಿ.',
        },
        {
          step: '04',
          badge: '1-ಟ್ಯಾಪ್ ಸ್ಟಾರ್ಟ್',
          title: 'ರೈಡ್ ಸ್ಟಾರ್ಟ್ & ID ಸ್ಕ್ಯಾನ್',
          body: 'ರೈಡ್ ಪ್ರಾರಂಭಿಸಿ ವಿದ್ಯಾರ್ಥಿ ID ಸ್ಕ್ಯಾನ್ ಮಾಡಿದರೆ ಪೋಷಕರಿಗೆ ತಕ್ಷಣ ಅಲರ್ಟ್ ಹೋಗುತ್ತದೆ.',
        },
      ],
      bannerBadge: 'ಒಮ್ಮೆ ಸೆಟಪ್ ನಂತರ · ಪ್ರತಿದಿನ 100% ಸ್ವಯಂಚಾಲಿತ',
      bannerTitle: 'ಬೆಳಗಿನ ಪಿಕಪ್ & ಮಧ್ಯಾಹ್ನದ ರಿಟರ್ನ್ — ಸಂಪೂರ್ಣ ಸುಲಭ',
      bannerBody:
        'ಚಾಲಕ ರೈಡ್ ಪ್ರಾರಂಭಿಸುತ್ತಾರೆ → ಪೋಷಕರಿಗೆ ಅಲರ್ಟ್ → 2 ನಿಮಿಷಗಳ ಕೌಂಟ್‌ಡೌನ್ → ವಿದ್ಯಾರ್ಥಿ ID ಸ್ಕ್ಯಾನ್ → ಲೈವ್ GPS & ವೇಗ → ಸುರಕ್ಷಿತ ಡ್ರಾಪ್.',
      openParent: 'ಪೋಷಕರ ಆ್ಯಪ್ →',
      openDriver: 'ಚಾಲಕರ ಆ್ಯಪ್',
    },
    safety: {
      heading: 'ಪೋಷಕರ ನೆಮ್ಮದಿಗಾಗಿ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ',
      subtext:
        'ಪ್ರತಿ ಆಟೋ ಪ್ರಯಾಣದಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿ ID ಸ್ಕ್ಯಾನ್, ವೇಗದ ವಿವರ ಮತ್ತು ಸುರಕ್ಷಿತ GPS ಟ್ರ್ಯಾಕಿಂಗ್.',
      cards: [
        {
          title: 'ವಿದ್ಯಾರ್ಥಿ ID ಕಾರ್ಡ್ ಸ್ಕ್ಯಾನ್',
          body: 'ಪಿಕಪ್ & ಡ್ರಾಪ್ ಸಮಯದಲ್ಲಿ ID ಸ್ಕ್ಯಾನ್ ಮಾಡಿ ನಿಖರ ಸಮಯ & ಸ್ಥಳ ಕಳುಹಿಸುತ್ತದೆ.',
        },
        {
          title: '2 ನಿಮಿಷಗಳ ಸ್ಟಾಪ್ ಕೌಂಟ್‌ಡೌನ್',
          body: 'ಆಟೋ ಬರುವ 2 ನಿಮಿಷ ಮೊದಲು ಲೈವ್ ಕೌಂಟ್‌ಡೌನ್ ಅಲರ್ಟ್ ಬರುತ್ತದೆ.',
        },
        {
          title: 'ಲೈವ್ GPS & ಚಾಲನಾ ವೇಗ',
          body: 'ಪ್ರಯಾಣದ ಸಮಯದಲ್ಲಿ ಆಟೋ ಸ್ಥಳ ಮತ್ತು ವೇಗವನ್ನು (km/h) ಲೈವ್ ಆಗಿ ನೋಡಿ.',
        },
        {
          title: 'ನಂಬಿಕಸ್ಥ ಆಟೋ ಚಾಲಕರು',
          body: 'ಪೋಷಕರು & ನಿಯಮಿತ ಆಟೋ ಚಾಲಕರಿಗಾಗಿ ವಿಶೇಷವಾಗಿ ಸುರಕ್ಷಿತವಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ.',
        },
      ],
    },
    pricing: {
      badge: 'ಸರಳ ದರ & ಚಾಲಕರ ಬಹುಮಾನ',
      heading: 'ಪೋಷಕರಿಗೆ ತಿಂಗಳಿಗೆ ₹29/ಮಗು. ಆಟೋ ಚಾಲಕರಿಗೆ ₹11/ಮಗು.',
      subtext:
        'ದಿನಕ್ಕೆ ₹1 ಕ್ಕಿಂತ ಕಡಿಮೆ ವೆಚ್ಚದಲ್ಲಿ ಸಂಪೂರ್ಣ ಸುರಕ್ಷತೆ. ಆಟೋ ಚಾಲಕರಿಗೆ ಆ್ಯಪ್ ಉಚಿತ ಮತ್ತು ಪ್ರತಿ ಮಗುವಿಗೆ ತಿಂಗಳಿಗೆ ₹11/- ಆದಾಯ.',
      parentPlanBadge: 'ಪೋಷಕರ ಸುರಕ್ಷತಾ ಯೋಜನೆ',
      lessThanRupee: 'ದಿನಕ್ಕೆ ₹1 ಕ್ಕಿಂತ ಕಡಿಮೆ',
      perMonth: '/ ತಿಂಗಳು',
      perChildNote: 'ಪ್ರತಿ ಮಗುವಿಗೆ ₹29/-',
      parentFeatures: [
        'ಬೆಳಗಿನ & ಮಧ್ಯಾಹ್ನದ ಟ್ರಿಪ್ ಅಲರ್ಟ್‌ಗಳು',
        '2 ನಿಮಿಷಗಳ ಲೈವ್ ಸ್ಟಾಪ್ ಕೌಂಟ್‌ಡೌನ್',
        'ವಿದ್ಯಾರ್ಥಿ ID ಸ್ಕ್ಯಾನ್ ಸಮಯ & GPS',
        'ಲೈವ್ GPS ಮ್ಯಾಪ್ & ವೇಗ (km/h)',
        'ಗರಿಷ್ಠ 6 ರೆಫರಲ್ = 6 ತಿಂಗಳು ಉಚಿತ!',
        'ಯಾವಾಗ ಬೇಕಾದರೂ ರದ್ದುಗೊಳಿಸಿ',
      ],
      subscribeCta: 'ಪೋಷಕರ ಆ್ಯಪ್‌ನಲ್ಲಿ ಸಬ್‌ಸ್ಕ್ರೈಬ್ ಮಾಡಿ',
      fareNote:
        'ಸೂಚನೆ: ₹29/ತಿಂಗಳು Kid T ಟ್ರ್ಯಾಕಿಂಗ್ ಸೇವೆಗೆ ಮಾತ್ರ. ನಿಯಮಿತ ಆಟೋ ಬಾಡಿಗೆ ಚಾಲಕರಿಗೆ ನೇರವಾಗಿ ಪಾವತಿಸಬೇಕು.',
      driverBadge: 'ಆಟೋ ಚಾಲಕರ ಆದಾಯ',
      driverFreeBadge: '₹0 ಶುಲ್ಕ + ಮಾಸಿಕ ಆದಾಯ',
      driverEarnTitle: '₹11',
      driverEarnSub: '/ ಮಗು / ತಿಂಗಳು ಚಾಲಕರಿಗೆ',
      driverBody:
        'ಆಟೋ ಚಾಲಕರಿಗೆ ಆ್ಯಪ್ ಸಂಪೂರ್ಣ ಉಚಿತ; ನಿಯಮಿತ ಬಾಡಿಗೆ ಜೊತೆಗೆ ಪ್ರತಿ ಚಂದಾದಾರ ಮಗುವಿಗೆ ತಿಂಗಳಿಗೆ ₹11/- ಹೆಚ್ಚುವರಿ ಆದಾಯ!',
      driverCta: 'ಉಚಿತ ಆಟೋ ಚಾಲಕರ ಆ್ಯಪ್ →',
      paymentTitle: 'ಪಾವತಿ ವಿಧಾನಗಳು',
      billingCycle: 'ಪೋಷಕರ ಚಂದಾ',
      billingValue: 'ಮಗುವಿಗೆ ₹29/- ತಿಂಗಳು',
      driverPayout: 'ಆಟೋ ಚಾಲಕರ ಆದಾಯ',
      driverPayoutValue: 'ಮಗುವಿಗೆ ₹11/- ತಿಂಗಳು (UPI)',
      referralBenefit: 'ರೆಫರಲ್ ಬಹುಮಾನ',
      referralBenefitValue: 'ಪ್ರತಿ ರೆಫರಲ್‌ಗೆ 1 ತಿಂಗಳು ಉಚಿತ (ಗರಿಷ್ಠ 6)',
    },
    refer: {
      badge: 'ರೆಫರ್ & ಉಚಿತ · ಗರಿಷ್ಠ 6 ರೆಫರಲ್',
      headingPrefix: 'ಸ್ನೇಹಿತರನ್ನು ಆಹ್ವಾನಿಸಿ ಪ್ರತಿ ರೆಫರಲ್‌ಗೆ ',
      headingHighlight: '1 ತಿಂಗಳು ಉಚಿತ',
      headingSuffix: ' ಪಡೆಯಿರಿ (ಗರಿಷ್ಠ 6).',
      subtext:
        'ಗರಿಷ್ಠ 6 ಪೋಷಕರಿಗೆ ನಿಮ್ಮ ಕೋಡ್ ಹಂಚಿಕೊಳ್ಳಿ. ಅವರು ₹29/ತಿಂಗಳು ಯೋಜನೆ ಸಕ್ರಿಯಗೊಳಿಸಿದಾಗ ನಿಮಗೆ 1 ತಿಂಗಳು ಉಚಿತ ಸಿಗುತ್ತದೆ.',
      steps: [
        { step: '1', title: 'ಕೋಡ್ ಹಂಚಿಕೊಳ್ಳಿ', desc: 'ಗರಿಷ್ಠ 6 ಪೋಷಕರನ್ನು ಆಹ್ವಾನಿಸಿ.' },
        { step: '2', title: '₹29 ಚಂದಾ ಸಕ್ರಿಯ', desc: 'ಅವರು ಮಾಸಿಕ ಯೋಜನೆ ಆರಂಭಿಸಬೇಕು.' },
        { step: '3', title: '1 ತಿಂಗಳು ಉಚಿತ', desc: 'ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಲಭ್ಯ · 6 ತಿಂಗಳವರೆಗೆ ಉಚಿತ!' },
      ],
      walletTitle: 'ರೆಫರಲ್ ಟ್ರ್ಯಾಕರ್',
      maxPill: 'ಗರಿಷ್ಠ 6 · ಪ್ರತಿ ಬಾರಿ 1 ತಿಂಗಳು ಉಚಿತ',
      codeLabel: 'ಮಾದರಿ ರೆಫರಲ್ ಕೋಡ್',
      copy: 'ಕಾಪಿ',
      copied: 'ಕಾಪಿ ಆಯಿತು ✓',
      trackerLabel: '6 ರೆಫರಲ್ ಸ್ಲಾಟ್‌ಗಳು (ಪ್ರತಿ ಬಾರಿ 1 ತಿಂಗಳು ಉಚಿತ)',
      cta: 'ಪೋಷಕರ ಆ್ಯಪ್‌ನಲ್ಲಿ ರೆಫರ್ ಮಾಡಿ',
    },
    footer: {
      about:
        'ಪೋಷಕರು & ನಿಯಮಿತ ಆಟೋ ಚಾಲಕರಿಗಾಗಿ ದೈನಂದಿನ ಟ್ರ್ಯಾಕಿಂಗ್. ಮಗುವಿಗೆ ₹29/ತಿಂಗಳು; ಚಾಲಕರಿಗೆ ₹11/ಮಗು.',
      explore: 'ವಿಭಾಗಗಳು',
      apps: 'ಆ್ಯಪ್‌ಗಳು',
      policiesTitle: 'ನೀತಿಗಳು & ನಿಯಮಗಳು',
      copyrightRight:
        'ಪೋಷಕರು ₹29/ತಿಂಗಳು · ಆಟೋ ಚಾಲಕರು ₹11/ಮಗು · ಗರಿಷ್ಠ 6 ರೆಫರಲ್ (ಪ್ರತಿ ಬಾರಿ 1 ತಿಂಗಳು ಉಚಿತ)',
    },
  },

  hi: {
    tagline: 'विश्वास. ट्रैकिंग. पारदर्शिता.',
    nav: {
      rideStory: '3D राइड स्टोरी',
      setup: 'सेटअप गाइड',
      pricing: 'कीमत (₹29/माह)',
      refer: 'रेफर और फ्री',
      policies: 'नीतियाँ',
      parentApp: 'पैरेंट ऐप',
      driverApp: 'ड्राइवर ऐप',
      opsPanel: 'ऑपरेशंस पैनल',
    },
    marquee: [
      'प्रति बच्चा केवल ₹29 / माह',
      'ऑटो ड्राइवर को प्रति बच्चा ₹11 कमाई',
      'अधिकतम 6 रेफरल · हर बार 1 महीना फ्री',
      'रोज़ाना बुकिंग की ज़रूरत नहीं',
      '2-मिनट लाइव स्टॉप काउंटडाउन',
      'स्टूडेंट ID कार्ड पिकअप और ड्रॉप स्कैन',
      'लाइव GPS + ड्राइविंग स्पीड (km/h)',
      'मल्टी-लैंग्वेज सपोर्ट',
    ],
    setup: {
      badge: 'एक बार सेटअप · रोज़ाना बुकिंग नहीं',
      headingPrefix: 'मोबाइल ऐप में सेटअप प्रक्रिया देखें — ',
      headingParent: 'माता-पिता',
      headingAnd: ' और ',
      headingDriver: 'ऑटो ड्राइवर',
      subtext:
        'किसी भी चरण पर टैप करें और मोबाइल स्क्रीन देखें। माता-पिता को रोज़ाना राइड बुक नहीं करनी और ड्राइवर को रोज़ाना रिक्वेस्ट एक्सेप्ट नहीं करनी।',
      tabParent: 'माता-पिता के लिए',
      tabDriver: 'ऑटो ड्राइवरों के लिए',
      parentSteps: [
        {
          step: '01',
          badge: '1 मिनट',
          title: 'बच्चा और स्टूडेंट ID जोड़ें',
          body: 'पैरेंट ऐप में बच्चे की प्रोफ़ाइल और स्टूडेंट ID कार्ड जोड़ें।',
        },
        {
          step: '02',
          badge: 'मोबाइल नंबर',
          title: 'रेगुलर ऑटो ड्राइवर लिंक करें',
          body: 'अपने भरोसेमंद ऑटो ड्राइवर के मोबाइल नंबर से एक बार लिंक करें।',
        },
        {
          step: '03',
          badge: 'एक बार',
          title: 'ड्राइवर रूट से स्टॉप चुनें',
          body: 'ड्राइवर के रूट से सुबह के पिकअप और दोपहर के ड्रॉप स्टॉप चुनें।',
        },
        {
          step: '04',
          badge: 'ऑटोमैटिक',
          title: 'लाइव काउंटडाउन, ID स्कैन और स्पीड',
          body: '2-मिनट काउंटडाउन, ID स्कैन समय/लोकेशन और लाइव ड्राइविंग स्पीड पाएं।',
        },
      ],
      driverSteps: [
        {
          step: '01',
          badge: '₹11/बच्चा कमाएं',
          title: 'मोबाइल से फ्री रजिस्टर करें',
          body: 'फ्री रजिस्टर करें और हर एक्टिव बच्चे पर ₹11/- प्रति माह कमाएं।',
        },
        {
          step: '02',
          badge: 'एक बार एक्सेप्ट',
          title: 'रेगुलर बच्चों को जोड़ें',
          body: 'अपने रेगुलर परिवारों के बच्चों को एक बार अपनी सूची में स्वीकार करें।',
        },
        {
          step: '03',
          badge: 'डेली रूट',
          title: 'सुबह और दोपहर के स्टॉप बनाएं',
          body: 'अपने रोज़ाना के रूट स्टॉप एक बार सेटअप करें।',
        },
        {
          step: '04',
          badge: '1-टैप स्टार्ट',
          title: 'राइड शुरू करें और ID स्कैन करें',
          body: 'राइड शुरू करें और पिकअप/ड्रॉप पर स्टूडेंट ID स्कैन करें—माता-पिता को तुरंत अलर्ट मिलेगा।',
        },
      ],
      bannerBadge: 'एक बार सेटअप के बाद · रोज़ाना 100% ऑटोमैटिक',
      bannerTitle: 'सुबह पिकअप और दोपहर वापसी — बिल्कुल आसान',
      bannerBody:
        'ड्राइवर राइड शुरू करेंगे → माता-पिता को अलर्ट → 2-मिनट काउंटडाउन → स्टूडेंट ID स्कैन → लाइव GPS और स्पीड → सुरक्षित ड्रॉप।',
      openParent: 'पैरेंट ऐप खोलें →',
      openDriver: 'ड्राइवर ऐप खोलें',
    },
    safety: {
      heading: 'माता-पिता की पूरी शांति के लिए बनाया गया',
      subtext:
        'हर रोज़ की ऑटो यात्रा में स्टूडेंट ID स्कैन, लाइव स्पीड और सुरक्षित GPS ट्रैकिंग।',
      cards: [
        {
          title: 'स्टूडेंट ID कार्ड स्कैन',
          body: 'पिकअप और ड्रॉप पर ID स्कैन से सही समय और GPS लोकेशन तुरंत मिलती है।',
        },
        {
          title: '2-मिनट स्टॉप काउंटडाउन',
          body: 'ऑटो आने से 2 मिनट पहले लाइव काउंटडाउन अलर्ट मिलता है।',
        },
        {
          title: 'लाइव GPS और ड्राइविंग स्पीड',
          body: 'राइड के दौरान ऑटो की लाइव लोकेशन और स्पीड (km/h) देखें।',
        },
        {
          title: 'भरोसेमंद ऑटो ड्राइवर',
          body: 'केवल माता-पिता और उनके रेगुलर ऑटो ड्राइवरों के लिए सुरक्षित रूप से बनाया गया।',
        },
      ],
    },
    pricing: {
      badge: 'आसान कीमत और ड्राइवर इनाम',
      heading: 'माता-पिता के लिए ₹29/माह प्रति बच्चा। ऑटो ड्राइवर कमाएं ₹11/बच्चा।',
      subtext:
        '₹1 प्रतिदिन से भी कम में पूरी सुरक्षा। ऑटो ड्राइवरों के लिए ऐप फ्री है और हर सब्सक्राइब्ड बच्चे पर ₹11/- प्रति माह मिलते हैं।',
      parentPlanBadge: 'पैरेंट सेफ्टी प्लान',
      lessThanRupee: '₹1 / दिन से भी कम',
      perMonth: '/ माह',
      perChildNote: '₹29/- प्रति बच्चा',
      parentFeatures: [
        'सुबह और दोपहर की राइड अलर्ट',
        '2-मिनट लाइव स्टॉप काउंटडाउन',
        'स्टूडेंट ID स्कैन समय और GPS',
        'लाइव GPS मैप और स्पीड (km/h)',
        'अधिकतम 6 रेफरल = 6 महीने फ्री!',
        'कभी भी कैंसिल करें · कोई लॉक-इन नहीं',
      ],
      subscribeCta: 'पैरेंट ऐप में सब्सक्राइब करें',
      fareNote:
        'नोट: ₹29/माह केवल Kid T लाइव ट्रैकिंग सेवा के लिए है। सामान्य ऑटो किराया सीधे ड्राइवर को दें।',
      driverBadge: 'ऑटो ड्राइवर कमाई',
      driverFreeBadge: '₹0 ऐप शुल्क + मासिक कमाई',
      driverEarnTitle: '₹11',
      driverEarnSub: '/ बच्चा / माह ड्राइवर को',
      driverBody:
        'ऑटो ड्राइवरों के लिए ऐप बिल्कुल फ्री है; अपने ऑटो किराए के साथ हर सब्सक्राइब्ड बच्चे पर ₹11/- प्रति माह अतिरिक्त पाएं!',
      driverCta: 'फ्री ऑटो ड्राइवर ऐप खोलें →',
      paymentTitle: 'भुगतान के तरीके',
      billingCycle: 'पैरेंट सब्सक्रिप्शन',
      billingValue: '₹29/- प्रति बच्चा / माह',
      driverPayout: 'ऑटो ड्राइवर कमाई',
      driverPayoutValue: '₹11/- प्रति बच्चा / माह (UPI)',
      referralBenefit: 'रेफरल लाभ',
      referralBenefitValue: 'हर रेफरल पर 1 महीना फ्री (अधिकतम 6)',
    },
    refer: {
      badge: 'रेफर और फ्री · अधिकतम 6 रेफरल',
      headingPrefix: 'अन्य माता-पिता को रेफर करें और हर बार ',
      headingHighlight: '1 महीना फ्री',
      headingSuffix: ' पाएं (अधिकतम 6)।',
      subtext:
        'अधिकतम 6 माता-पिता के साथ अपना कोड शेयर करें। जब वे ₹29/माह प्लान लेते हैं, तो आपको 1 पूरा महीना फ्री मिलता है—कुल 6 महीने तक फ्री!',
      steps: [
        { step: '1', title: 'कोड शेयर करें', desc: 'अधिकतम 6 माता-पिता को आमंत्रित करें।' },
        { step: '2', title: '₹29 प्लान शुरू करें', desc: 'वे अपना मासिक चाइल्ड प्लान एक्टिवेट करें।' },
        { step: '3', title: '1 महीना फ्री पाएं', desc: 'ऑटो-क्रेडिट · 6 महीने तक फ्री!' },
      ],
      walletTitle: 'रेफरल ट्रैकर',
      maxPill: 'अधिकतम 6 · हर बार 1 माह फ्री',
      codeLabel: 'सैंपल रेफरल कोड',
      copy: 'कॉपी',
      copied: 'कॉपी हो गया ✓',
      trackerLabel: '6 रेफरल स्लॉट (हर एक = 1 महीना फ्री)',
      cta: 'पैरेंट ऐप में रेफर करें',
    },
    footer: {
      about:
        'माता-पिता और उनके भरोसेमंद ऑटो ड्राइवरों के लिए दैनिक ट्रैकिंग। ₹29/माह प्रति बच्चा; ड्राइवर को ₹11/बच्चा।',
      explore: 'विभाग',
      apps: 'ऐप्स',
      policiesTitle: 'नीतियाँ और नियम',
      copyrightRight:
        'माता-पिता ₹29/माह · ऑटो ड्राइवर ₹11/बच्चा · अधिकतम 6 रेफरल (हर बार 1 माह फ्री)',
    },
  },
  ml: {
    tagline: 'Trust · Track · Transparency',
    nav: {
      rideStory: 'യാത്രാ കഥ',
      setup: 'സജ്ജീകരണം',
      pricing: 'നിരക്കുകൾ',
      refer: 'റഫർ & സൗജന്യം',
      policies: 'നയങ്ങൾ',
      parentApp: 'പേരന്റ് ആപ്പ്',
      driverApp: 'ഡ്രൈവർ ആപ്പ്',
      opsPanel: 'ഓപ്സ് പാനൽ',
    },
    marquee: [
      'പ്രതിമാസ ബുക്കിംഗില്ല',
      '₹29/മാസം ഒരു കുട്ടിക്ക്',
      'ഓട്ടോ ഡ്രൈവർക്ക് ₹11/കുട്ടി',
      'പരമാവധി 6 റഫറലുകൾ',
      'തത്സമയ ലൊക്കേഷനും വേഗതയും',
      'സ്റ്റുഡന്റ് ഐഡി സ്കാൻ',
    ],
    setup: {
      badge: 'ലളിതമായ സജ്ജീകരണം',
      headingPrefix: 'എങ്ങനെ പ്രവർത്തിക്കുന്നു — ',
      headingParent: 'മാതാപിതാക്കൾക്കും',
      headingAnd: ' ',
      headingDriver: 'ഓട്ടോ ഡ്രൈവർക്കും',
      subtext: 'ഒരു തവണ സജ്ജമാക്കുക. എല്ലാ ദിവസവും തടസ്സമില്ലാതെ ട്രാക്ക് ചെയ്യുക.',
      tabParent: 'പേരന്റ് ആപ്പ്',
      tabDriver: 'ഡ്രൈവർ ആപ്പ്',
      parentSteps: [
        { step: '1', badge: 'കുട്ടി', title: 'കുട്ടിയെ ചേർക്കുക', body: 'കുട്ടിയുടെ പ്രൊഫൈലും ഐഡി കാർഡും ചേർക്കുക.' },
        { step: '2', badge: 'ബന്ധിപ്പിക്കുക', title: 'ഡ്രൈവറെ ബന്ധിപ്പിക്കുക', body: 'ഡ്രൈവറുടെ മൊബൈൽ നമ്പർ നൽകി ബന്ധിപ്പിക്കുക.' },
        { step: '3', badge: 'സ്റ്റോപ്പ്', title: 'സ്റ്റോപ്പുകൾ തിരഞ്ഞെടുക്കുക', body: 'ഡ്രൈവറുടെ റൂട്ടിൽ നിന്ന് സ്റ്റോപ്പ് തിരഞ്ഞെടുക്കുക.' },
        { step: '4', badge: 'ട്രാക്ക്', title: 'ലൈവ് ട്രാക്കിംഗ്', body: 'പിക്കപ്പ്/ഡ്രോപ്പ് അലർട്ടുകളും വേഗതയും കാണുക.' },
      ],
      driverSteps: [
        { step: '1', badge: 'രജിസ്റ്റർ', title: 'ഡ്രൈവർ ലോഗിൻ', body: 'മൊബൈൽ OTP അല്ലെങ്കിൽ Google വഴി ലോഗിൻ ചെയ്യുക.' },
        { step: '2', badge: 'അംഗീകരിക്കുക', title: 'കുട്ടിയെ അംഗീകരിക്കുക', body: 'ഒരു തവണ കുട്ടിയെ റോസ്റ്ററിൽ ചേർക്കുക.' },
        { step: '3', badge: 'റൂട്ട്', title: 'സ്റ്റോപ്പുകൾ പിൻ ചെയ്യുക', body: 'Google Maps-ൽ നിങ്ങളുടെ സ്റ്റോപ്പുകൾ ചേർക്കുക.' },
        { step: '4', badge: 'വരുമാനം', title: '₹11/കുട്ടി നേടുക', body: 'ഐഡി സ്കാൻ ചെയ്ത് പ്രതിമാസം UPI വഴി നേടുക.' },
      ],
      bannerBadge: 'ദിവസേനയുള്ള എളുപ്പം',
      bannerTitle: 'ഒരിക്കൽ സെറ്റ് ചെയ്താൽ മതി',
      bannerBody: 'ഓരോ ദിവസവും ബുക്ക് ചെയ്യേണ്ടതില്ല. ഡ്രൈവർ യാത്ര തുടങ്ങുമ്പോൾ തന്നെ മാതാപിതാക്കൾക്ക് വിവരം ലഭിക്കും.',
      openParent: 'പേരന്റ് ആപ്പ് തുറക്കുക',
      openDriver: 'ഡ്രൈവർ ആപ്പ് തുറക്കുക',
    },
    safety: {
      heading: 'കുട്ടികളുടെ സുരക്ഷയാണ് ഒന്നാമത്',
      subtext: 'പിക്കപ്പ്, ഡ്രോപ്പ് സമയങ്ങളിൽ എൻക്രിപ്റ്റ് ചെയ്ത സുരക്ഷിത വിവരങ്ങൾ മാത്രം.',
      cards: [
        { title: 'സ്റ്റുഡന്റ് ഐഡി സ്കാൻ', body: 'ഓരോ സ്റ്റോപ്പിലും ഐഡി കാർഡ് സ്കാൻ ഉറപ്പാക്കൽ.' },
        { title: 'യാത്രാ സമയത്ത് മാത്രം GPS', body: 'യാത്ര തുടങ്ങുമ്പോൾ മുതൽ അവസാനിക്കുമ്പോൾ വരെ മാത്രം ലൊക്കേഷൻ.' },
        { title: '2-മിനിറ്റ് കൗണ്ട്ഡൗൺ', body: 'സ്റ്റോപ്പിൽ എത്തുന്നതിന് 2 മിനിറ്റ് മുമ്പ് അലർട്ട്.' },
      ],
    },
    pricing: {
      badge: 'സുതാര്യമായ നിരക്കുകൾ',
      heading: 'വളരെ കുറഞ്ഞ നിരക്ക്, ഉയർന്ന സുരക്ഷ',
      subtext: 'മാതാപിതാക്കൾക്ക് പ്രതിമാസം ₹29/-, ഡ്രൈവർക്ക് ₹11/-.',
      parentPlanBadge: 'പേരന്റ് പ്ലാൻ',
      lessThanRupee: 'ദിവസം ₹1-ൽ താഴെ',
      perMonth: '/ മാസം',
      perChildNote: 'ഒരു കുട്ടിക്ക്',
      parentFeatures: ['തത്സമയ ലൊക്കേഷനും വേഗതയും', '2-മിനിറ്റ് കൗണ്ട്ഡൗൺ', 'സ്റ്റുഡന്റ് ഐഡി പിക്കപ്പ്/ഡ്രോപ്പ് അലർട്ടുകൾ'],
      subscribeCta: 'തുടങ്ങുക',
      fareNote: 'ഓട്ടോ കൂലി മാതാപിതാക്കളും ഡ്രൈവറും തമ്മിൽ നേരിട്ടാണ്.',
      driverBadge: 'ഡ്രൈവർ പ്ലാൻ',
      driverFreeBadge: 'ഡ്രൈവർക്ക് സൗജന്യം',
      driverEarnTitle: '₹11 / കുട്ടി / മാസം',
      driverEarnSub: 'നേരിട്ട് നിങ്ങളുടെ UPI-ലേക്ക്',
      driverBody: 'നിങ്ങളുടെ റൂട്ടിലുള്ള ഓരോ സജീവ കുട്ടിക്കും ₹11 പ്രതിമാസം നേടാം.',
      driverCta: 'ഡ്രൈവർ ആപ്പിൽ ചേരുക',
      paymentTitle: 'പേയ്മെന്റ് വിവരങ്ങൾ',
      billingCycle: 'പേരന്റ് സബ്സ്ക്രിപ്ഷൻ',
      billingValue: '₹29/- ഒരു കുട്ടിക്ക് / മാസം',
      driverPayout: 'ഓട്ടോ ഡ്രൈവർ വരുമാനം',
      driverPayoutValue: '₹11/- ഒരു കുട്ടിക്ക് / മാസം (UPI)',
      referralBenefit: 'റഫറൽ ആനുകൂല്യം',
      referralBenefitValue: 'ഓരോ റഫറലിനും 1 മാസം സൗജന്യം (പരമാവധി 6)',
    },
    refer: {
      badge: 'റഫർ & സൗജന്യം · പരമാവധി 6',
      headingPrefix: 'മറ്റ് മാതാപിതാക്കളെ ക്ഷണിച്ച് ഓരോ തവണയും ',
      headingHighlight: '1 മാസം സൗജന്യം',
      headingSuffix: ' നേടുക (പരമാവധി 6).',
      subtext: 'പരമാവധി 6 മാതാപിതാക്കൾക്ക് നിങ്ങളുടെ കോഡ് അയയ്ക്കുക.',
      steps: [
        { step: '1', title: 'കോഡ് പങ്കിടുക', desc: 'പരമാവധി 6 മാതാപിതാക്കളെ ക്ഷണിക്കുക.' },
        { step: '2', title: '₹29 പ്ലാൻ തുടങ്ങുക', desc: 'അവർ പ്രതിമാസ പ്ലാൻ സജീവമാക്കുമ്പോൾ.' },
        { step: '3', title: '1 മാസം സൗജന്യം', desc: '6 മാസം വരെ സൗജന്യമായി ഉപയോഗിക്കാം.' },
      ],
      walletTitle: 'റഫറൽ ട്രാക്കർ',
      maxPill: 'പരമാവധി 6 · 1 മാസം സൗജന്യം',
      codeLabel: 'റഫറൽ കോഡ്',
      copy: 'കോപ്പി',
      copied: 'കോപ്പി ചെയ്തു ✓',
      trackerLabel: '6 റഫറൽ സ്ലോട്ടുകൾ (ഓരോന്നും = 1 മാസം സൗജന്യം)',
      cta: 'പേരന്റ് ആപ്പിൽ റഫർ ചെയ്യുക',
    },
    footer: {
      about: 'മാതാപിതാക്കൾക്കും ഓട്ടോ ഡ്രൈവർമാർക്കും വിശ്വസ്തമായ ദൈനംദിന ട്രാക്കിംഗ്.',
      explore: 'വിഭാഗങ്ങൾ',
      apps: 'ആപ്പുകൾ',
      policiesTitle: 'നയങ്ങളും നിയമങ്ങളും',
      copyrightRight: 'മാതാപിതാക്കൾ ₹29/മാസം · ഓട്ടോ ഡ്രൈവർ ₹11/കുട്ടി · പരമാവധി 6 റഫറൽ',
    },
  },
};
