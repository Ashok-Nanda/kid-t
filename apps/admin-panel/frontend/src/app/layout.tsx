import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kid T — Auto Transport Operations Panel',
  description:
    'Trust. Tracking. Transport. Authorized Parent & Auto Driver operations dashboard.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F4F7FA] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
