import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kid T — Safe Auto Rides for Your Child',
  description:
    'Trust. Tracking. Transport. Verified Parents & Auto Drivers platform with live active-only tracking, 2-minute stop countdowns, and 4-digit OTP handover.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8F9FB] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
