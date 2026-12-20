import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kid T — Trust. Track. Transparency.',
  description:
    'Trust. Track. Transparency. Link your regular neighborhood Auto Driver once via mobile number for daily recurring child rides with 2-minute stop countdowns, Student ID Card scans, and live GPS + driving speed.',
  icons: {
    icon: '/kid-t-icon.png',
    shortcut: '/kid-t-icon.png',
    apple: '/kid-t-icon.png',
  },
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
