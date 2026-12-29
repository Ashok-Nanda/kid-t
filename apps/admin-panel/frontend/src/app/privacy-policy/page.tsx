import React from 'react';
import type { Metadata } from 'next';
import { LegalPageShell } from '@/components/LegalPageShell';

export const metadata: Metadata = {
  title: 'Privacy Policy — Kid T (Parent & Auto Driver Apps)',
  description:
    'Official Privacy Policy for Kid T Parent App, Kid T Auto Driver App, and Operations Panel — active-trip-only location sharing, encrypted child profiles, data safety, and account deletion.',
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      activeHref="/privacy-policy"
      badge="GOOGLE PLAY & APP STORE PRIVACY POLICY"
      title="Privacy Policy"
      subtitle="This Privacy Policy explains how Kid T collects, uses, protects, and deletes personal data across the Kid T Parent App, Kid T Auto Driver App, and Kid T Operations Web Panel."
      updated="Effective December 2026"
    >
      {/* Quick Play Store Data Safety Summary */}
      <section className="rounded-2xl border border-emerald-200 bg-[#E6FBF0]/60 p-5">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#059669]">
          Data Safety &amp; Privacy Highlights
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 text-xs text-slate-700 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-3.5 shadow-2xs">
            <p className="font-bold text-[#26043A]">
              Active-Trip-Only Location Sharing
            </p>
            <p className="mt-1 text-slate-600">
              Precise GPS location is collected from the Driver App strictly
              during an authorized active morning or afternoon trip and stops
              automatically when the trip ends.
            </p>
          </div>
          <div className="rounded-xl bg-white p-3.5 shadow-2xs">
            <p className="font-bold text-[#26043A]">
              No Data Selling &amp; No Third-Party Ads
            </p>
            <p className="mt-1 text-slate-600">
              Kid T never sells personal data, never shares child data with
              advertisers, and uses PII-minimized lock-screen notifications.
            </p>
          </div>
          <div className="rounded-xl bg-white p-3.5 shadow-2xs">
            <p className="font-bold text-[#26043A]">
              Encrypted Storage &amp; Transit
            </p>
            <p className="mt-1 text-slate-600">
              Sensitive personal fields are encrypted at rest with AES-256-GCM,
              passwords are hashed with Argon2id, and all traffic uses TLS.
            </p>
          </div>
          <div className="rounded-xl bg-white p-3.5 shadow-2xs">
            <p className="font-bold text-[#26043A]">
              Self-Service Account &amp; Data Deletion
            </p>
            <p className="mt-1 text-slate-600">
              Parents and drivers can request removal of child profiles or full
              account deletion directly in the app or via support email.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          1. Scope &amp; Who We Are
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Kid T (&ldquo;Trust. Tracking. Transport.&rdquo;) provides child
          transport visibility and safety software connecting verified Parents /
          Guardians with their regular neighborhood Auto Drivers through three
          surfaces: the <strong>Kid T Parent App</strong>, the{' '}
          <strong>Kid T Auto Driver App</strong>, and the{' '}
          <strong>Kid T Operations Panel</strong>. This policy applies to all
          mobile applications distributed on Google Play and web services hosted
          by Kid T.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          2. Information We Collect
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#26043A] text-white">
              <tr>
                <th className="px-4 py-3 font-bold">Data Category</th>
                <th className="px-4 py-3 font-bold">Examples Collected</th>
                <th className="px-4 py-3 font-bold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-slate-600">
              <tr>
                <td className="px-4 py-3 font-bold text-slate-900">
                  Account &amp; Contact
                </td>
                <td className="px-4 py-3">
                  Name, mobile number (OTP), email address, role
                </td>
                <td className="px-4 py-3">
                  Authentication, one-time parent–driver linking, support
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-900">
                  Child Profiles (Parent-Managed)
                </td>
                <td className="px-4 py-3">
                  Encrypted child name, display code, Student ID Card code,
                  pickup/drop stop
                </td>
                <td className="px-4 py-3">
                  Verified pickup/drop confirmations and authorized trip status
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-900">
                  Precise Location (Driver App)
                </td>
                <td className="px-4 py-3">
                  GPS latitude, longitude, speed, and timestamp during active
                  trips only
                </td>
                <td className="px-4 py-3">
                  Live auto tracking, 2-minute stop arrival countdown, and
                  pickup/drop verification
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-900">
                  Driver Verification
                </td>
                <td className="px-4 py-3">
                  Auto registration number, seat capacity, driving license &amp;
                  ID verification records
                </td>
                <td className="px-4 py-3">
                  Driver identity and vehicle safety verification
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-900">
                  Camera &amp; Push Tokens
                </td>
                <td className="px-4 py-3">
                  Camera access (QR / Student ID Card scan), FCM device token
                </td>
                <td className="px-4 py-3">
                  Scanning Student ID cards at pickup/drop and delivering
                  real-time safety alerts
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-bold text-slate-900">
                  Billing &amp; Subscriptions
                </td>
                <td className="px-4 py-3">
                  Subscription status, Razorpay order/payment IDs, receipts
                </td>
                <td className="px-4 py-3">
                  Managing ₹29/month child plans, referrals, and refunds (card /
                  UPI credentials are processed by Razorpay, not stored by Kid T)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          3. Prominent Disclosure: Foreground &amp; Background Location (Driver App)
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          The <strong>Kid T Auto Driver App</strong> collects precise location
          data, including while the app is in the background or the screen is
          locked, <strong>only while an authorized transport trip is active</strong>{' '}
          (from the moment the driver taps <em>Start Trip</em> until the driver
          taps <em>End Trip</em>). This enables linked parents to view live auto
          progress and receive 2-minute arrival countdown alerts. When no trip
          is active, Kid T stops collecting and sharing precise location. Stale
          or offline GPS states are explicitly indicated to parents.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          4. Children&apos;s Privacy &amp; Guardian Control
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Kid T is designed for adult Parents / Legal Guardians and verified
          Auto Drivers; children do not create accounts or use the apps
          directly. Child profile details are added and managed exclusively by
          their verified Parent / Guardian. Server-side authorization ensures
          that only the verified Parent, the explicitly linked Auto Driver for
          an active trip, and authorized safety/operations staff may access
          minimized child transport records. Lock-screen push notifications omit
          child full names and exact GPS coordinates.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          5. Security &amp; Data Protection
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
          <li>
            <strong>Encryption in transit:</strong> All API and web traffic is
            protected using HTTPS / TLS.
          </li>
          <li>
            <strong>Encryption at rest:</strong> Sensitive personal fields
            (child full names, guardian contacts, driver license references,
            support messages) are encrypted using authenticated encryption
            (AES-256-GCM).
          </li>
          <li>
            <strong>Password protection:</strong> Passwords are hashed using
            Argon2id (never plaintext and never SHA-256).
          </li>
          <li>
            <strong>Access &amp; audit controls:</strong> Organization- and
            resource-level authorization is enforced on the server, with audit
            logging for sensitive administrative actions.
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          6. Third-Party Service Providers
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          We share limited data strictly as needed to operate core safety and
          billing features with trusted infrastructure providers:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
          <li>
            <strong>Google Maps Platform:</strong> Rendering live route maps
            and pickup/drop stop coordinates.
          </li>
          <li>
            <strong>Firebase Cloud Messaging (Google):</strong> Delivering
            real-time pickup, drop, and arrival push notifications.
          </li>
          <li>
            <strong>Razorpay:</strong> Processing ₹29/month UPI and card
            subscription payments securely.
          </li>
        </ul>
      </section>

      <section
        id="data-deletion"
        className="space-y-2.5 rounded-2xl border border-purple-200 bg-[#FAF7FD] p-5"
      >
        <h2 className="text-lg font-extrabold text-[#26043A]">
          7. Data Retention &amp; Account / Data Deletion
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          We retain account, child profile, and trip records only for as long as
          necessary to provide transport safety services, resolve disputes, and
          maintain required safety audit logs. Active GPS coordinates are not
          collected after a trip ends.
        </p>
        <p className="text-sm leading-relaxed text-slate-600">
          <strong>How to request deletion (Google Play Data Deletion):</strong>{' '}
          You may remove a child profile or request complete deletion of your
          Kid T account and associated personal data at any time by:
        </p>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>
            Opening the Kid T Parent or Driver App → <strong>Profile</strong> →{' '}
            <strong>Support / Data Deletion Request</strong>, or
          </li>
          <li>
            Emailing{' '}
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
            </a>{' '}
            from your registered email or referencing your registered mobile
            number.
          </li>
        </ol>
        <p className="text-xs text-slate-500">
          Verified deletion requests are processed within 30 days, except for
          minimal anonymized billing/safety audit records required by applicable
          accounting or incident-resolution obligations.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-extrabold text-[#26043A]">
          8. Contact Us &amp; Policy Updates
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          We may update this Privacy Policy as our platform evolves. Material
          changes will be posted on this page with an updated effective date.
          For any privacy questions or data requests, contact Kid T Privacy
          Support at{' '}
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
