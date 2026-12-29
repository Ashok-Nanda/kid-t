import React from 'react';
import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Terms of Service — Kid T',
  description:
    'Terms of Service governing the Kid T Parent App, Auto Driver App, and Operations Panel.',
};

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      activeHref="/terms"
      badge="TERMS OF SERVICE"
      title="Terms of Service"
      subtitle="Terms governing the use of Kid T’s safety, live tracking, and notification platform for Parents and Auto Drivers."
      updated="Effective December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          1. Platform Scope (Parents &amp; Private Auto Drivers)
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Kid T is a safety, live tracking, and notification platform connecting
          Parents with their regular neighborhood Auto Drivers. Kid T does not
          operate school buses, school vans, or per-ride booking marketplaces.
          Transport arrangements and regular monthly auto fares are agreed
          directly between the Parent and their Auto Driver.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          2. Parent Subscription (₹29/mo) &amp; Driver Reward (₹11/child)
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Parents pay ₹29/month per child for Kid T&apos;s live GPS tracking,
          2-minute arrival countdowns, Student ID Card scan proofs, and
          real-time notifications. Auto Drivers use the app free and earn ₹11/-
          per active subscribed child per month. Regular monthly auto fare is
          paid directly to the Auto Driver.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          3. Referral Program Terms (Max 6 Referrals)
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Each parent may earn up to 6 free subscription months via referrals (1
          month free per successful referral once the invited parent activates
          their ₹29/month child subscription). Referral rewards are
          non-transferable and cannot be redeemed for cash.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          4. Safety &amp; Acceptable Use
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Drivers must complete identity, driving license, and auto verification
          before starting live trips and must not interact with the app in a way
          that distracts from safe driving. Misuse, unauthorized access
          attempts, or false reporting may result in account suspension.
        </p>
      </section>

      <section className="space-y-2 rounded-2xl border border-purple-200 bg-[#FAF7FD] p-5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          5. Contact Support
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          For support or questions, contact{' '}
          <a
            href="mailto:kidt.support@gmail.com"
            className="font-bold text-[#059669] underline"
          >
            kidt.support@gmail.com
          </a>
          , call{' '}
          <a
            href="tel:+917680980647"
            className="font-bold text-[#059669] underline"
          >
            +91 7680980647
          </a>
          , or visit{' '}
          <a
            href="https://kidt.in"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-[#059669] underline"
          >
            kidt.in
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
