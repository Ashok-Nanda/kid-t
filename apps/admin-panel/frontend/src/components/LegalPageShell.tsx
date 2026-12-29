import React from 'react';
import Link from 'next/link';

const LEGAL_NAV = [
  { href: '/privacy-policy', label: 'Privacy Policy' },
  { href: '/payment-policy', label: 'Payment Policy' },
  { href: '/refund-policy', label: 'Refund & Cancellation' },
  { href: '/terms', label: 'Terms of Service' },
  { href: '/child-safety', label: 'Child Safety Policy' },
];

export function LegalPageShell({
  activeHref,
  badge,
  title,
  subtitle,
  updated,
  children,
}: {
  activeHref: string;
  badge: string;
  title: string;
  subtitle: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F8F9FB] text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/kid-t-icon.png"
              alt="Kid T"
              className="h-9 w-9 rounded-xl bg-[#26043A] object-contain p-1 shadow-sm"
            />
            <div>
              <p className="text-base font-extrabold leading-tight text-[#26043A]">
                Kid T
              </p>
              <p className="text-[10px] font-bold tracking-wide text-[#059669]">
                TRUST. TRACKING. TRANSPORT.
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-1.5 text-xs font-bold text-[#26043A] transition hover:bg-[#FAF7FD]"
          >
            ← Back to Home
          </Link>
        </div>
      </header>

      {/* Hero Header */}
      <div className="border-b border-[#E5E7EB] bg-gradient-to-b from-[#26043A] to-[#340950] py-12 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex rounded-full bg-[#00C853]/20 px-3 py-1 text-[11px] font-extrabold text-[#6EE7B7]">
              {badge}
            </span>
            <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-purple-100">
              {updated}
            </span>
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-purple-200">
            {subtitle}
          </p>

          {/* Policy Cross-Navigation */}
          <nav
            aria-label="Legal policies"
            className="mt-6 flex flex-wrap items-center gap-2"
          >
            {LEGAL_NAV.map((item) => {
              const active = item.href === activeHref;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[#00C853] text-white shadow-sm'
                      : 'border border-white/20 bg-white/10 text-purple-100 hover:bg-white/20'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <article className="space-y-8 rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-card sm:p-10">
          {children}
        </article>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="space-y-1 text-left">
            <p>© {new Date().getFullYear()} Kid T · <a href="https://kidt.in" target="_blank" rel="noreferrer" className="font-semibold text-[#26043A] hover:underline">kidt.in</a></p>
            <p className="text-[11px] text-slate-500">
              <a href="mailto:kidt.support@gmail.com" className="hover:underline">kidt.support@gmail.com</a>
              {' · '}
              <a href="tel:+917680980647" className="hover:underline">+91 7680980647</a>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 font-semibold text-[#26043A]">
            {LEGAL_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hover:text-[#059669] hover:underline"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
