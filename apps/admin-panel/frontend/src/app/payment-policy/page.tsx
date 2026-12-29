import React from 'react';
import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Payment Policy — Kid T (Parent & Auto Driver Apps)',
  description:
    'Official Payment Policy for Kid T Parent App (₹29/month UPI/Card subscriptions via Razorpay) and Kid T Auto Driver App (₹0 driver fee & ₹11/child monthly UPI rewards).',
};

export default function PaymentPolicyPage() {
  return (
    <LegalPageShell
      activeHref="/payment-policy"
      badge="PAYMENT & PAYOUT POLICY"
      title="Payment Policy (Parent & Driver Apps)"
      subtitle="Transparent billing rules for Kid T Parent subscriptions and Kid T Auto Driver monthly UPI rewards."
      updated="Effective December 2026"
    >
      {/* Quick Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-purple-200 bg-[#FAF7FD] p-5">
          <span className="inline-flex rounded-full bg-[#26043A] px-3 py-0.5 text-[10px] font-extrabold text-white">
            PARENT APP
          </span>
          <p className="mt-2.5 text-xl font-extrabold text-[#26043A]">
            ₹29 / child / month
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Covers live GPS tracking, 2-minute stop arrival countdown, Student
            ID Card scan proofs, and instant pickup/drop notifications. Paid via
            UPI, Debit/Credit Card, or NetBanking through Razorpay.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-[#E6FBF0]/60 p-5">
          <span className="inline-flex rounded-full bg-[#059669] px-3 py-0.5 text-[10px] font-extrabold text-white">
            AUTO DRIVER APP
          </span>
          <p className="mt-2.5 text-xl font-extrabold text-[#059669]">
            ₹0 App Fee · +₹11 / child / month
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Auto Drivers use the Kid T Driver App free of charge and earn ₹11/-
            per active subscribed child per month directly via UPI, in addition
            to 100% of their regular monthly auto fare paid directly by parents.
          </p>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          1. Parent App — Subscription Billing (₹29/Month per Child)
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
          <li>
            <strong>Plan Pricing:</strong> Each linked child profile requires an
            active safety plan at ₹29 per 30-day period (or multi-month renewals
            of 3, 6, or 12 months).
          </li>
          <li>
            <strong>Accepted Payment Methods:</strong> UPI (Google Pay, PhonePe,
            Paytm, BHIM), RuPay/Visa/Mastercard Debit &amp; Credit Cards, and
            supported NetBanking via <strong>Razorpay</strong>.
          </li>
          <li>
            <strong>Payment Security:</strong> Kid T does not store your card
            number, CVV, or UPI PIN. All online transactions are processed over
            TLS by Razorpay with HMAC-SHA256 server-side signature verification.
          </li>
          <li>
            <strong>Referral Free Months:</strong> Parents can redeem 500
            referral reward points for 1 free month (30 days) of child
            subscription (up to 6 free months per parent).
          </li>
          <li>
            <strong>Receipts &amp; Records:</strong> Digital receipts and
            transaction IDs are stored in the Parent App under{' '}
            <em>Profile → Subscription</em>.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          2. Auto Driver App — Free Access &amp; Monthly UPI Rewards
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
          <li>
            <strong>Zero Platform Fee:</strong> Verified Auto Drivers pay ₹0 to
            register, build routes, scan Student ID Cards, and run daily trips.
          </li>
          <li>
            <strong>Monthly Driver Bonus (₹11/Subscribed Child):</strong> For
            every linked child with an active paid Kid T subscription on the
            driver&apos;s verified roster, the driver earns ₹11 per month.
          </li>
          <li>
            <strong>Payout Verification &amp; Schedule:</strong> Verified
            monthly driver bonuses are settled directly to the driver&apos;s
            registered UPI ID or bank account after the monthly cycle closes
            (typically within the first 7 business days of the following month).
          </li>
          <li>
            <strong>Direct Parent–Driver Auto Fare:</strong> Regular monthly
            auto-rickshaw transport fares are settled directly between the
            Parent and the Auto Driver outside Kid T. Kid T never deducts any
            commission from the driver&apos;s auto fare.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          3. Failed, Pending, or Offline Payments
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          If an online UPI or card payment is debited by your bank but not
          immediately reflected in the Parent App, Razorpay server-to-server
          webhooks automatically reconcile the transaction within minutes. If
          reconciliation fails, your bank automatically reverses the amount
          within 5–7 business days. Authorized Kid T coordinators may also
          record verified offline UPI/cash renewals with a receipt reference.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          4. Billing &amp; Payout Support
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          For any Parent payment inquiry or Driver UPI payout question, raise a
          ticket in-app or email{' '}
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
          with your registered mobile number and receipt / UTR reference.
        </p>
      </section>
    </LegalPageShell>
  );
}
