import type React from 'react';
import {
  hasPermission,
  Permission,
  type AuthenticatedPrincipal,
  type PanelKind,
} from '@kid-t/shared';
import {
  AlertTriangleIcon,
  AutoRickshawIcon,
  BellIcon,
  BotIcon,
  ChildrenIcon,
  CodeIcon,
  CreditCardIcon,
  DashboardIcon,
  DriversIcon,
  GiftIcon,
  ParentsIcon,
  ReportsIcon,
  RoutesIcon,
  SearchIcon,
  SettingsIcon,
  SupportIcon,
  TicketIcon,
  TrackingIcon,
  UserIcon,
  UsersIcon,
} from '@/components/Icons';

export type AdminNavKey =
  | 'dashboard'
  | 'parents'
  | 'drivers'
  | 'tracking'
  | 'payments'
  | 'campaigns'
  | 'referrals'
  | 'reports'
  | 'staff';

export type SupportNavKey =
  | 'support-overview'
  | 'support-tickets'
  | 'support-incidents'
  | 'support-lookup'
  | 'support-live-monitor'
  | 'support-trips';

export type PanelNavKey =
  | 'command-center'
  | AdminNavKey
  | SupportNavKey
  | 'developer'
  | 'profile'
  | 'settings';

export type NavGroupLabel =
  | 'Operations'
  | 'People & Fleet'
  | 'Billing & Growth'
  | 'Platform'
  | 'Queue & Triage'
  | 'Lookup & Trips'
  | 'Account';

export interface NavModuleItem {
  key: PanelNavKey;
  href: string;
  label: string;
  subtitle: string;
  group?: NavGroupLabel;
  Icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

const ADMIN_SLUG_TO_NAV: Record<string, PanelNavKey> = {
  'command-center': 'command-center',
  dashboard: 'dashboard',
  parents: 'parents',
  drivers: 'drivers',
  tracking: 'tracking',
  payments: 'payments',
  campaigns: 'campaigns',
  referrals: 'referrals',
  reports: 'reports',
  staff: 'staff',
  developer: 'developer',
  profile: 'profile',
  settings: 'settings',
};

const SUPPORT_SLUG_TO_NAV: Record<string, PanelNavKey> = {
  'command-center': 'command-center',
  overview: 'support-overview',
  tickets: 'support-tickets',
  incidents: 'support-incidents',
  lookup: 'support-lookup',
  'live-monitor': 'support-live-monitor',
  trips: 'support-trips',
  drivers: 'drivers',
  profile: 'profile',
  settings: 'settings',
};

const NAV_TO_SUPPORT_SLUG: Partial<Record<PanelNavKey, string>> = {
  'command-center': 'command-center',
  'support-overview': 'overview',
  'support-tickets': 'tickets',
  'support-incidents': 'incidents',
  'support-lookup': 'lookup',
  'support-live-monitor': 'live-monitor',
  'support-trips': 'trips',
  drivers: 'drivers',
  profile: 'profile',
  settings: 'settings',
};

export function parsePanelPathname(pathname: string | null): {
  panel?: PanelKind;
  nav?: PanelNavKey;
} {
  if (!pathname) return {};
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] !== 'panel') return {};
  const panelPart = parts[1];
  if (panelPart !== 'admin' && panelPart !== 'support') {
    return {};
  }
  const section = parts[2];
  if (!section) {
    return { panel: panelPart };
  }
  const nav =
    panelPart === 'admin'
      ? ADMIN_SLUG_TO_NAV[section]
      : SUPPORT_SLUG_TO_NAV[section];
  return { panel: panelPart, nav };
}

export function getPanelRoutePath(panel: PanelKind, nav: PanelNavKey): string {
  if (panel === 'support') {
    const slug = NAV_TO_SUPPORT_SLUG[nav] ?? 'command-center';
    return `/panel/support/${slug}`;
  }
  const slug = nav.startsWith('support-') ? 'command-center' : nav;
  return `/panel/admin/${slug}`;
}

export function getRoleModules(
  panel: PanelKind,
  principal: AuthenticatedPrincipal,
  counts: {
    openAlerts: number;
    openTickets: number;
    actionRequired: number;
  },
): NavModuleItem[] {
  const r = principal.role;
  const items: NavModuleItem[] = [];

  if (
    hasPermission(r, Permission.ORG_READ) ||
    hasPermission(r, Permission.SUPPORT_READ)
  ) {
    items.push({
      key: 'command-center',
      href: getPanelRoutePath(panel, 'command-center'),
      label: 'Action Center & Bot',
      subtitle: 'Flow diagnostics, pending admin actions, and ops assistant.',
      group: panel === 'support' ? 'Queue & Triage' : 'Operations',
      Icon: BotIcon,
      badge: counts.actionRequired,
    });
  }

  if (panel === 'support') {
    if (hasPermission(r, Permission.SUPPORT_READ)) {
      items.push(
        {
          key: 'support-overview',
          href: getPanelRoutePath('support', 'support-overview'),
          label: 'Support Overview',
          subtitle: 'Live ticket queue, safety escalations, and ride health.',
          group: 'Queue & Triage',
          Icon: SupportIcon,
        },
        {
          key: 'support-tickets',
          href: getPanelRoutePath('support', 'support-tickets'),
          label: 'Support Tickets',
          subtitle: 'Parent and driver helpdesk threads and triage.',
          group: 'Queue & Triage',
          Icon: TicketIcon,
          badge: counts.openTickets,
        },
      );
    }
    if (hasPermission(r, Permission.ORG_READ)) {
      items.push({
        key: 'support-incidents',
        href: getPanelRoutePath('support', 'support-incidents'),
        label: 'Incidents & SOS',
        subtitle: 'Breakdown, missed pickup, GPS gap, and SOS triage.',
        group: 'Queue & Triage',
        Icon: AlertTriangleIcon,
        badge: counts.openAlerts,
      });
    }
    if (hasPermission(r, Permission.SUPPORT_READ)) {
      items.push(
        {
          key: 'support-lookup',
          href: getPanelRoutePath('support', 'support-lookup'),
          label: 'Parent & Ride Lookup',
          subtitle: 'Audited lookup across parents, children, drivers, and rides.',
          group: 'Lookup & Trips',
          Icon: SearchIcon,
        },
        {
          key: 'support-live-monitor',
          href: getPanelRoutePath('support', 'support-live-monitor'),
          label: 'Live Ride Monitor',
          subtitle: 'Active auto rides and GPS telemetry freshness.',
          group: 'Lookup & Trips',
          Icon: TrackingIcon,
        },
        {
          key: 'support-trips',
          href: getPanelRoutePath('support', 'support-trips'),
          label: 'Driver Trip History',
          subtitle: 'Calendar trip history, pick-up/drop stamps, and GPS proof.',
          group: 'Lookup & Trips',
          Icon: AutoRickshawIcon,
        },
      );
    }
    if (hasPermission(r, Permission.DRIVER_VERIFY)) {
      items.push({
        key: 'drivers',
        href: getPanelRoutePath('support', 'drivers'),
        label: 'Driver Verification',
        subtitle: 'Pending driver license and safety compliance checks.',
        group: 'Lookup & Trips',
        Icon: DriversIcon,
      });
    }
    items.push({
      key: 'settings',
      href: getPanelRoutePath('support', 'settings'),
      label: 'Settings',
      subtitle: 'Organization config, role permissions, and connected apps.',
      group: 'Account',
      Icon: SettingsIcon,
    });
    return items;
  }

  if (hasPermission(r, Permission.ORG_READ)) {
    items.push({
      key: 'dashboard',
      href: getPanelRoutePath('admin', 'dashboard'),
      label: 'Dashboard',
      subtitle: 'Live fleet overview, rides, drivers, and safety status.',
      group: 'Operations',
      Icon: DashboardIcon,
    });
  }
  if (
    hasPermission(r, Permission.USER_READ) ||
    hasPermission(r, Permission.CHILD_READ)
  ) {
    items.push({
      key: 'parents',
      href: getPanelRoutePath('admin', 'parents'),
      label: 'Parents & Children',
      subtitle: 'Verified parents, linked children, portfolios, and routes.',
      group: 'People & Fleet',
      Icon: ParentsIcon,
    });
  }
  if (hasPermission(r, Permission.ORG_READ)) {
    items.push(
      {
        key: 'drivers',
        href: getPanelRoutePath('admin', 'drivers'),
        label: 'Drivers, Autos & Routes',
        subtitle: 'Auto drivers, fleet vehicles, routes, and live GPS.',
        group: 'People & Fleet',
        Icon: DriversIcon,
      },
      {
        key: 'tracking',
        href: getPanelRoutePath('admin', 'tracking'),
        label: 'Live Tracking',
        subtitle: 'Active-only GPS stream, ride assignment, and alerts.',
        group: 'Operations',
        Icon: TrackingIcon,
        badge: counts.openAlerts,
      },
      ...(hasPermission(r, Permission.ORG_MANAGE)
        ? [
            {
              key: 'payments' as const,
              href: getPanelRoutePath('admin', 'payments'),
              label: 'Payments & Customers',
              subtitle: 'Billing queue, customer 360°, renewals, and refunds.',
              group: 'Billing & Growth' as const,
              Icon: CreditCardIcon,
            },
            {
              key: 'campaigns' as const,
              href: getPanelRoutePath('admin', 'campaigns'),
              label: 'Push Campaigns',
              subtitle: 'Target and dispatch Parent and Driver notifications.',
              group: 'Billing & Growth' as const,
              Icon: BellIcon,
            },
          ]
        : []),
      {
        key: 'referrals',
        href: getPanelRoutePath('admin', 'referrals'),
        label: 'Referrals & Rewards',
        subtitle: 'Parent referral invites and free-month credit rewards.',
        group: 'Billing & Growth',
        Icon: GiftIcon,
      },
      {
        key: 'reports',
        href: getPanelRoutePath('admin', 'reports'),
        label: 'Reports & Analytics',
        subtitle: 'Completion rates, incident trends, and JSON exports.',
        group: 'Operations',
        Icon: ReportsIcon,
      },
    );
  }
  if (hasPermission(r, Permission.USER_MANAGE)) {
    items.push({
      key: 'staff',
      href: getPanelRoutePath('admin', 'staff'),
      label: 'Staff & Roles',
      subtitle: 'Admin, Support, Safety Reviewer, and Coordinator roles.',
      group: 'Platform',
      Icon: UsersIcon,
    });
  }
  if (hasPermission(r, Permission.DEVELOPER_READ)) {
    items.push({
      key: 'developer',
      href: getPanelRoutePath('admin', 'developer'),
      label: 'Developer',
      subtitle: 'Payment, SMS, Mail, Firebase, Maps, Templates, and flags.',
      group: 'Platform',
      Icon: CodeIcon,
    });
  }
  items.push({
    key: 'settings',
    href: getPanelRoutePath('admin', 'settings'),
    label: 'Settings',
    subtitle: 'Organization config, security audit log, and connected apps.',
    group: 'Platform',
    Icon: SettingsIcon,
  });
  return items;
}
