import React from 'react';
import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Child Safety & Data Protection Policy — Kid T',
  description:
    'Child safety standards, verified driver linking, Student ID Card pickup/drop verification, and child data protection on Kid T.',
};

export default function ChildSafetyPolicyPage() {
  return (
    <LegalPageShell
      activeHref="/child-safety"
      badge="CHILD SAFETY STANDARDS"
      title="Child Safety & Data Protection Policy"
      subtitle="Our safety-first standards for verified driver linking, pickup/drop handover proofs, and strict child data protection."
      updated="Effective December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          1. One-Time Verified Driver Linking
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          No stranger can view or request your child&apos;s ride. Linking
          requires the verified Parent to enter their regular Auto Driver&apos;s
          verified mobile number and the Driver to accept once onto their
          roster.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          2. Verified Student ID Card Scan Proofs
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Every pickup and drop-off is confirmed via Student ID Card scan (or
          explicit parent manual confirmation), immediately recording the exact
          timestamp and notifying the verified Parent.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          3. Zero Tolerance for Abuse &amp; Rapid Safety Escalation
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Kid T enforces strict zero-tolerance standards against any form of
          child abuse, neglect, or unsafe transport conduct. Parents and drivers
          can report safety incidents or SOS escalations directly inside the
          app, routed immediately to the Kid T Support &amp; Safety Triage desk.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          4. Data Retention &amp; Deletion
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Parents may remove a child profile or request full account data
          deletion at any time via the Parent App or by emailing{' '}
          <a
            href="mailto:kidt.support@gmail.com"
            className="font-bold text-[#059669] underline"
          >
            kidt.support@gmail.com
          </a>{' '}
          or calling{' '}
          <a
            href="tel:+917680980647"
            className="font-bold text-[#059669] underline"
          >
            +91 7680980647
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
