'use client';

import React from 'react';

interface IconProps {
  className?: string;
}

export function DashboardIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3" y="3" width="6" height="6" rx="1.5" />
      <rect x="11" y="3" width="6" height="6" rx="1.5" />
      <rect x="3" y="11" width="6" height="6" rx="1.5" />
      <rect x="11" y="11" width="6" height="6" rx="1.5" />
    </svg>
  );
}

export function ChildrenIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="10" cy="6.5" r="3" />
      <path strokeLinecap="round" d="M4.5 16.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
    </svg>
  );
}

export function ParentsIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="7.5" cy="6.5" r="2.5" />
      <circle cx="13.5" cy="7.5" r="2" />
      <path strokeLinecap="round" d="M3 16c0-2.5 2-4.2 4.5-4.2S12 13.5 12 16" />
      <path strokeLinecap="round" d="M12.5 12.2c2.1.3 4 1.6 4.5 3.8" />
    </svg>
  );
}

export function DriversIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="2.5" y="4" width="15" height="12" rx="2" />
      <circle cx="7.5" cy="9.5" r="1.8" />
      <path strokeLinecap="round" d="M5 13.5c.6-1 1.5-1.5 2.5-1.5s1.9.5 2.5 1.5" />
      <path strokeLinecap="round" d="M12 8.5h3.2M12 11.5h2.4" />
    </svg>
  );
}

export function AutoRickshawIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 13.5V9.2c0-2.4 1.6-4.2 4-4.2h4.2c2.4 0 4.3 1.7 4.8 4.2l.5 2.3v2h-13.5z" />
      <path strokeLinecap="round" d="M3.5 10h13M9.5 5v5" />
      <circle cx="6.2" cy="14.8" r="1.6" />
      <circle cx="14.2" cy="14.8" r="1.6" />
    </svg>
  );
}

export function RoutesIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="5.5" cy="5.5" r="2" />
      <circle cx="14.5" cy="14.5" r="2" />
      <path strokeLinecap="round" d="M7.5 5.5h3.5a2 2 0 0 1 0 4H9a2 2 0 0 0 0 4h3.5" />
    </svg>
  );
}

export function TrackingIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 17s5.5-4.6 5.5-9a5.5 5.5 0 1 0-11 0c0 4.4 5.5 9 5.5 9z" />
      <circle cx="10" cy="8" r="2" />
    </svg>
  );
}

export function ReportsIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" d="M4 16V10M8.5 16V6M13 16V12M17 16V4" />
    </svg>
  );
}

export function SettingsIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="10" cy="10" r="2.7" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 3v1.6M10 15.4V17M3 10h1.6M15.4 10H17M5.1 5.1l1.1 1.1M13.8 13.8l1.1 1.1M14.9 5.1l-1.1 1.1M6.2 13.8l-1.1 1.1" />
    </svg>
  );
}

export function CheckCircleIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.9}>
      <circle cx="10" cy="10" r="7.5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 10.2l2 2 4-4.2" />
    </svg>
  );
}

export function AlertTriangleIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.9}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 3.2 2.8 15.8a1 1 0 0 0 .87 1.5h12.66a1 1 0 0 0 .87-1.5L10 3.2z" />
      <path strokeLinecap="round" d="M10 8v3.6M10 14.2h.01" />
    </svg>
  );
}

export function ShieldIcon({ className = 'h-5 w-5' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 2.8 4 5.3v4.4c0 3.7 2.5 6.8 6 7.8 3.5-1 6-4.1 6-7.8V5.3L10 2.8z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 10l1.8 1.8 3.4-3.6" />
    </svg>
  );
}

export function BellIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.5 13.5H5.5l1.1-1.6V8.5a3.4 3.4 0 1 1 6.8 0v3.4l1.1 1.6z" />
      <path strokeLinecap="round" d="M8.5 15.8a1.6 1.6 0 0 0 3 0" />
    </svg>
  );
}

export function SearchIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="9" cy="9" r="5.5" />
      <path strokeLinecap="round" d="M13.2 13.2 16.8 16.8" />
    </svg>
  );
}

export function RefreshIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 10a6 6 0 1 1-1.6-4.1L16 7.5M16 3.5v4h-4" />
    </svg>
  );
}

export function DownloadIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 3.5v9M6.8 9.8 10 13l3.2-3.2M4 15.8h12" />
    </svg>
  );
}

export function EyeIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5z" />
      <circle cx="10" cy="10" r="2" />
    </svg>
  );
}

export function PlusIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" d="M10 4.5v11M4.5 10h11" />
    </svg>
  );
}

export function PlugIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 3.5v4M12.5 3.5v4M5.5 7.5h9v2.2a4.5 4.5 0 0 1-9 0V7.5zM10 14.2V17" />
    </svg>
  );
}

export function LogOutIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16.5H4.5a1.5 1.5 0 0 1-1.5-1.5V5a1.5 1.5 0 0 1 1.5-1.5H8M12.5 13.5 16 10l-3.5-3.5M16 10H7.5" />
    </svg>
  );
}

export function ExternalLinkIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 4h5v5M16 4l-7 7M14 11.5v3.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 4 15V7.5A1.5 1.5 0 0 1 5.5 6H9" />
    </svg>
  );
}

export function SupportIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 11v-1a6 6 0 1 1 12 0v1" />
      <rect x="2.5" y="10.5" width="3" height="4.5" rx="1.2" />
      <rect x="14.5" y="10.5" width="3" height="4.5" rx="1.2" />
      <path strokeLinecap="round" d="M14.5 15c0 1.4-1.6 2.2-4.5 2.2" />
    </svg>
  );
}

export function TicketIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h10a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 0 0 3v2a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-2a1.5 1.5 0 0 0 0-3v-2z" />
      <path strokeLinecap="round" d="M8.5 8.5h4M8.5 11.5h3" />
    </svg>
  );
}

export function UsersIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="8" cy="6.5" r="2.6" />
      <path strokeLinecap="round" d="M3 16c0-2.6 2.2-4.4 5-4.4s5 1.8 5 4.4" />
      <path strokeLinecap="round" d="M14 5.5a2.2 2.2 0 0 1 0 4.2M17 16c0-1.9-1.1-3.4-2.8-4" />
    </svg>
  );
}

export function GiftIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3.5" y="8" width="13" height="3" rx="0.8" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 11v5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-5M10 8v9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 8c-1.5 0-3-.8-3-2.2A1.8 1.8 0 0 1 10 5.5 1.8 1.8 0 0 1 13 5.8C13 7.2 11.5 8 10 8z" />
    </svg>
  );
}

export function CodeIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 6 3 10l4 4M13 6l4 4-4 4M11 4.5 9 15.5" />
    </svg>
  );
}

export function BotIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="3.5" y="6" width="13" height="10" rx="2.5" />
      <path strokeLinecap="round" d="M10 3v3M7.5 10.5h.01M12.5 10.5h.01M7.5 13.2h5" />
    </svg>
  );
}

export function UserIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="10" cy="6.5" r="3" />
      <path strokeLinecap="round" d="M4.5 16.5c0-2.8 2.5-4.8 5.5-4.8s5.5 2 5.5 4.8" />
    </svg>
  );
}

export function CreditCardIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
      <path strokeLinecap="round" d="M2.5 8.5h15" />
    </svg>
  );
}

export function ChevronRightIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="m7.5 4.5 5 5.5-5 5.5" />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="m5 7.5 5 5 5-5" />
    </svg>
  );
}

export function XIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" d="M5.5 5.5 14.5 14.5M14.5 5.5 5.5 14.5" />
    </svg>
  );
}

export function HomeIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 9.2 10 3.8l6.5 5.4V16a1 1 0 0 1-1 1h-3.8v-4.2H8.3V17H4.5a1 1 0 0 1-1-1V9.2z" />
    </svg>
  );
}

export function PanelLeftIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.75}>
      <rect x="3" y="4" width="14" height="12" rx="2" />
      <path strokeLinecap="round" d="M7.5 4v12" />
    </svg>
  );
}

export function CommandIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 7.5V5.3a1.8 1.8 0 1 0-1.8 1.8h8.6a1.8 1.8 0 1 0-1.8-1.8v9.4a1.8 1.8 0 1 0 1.8-1.8H5.7a1.8 1.8 0 1 0 1.8 1.8V7.5z" />
    </svg>
  );
}

export function SlidersIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" d="M4 6h12M4 10h12M4 14h12" />
      <circle cx="7.5" cy="6" r="1.4" fill="currentColor" />
      <circle cx="12.5" cy="10" r="1.4" fill="currentColor" />
      <circle cx="9" cy="14" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function ArrowUpDownIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 15V5m0 0L4.5 7.5M7 5l2.5 2.5M13 5v10m0 0-2.5-2.5M13 15l2.5-2.5" />
    </svg>
  );
}

export function ColumnsIcon({ className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.75}>
      <rect x="3" y="4" width="14" height="12" rx="2" />
      <path strokeLinecap="round" d="M8.5 4v12M13 4v12" />
    </svg>
  );
}
