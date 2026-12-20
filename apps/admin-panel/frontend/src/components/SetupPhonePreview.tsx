'use client';

import React from 'react';

interface SetupPhonePreviewProps {
  role: 'parent' | 'driver';
  stepIndex: number;
  onSelectStep: (idx: number) => void;
}

export function SetupPhonePreview({
  role,
  stepIndex,
  onSelectStep,
}: SetupPhonePreviewProps) {
  const isParent = role === 'parent';

  return (
    <div className="relative mx-auto w-full max-w-[310px] select-none sm:max-w-[330px]">
      {/* Soft Glow Behind Phone */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-4 rounded-[3rem] opacity-55 blur-2xl transition-colors duration-500 ${
          isParent
            ? 'bg-gradient-to-br from-[#F3E8FF] via-[#E6FBF0] to-[#F3E8FF]'
            : 'bg-gradient-to-br from-[#E6FBF0] via-[#FEF3C7] to-[#E6FBF0]'
        }`}
      />

      {/* Realistic Sleek Smartphone Bezel */}
      <div className="relative overflow-hidden rounded-[2.6rem] border-[7px] border-[#26043A] bg-[#F8F9FB] shadow-[0_24px_60px_rgba(38,4,58,0.22)]">
        {/* Top Status Bar & Dynamic Island Notch */}
        <div className="relative flex items-center justify-between bg-[#26043A] px-5 pt-3 pb-2.5 text-[10px] font-bold text-white">
          <span>07:42 AM</span>
          <div className="h-4 w-20 rounded-full bg-black/75" />
          <span className="flex items-center gap-1 text-[#6EE7B7]">5G ●</span>
        </div>

        {/* App Header inside Phone */}
        <div
          className={`px-4 pt-3 pb-4 text-white transition-colors duration-300 ${
            isParent
              ? 'bg-gradient-to-r from-[#26043A] to-[#3B095B]'
              : 'bg-gradient-to-r from-[#059669] to-[#047857]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src="/kid-t-icon.png"
                alt="Kid T"
                className="h-7 w-7 rounded-lg bg-white/15 object-contain p-0.5"
              />
              <div>
                <p className="text-xs font-extrabold leading-tight">
                  {isParent ? 'Kid T Parent' : 'Kid T Driver'}
                </p>
                <p className="text-[9px] font-semibold text-white/75">
                  Step 0{stepIndex + 1} of 04
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[9px] font-extrabold text-white">
              {isParent ? '₹29/mo' : '+₹11/child'}
            </span>
          </div>
        </div>

        {/* Animated Phone Screen Body */}
        <div
          key={`${role}-${stepIndex}`}
          className="min-h-[340px] space-y-3 p-4 transition-all duration-300"
        >
          {/* PARENT SCREENS */}
          {isParent && stepIndex === 0 && (
            <div className="space-y-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Add Child Profile
              </p>
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3E8FF] text-base font-black text-[#26043A]">
                    AK
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#26043A]">
                      Aarav Kumar
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500">
                      Grade 5 · Morning &amp; Return
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#E6FBF0] px-3 py-2 text-[10px] font-bold text-[#059669]">
                  <span>Student ID Card</span>
                  <span className="font-mono">#KT-2041 ✓</span>
                </div>
              </div>
              <div className="rounded-2xl border border-dashed border-[#A855F7]/50 bg-[#FAF7FD] p-3 text-center text-[10px] font-bold text-[#26043A]">
                + Add Sibling (₹29/mo per child)
              </div>
              <div className="rounded-full bg-[#26043A] py-2.5 text-center text-[11px] font-extrabold text-white shadow-plum">
                Save Child Profile ✓
              </div>
            </div>
          )}

          {isParent && stepIndex === 1 && (
            <div className="space-y-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Link Regular Auto Driver
              </p>
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
                <p className="text-[10px] font-bold text-slate-500">
                  Driver Mobile Number
                </p>
                <div className="mt-1.5 flex items-center justify-between rounded-xl border border-[#00C853] bg-[#FAF7FD] px-3 py-2">
                  <span className="font-mono text-xs font-extrabold text-[#26043A]">
                    +91 98765 43210
                  </span>
                  <span className="rounded-full bg-[#00C853] px-2 py-0.5 text-[9px] font-extrabold text-white">
                    Found
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-[#E6FBF0] p-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#26043A] text-xs font-extrabold text-[#FACC15]">
                    🛺
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#26043A]">
                      Ramesh Kumar
                    </p>
                    <p className="text-[10px] font-semibold text-[#059669]">
                      Verified Auto · KA 01 AB 4821
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-full bg-[#00C853] py-2.5 text-center text-[11px] font-extrabold text-white shadow-mint">
                Link Once (No Daily Booking) →
              </div>
            </div>
          )}

          {isParent && stepIndex === 2 && (
            <div className="space-y-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Assign Stops from Driver Route
              </p>
              <div className="space-y-2 rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
                {[
                  {
                    name: 'Maple Residency Gate',
                    time: '07:45 AM',
                    selected: true,
                    tag: 'Pickup ✓',
                  },
                  {
                    name: 'Parkview Corner',
                    time: '07:52 AM',
                    selected: false,
                    tag: 'Stop 2',
                  },
                  {
                    name: 'School Campus Gate',
                    time: '08:05 AM',
                    selected: true,
                    tag: 'Drop ✓',
                  },
                ].map((stop) => (
                  <div
                    key={stop.name}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-[11px] ${
                      stop.selected
                        ? 'border border-[#00C853]/40 bg-[#E6FBF0] font-extrabold text-[#26043A]'
                        : 'bg-[#F8F9FB] font-medium text-slate-500'
                    }`}
                  >
                    <div>
                      <p>{stop.name}</p>
                      <p className="text-[9px] text-slate-500">{stop.time}</p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                        stop.selected
                          ? 'bg-[#00C853] text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {stop.tag}
                    </span>
                  </div>
                ))}
              </div>
              <div className="rounded-full bg-[#26043A] py-2.5 text-center text-[11px] font-extrabold text-white">
                Save Daily Stops ✓
              </div>
            </div>
          )}

          {isParent && stepIndex === 3 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-2xl bg-amber-100 px-3.5 py-2.5 text-amber-950">
                <div>
                  <p className="text-[10px] font-bold uppercase">
                    Approaching Stop
                  </p>
                  <p className="text-xs font-extrabold">Maple Residency Gate</p>
                </div>
                <span className="rounded-xl bg-white px-2.5 py-1 font-mono text-sm font-black text-[#26043A] shadow-sm">
                  01:48
                </span>
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-sm">
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="inline-flex items-center gap-1 text-[#059669]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                    LIVE GPS ACTIVE
                  </span>
                  <span className="rounded-full bg-[#26043A] px-2.5 py-0.5 font-mono text-[#00C853]">
                    32 km/h
                  </span>
                </div>
                {/* Mini stylized route bar */}
                <div className="mt-3 flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#00C853]" />
                  <div className="h-1.5 flex-1 rounded-full bg-[#00C853]" />
                  <span className="text-sm">🛺</span>
                  <div className="h-1.5 flex-1 rounded-full bg-[#E5E7EB]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#26043A]" />
                </div>
                <div className="mt-3 rounded-xl bg-[#E6FBF0] px-3 py-2 text-[10px] font-extrabold text-[#059669]">
                  ✓ Student ID Scanned · 07:46 AM · Picked Up
                </div>
              </div>
            </div>
          )}

          {/* DRIVER SCREENS */}
          {!isParent && stepIndex === 0 && (
            <div className="space-y-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Free Driver Registration
              </p>
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
                <p className="text-[10px] font-bold text-slate-500">
                  Mobile &amp; Auto Number
                </p>
                <p className="mt-1 font-mono text-xs font-extrabold text-[#26043A]">
                  +91 98765 43210
                </p>
                <p className="mt-0.5 text-[11px] font-bold text-[#059669]">
                  KA 01 AB 4821 · Verified ✓
                </p>
              </div>
              <div className="rounded-2xl border border-[#00C853]/40 bg-[#E6FBF0] p-3.5">
                <p className="text-[10px] font-extrabold uppercase text-[#059669]">
                  Monthly Driver Bonus
                </p>
                <p className="mt-1 text-lg font-black text-[#26043A]">
                  ₹11 / child / month
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-slate-600">
                  Example: 12 children = ₹132/mo direct UPI reward + 100% fare
                </p>
              </div>
              <div className="rounded-full bg-[#00C853] py-2.5 text-center text-[11px] font-extrabold text-white shadow-mint">
                Activate Driver Account (₹0) ✓
              </div>
            </div>
          )}

          {!isParent && stepIndex === 1 && (
            <div className="space-y-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                One-Time Child Link Request
              </p>
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-[#26043A]">
                      Aarav Kumar
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500">
                      Parent: Priya Kumar · Maple Residency
                    </p>
                  </div>
                  <span className="rounded-full bg-[#E6FBF0] px-2 py-0.5 text-[9px] font-extrabold text-[#059669]">
                    +₹11/mo
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-full bg-[#00C853] py-2 text-center text-[10px] font-extrabold text-white">
                    Accept Once ✓
                  </div>
                  <div className="rounded-full bg-slate-100 py-2 text-center text-[10px] font-bold text-slate-500">
                    Decline
                  </div>
                </div>
              </div>
              <p className="text-center text-[10px] font-semibold text-slate-500">
                No daily ride requests after accepting once!
              </p>
            </div>
          )}

          {!isParent && stepIndex === 2 && (
            <div className="space-y-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Build Daily Route Stops
              </p>
              <div className="space-y-2 rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
                {[
                  '1. Maple Residency Gate (07:45 AM)',
                  '2. Parkview Corner (07:52 AM)',
                  '3. Lotus Apartments (07:58 AM)',
                  '4. School Campus Gate (08:05 AM)',
                ].map((stop) => (
                  <div
                    key={stop}
                    className="flex items-center gap-2 rounded-xl bg-[#FAF7FD] px-3 py-2 text-[10px] font-bold text-[#26043A]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#00C853]" />
                    <span>{stop}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-full bg-[#26043A] py-2.5 text-center text-[11px] font-extrabold text-white">
                Publish Daily Route ✓
              </div>
            </div>
          )}

          {!isParent && stepIndex === 3 && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#26043A] p-3.5 text-white">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-[#6EE7B7]">
                    ● MORNING RIDE LIVE
                  </span>
                  <span className="font-mono font-bold">32 km/h</span>
                </div>
                <p className="mt-1.5 text-xs font-extrabold">
                  Next: Maple Residency Gate
                </p>
                <p className="text-[10px] text-purple-200">
                  Parents auto-notified · 2-min countdown active
                </p>
              </div>
              <div className="rounded-2xl border-2 border-dashed border-[#00C853] bg-[#E6FBF0] p-4 text-center">
                <p className="text-xs font-extrabold text-[#26043A]">
                  Scan Student ID Card
                </p>
                <p className="mt-1 text-[10px] font-semibold text-[#059669]">
                  Aarav (#KT-2041) Scanned ✓ · Parent Notified
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Step Switcher Dots at Bottom of Phone */}
        <div className="flex items-center justify-center gap-2 border-t border-[#E5E7EB] bg-white py-3">
          {[0, 1, 2, 3].map((idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`View step ${idx + 1}`}
              onClick={() => onSelectStep(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                stepIndex === idx
                  ? isParent
                    ? 'w-7 bg-[#26043A]'
                    : 'w-7 bg-[#00C853]'
                  : 'w-2 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
