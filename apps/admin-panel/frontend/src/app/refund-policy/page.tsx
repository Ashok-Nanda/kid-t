import React from 'react';
import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Refund & Cancellation Policy — Kid T (Parent & Driver Apps)',
  description:
    'Official Refund, Cancellation & Payout Dispute Policy for Kid T Parent App subscriptions and Kid T Auto Driver App monthly rewards.',
};

export default function RefundPolicyPage() {
  return (
    <LegalPageShell
      activeHref="/refund-policy"
      badge="REFUND & CANCELLATION POLICY"
      title="Refund & Cancellation Policy"
      subtitle="Clear, no-lock-in cancellation, refund, and payout dispute rules for both Kid T Parent App and Kid T Auto Driver App."
      updated="Effective December 2026"
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          1. Parent App — Subscription Cancellation (No Lock-In)
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Parents can pause or cancel a child&apos;s ₹29/month subscription at
          any time before the next 30-day billing cycle via{' '}
          <strong>Parent App → Profile → Subscription</strong>. No future
          charges are billed after cancellation, and live tracking remains
          active through the end of the already paid period.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          2. Parent App — Refund Eligibility &amp; Timelines
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
          <li>
            <strong>Duplicate Charges or Failed Activations:</strong> If you are
            accidentally charged twice or your account was debited without plan
            activation, a 100% refund is issued back to your original UPI / card
            method.
          </li>
          <li>
            <strong>Multi-Month Unused Periods:</strong> For multi-month
            renewals (3, 6, or 12 months), unused full remaining months may be
            refunded upon request if your child stops using the linked auto
            service.
          </li>
          <li>
            <strong>Processing Time:</strong> Approved refunds are initiated
            within 48 hours and typically reflect in your original bank / UPI /
            card account within <strong>5–7 business days</strong>.
          </li>
          <li>
            <strong>Referral Free Months:</strong> Subscription months redeemed
            using referral points have ₹0 cash value and are non-refundable.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          3. Auto Driver App — Reward Payout Adjustments &amp; Disputes
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
          <li>
            <strong>Free App Usage:</strong> Because Auto Drivers pay ₹0 to use
            the Kid T Driver App, no subscription fees are charged to drivers.
          </li>
          <li>
            <strong>Failed UPI Transfers:</strong> If a monthly ₹11/child driver
            bonus transfer fails due to an incorrect or inactive UPI ID, the
            driver can update their UPI details in the Driver App and request a
            payout retry with zero penalty.
          </li>
          <li>
            <strong>Refunded Parent Subscriptions:</strong> If a parent&apos;s
            subscription is refunded or cancelled for fraud/duplicate billing,
            the corresponding ₹11 bonus for that refunded month is adjusted in
            the next payout cycle.
          </li>
          <li>
            <strong>Direct Auto Fares:</strong> Regular monthly auto transport
            fares paid directly between Parents and Auto Drivers are governed by
            their direct arrangement and are not collected or refunded by Kid T.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5 rounded-2xl border border-purple-200 bg-[#FAF7FD] p-5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          4. How to Request a Refund or Payout Review
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Submit a request via the in-app Support section or email{' '}
          <a
            href="mailto:kidt.support@gmail.com"
            className="font-bold text-[#059669] underline"
          >
            kidt.support@gmail.com
          </a>{' '}
          or call{' '}
          <a
            href="tel:+917680980647"
            className="font-bold text-[#059669] underline"
          >
            +91 7680980647
          </a>{' '}
          (website:{' '}
          <a
            href="https://kidt.in"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-[#059669] underline"
          >
            kidt.in
          </a>
          ){' '}
          with your registered mobile number, receipt / Razorpay payment ID, and
          reason. Every refund decision is audit-logged and confirmed by email
          and in-app notification.
        </p>
      </section>
    </LegalPageShell>
  );
}
