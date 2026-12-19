import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Kid T — Admin / School Panel',
  description: 'Trust. Tracking. Transport. Authorized school & transport operations panel.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
