'use client';

import React, { useEffect, useState } from 'react';

interface SetupPhonePreviewProps {
  role: 'parent' | 'driver';
  stepIndex: number;
  onSelectStep: (idx: number) => void;
}

const PARENT_TABS = [
  { label: 'Child', icon: '👶' },
  { label: 'Driver', icon: '🛺' },
  { label: 'Stops', icon: '📍' },
  { label: 'Live', icon: '📡' },
];

const DRIVER_TABS = [
  { label: 'Setup', icon: '🪪' },
  { label: 'Requests', icon: '🤝' },
  { label: 'Route', icon: '🗺️' },
  { label: 'Trip', icon: '▶️' },
];

export function SetupPhonePreview({
  role,
  stepIndex,
  onSelectStep,
}: SetupPhonePreviewProps) {
  const isParent = role === 'parent';

  // Interactive in-phone app state
  const [phoneToast, setPhoneToast] = useState<string | null>(null);
  const [siblingAdded, setSiblingAdded] = useState(false);
  const [driverLinked, setDriverLinked] = useState(false);
  const [selectedPickupIdx, setSelectedPickupIdx] = useState(0);
  const [selectedDropIdx, setSelectedDropIdx] = useState(2);
  const [countdownSec, setCountdownSec] = useState(108); // 01:48
  const [parentRideStage, setParentRideStage] = useState<
    'APPROACHING' | 'PICKED_UP' | 'DROPPED'
  >('APPROACHING');

  // Driver interactive state
  const [driverKids, setDriverKids] = useState(12);
  const [linkAccepted, setLinkAccepted] = useState(false);
  const [extraStopAdded, setExtraStopAdded] = useState(false);
  const [driverTripLive, setDriverTripLive] = useState(true);
  const [driverScanned, setDriverScanned] = useState(false);

  function triggerPhoneToast(msg: string) {
    setPhoneToast(msg);
  }

  useEffect(() => {
    if (!phoneToast) return;
    const t = window.setTimeout(() => setPhoneToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [phoneToast]);

  // Live ticking countdown on Parent Step 4
  useEffect(() => {
    if (!isParent || stepIndex !== 3 || parentRideStage !== 'APPROACHING') return;
    const interval = window.setInterval(() => {
      setCountdownSec((prev) => (prev <= 15 ? 108 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isParent, stepIndex, parentRideStage]);

  const mins = String(Math.floor(countdownSec / 60)).padStart(2, '0');
  const secs = String(countdownSec % 60).padStart(2, '0');

  const parentStops = [
    { name: 'Maple Residency Gate', time: '07:45 AM' },
    { name: 'Parkview Corner', time: '07:52 AM' },
    { name: 'School Campus Gate', time: '08:05 AM' },
  ];

  const driverStops = [
    '1. Maple Residency Gate (07:45 AM)',
    '2. Parkview Corner (07:52 AM)',
    '3. Lotus Apartments (07:58 AM)',
    ...(extraStopAdded ? ['4. Green Valley Gate (08:01 AM)'] : []),
    `${extraStopAdded ? '5' : '4'}. School Campus Gate (08:05 AM)`,
  ];

  const bottomTabs = isParent ? PARENT_TABS : DRIVER_TABS;

  return (
    <div className="relative mx-auto w-full max-w-[320px] select-none sm:max-w-[344px]">
      {/* Soft Ambient Glow Behind Phone */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-4 rounded-[3.2rem] opacity-60 blur-2xl transition-colors duration-500 ${
          isParent
            ? 'bg-gradient-to-br from-[#F3E8FF] via-[#E6FBF0] to-[#F3E8FF]'
            : 'bg-gradient-to-br from-[#E6FBF0] via-[#FEF3C7] to-[#E6FBF0]'
        }`}
      />

      {/* Interactive Try-It Pill above Phone */}
      <div className="relative mb-2.5 flex items-center justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#26043A]/15 bg-white px-3 py-1 text-[10px] font-extrabold text-[#26043A] shadow-sm">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
          Interactive App Preview · Tap inside phone to try
        </span>
      </div>

      {/* Physical Hardware Side Buttons */}
      <div
        aria-hidden="true"
        className="absolute -left-[4px] top-28 h-9 w-1 rounded-l bg-[#3B095B]"
      />
      <div
        aria-hidden="true"
        className="absolute -left-[4px] top-40 h-12 w-1 rounded-l bg-[#3B095B]"
      />
      <div
        aria-hidden="true"
        className="absolute -right-[4px] top-36 h-14 w-1 rounded-r bg-[#3B095B]"
      />

      {/* Realistic Smartphone Frame */}
      <div className="relative overflow-hidden rounded-[2.8rem] border-[8px] border-[#1A0329] bg-[#F8F9FB] shadow-[0_28px_70px_rgba(38,4,58,0.28)] ring-1 ring-white/20">
        {/* Top Status Bar & Dynamic Island */}
        <div className="relative flex items-center justify-between bg-[#1A0329] px-5 pb-2 pt-3 text-[10px] font-bold text-white">
          <span>07:42</span>
          <div className="flex h-4 w-24 items-center justify-end rounded-full bg-black px-2">
            <span className="h-2 w-2 rounded-full bg-indigo-950 ring-1 ring-indigo-500/40" />
          </div>
          <span className="flex items-center gap-1 text-[#6EE7B7]">
            <span>5G</span>
            <span className="inline-block h-2.5 w-4 rounded-[3px] border border-white/60 p-[1px]">
              <span className="block h-full w-3/4 rounded-[1px] bg-[#00C853]" />
            </span>
          </span>
        </div>

        {/* App Header inside Phone */}
        <div
          className={`relative px-4 pb-3.5 pt-3 text-white transition-colors duration-300 ${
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
                  Interactive Demo · Step 0{stepIndex + 1}/04
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[9px] font-extrabold text-white">
              {isParent ? '₹29/mo' : `+₹${driverKids * 11}/mo`}
            </span>
          </div>

          {/* In-Phone Floating Toast */}
          {phoneToast && (
            <div className="pointer-events-none absolute inset-x-3 -bottom-3 z-20 flex justify-center">
              <div className="rounded-full border border-emerald-300/60 bg-[#1A0329] px-3 py-1 text-[10px] font-bold text-[#6EE7B7] shadow-lg">
                {phoneToast}
              </div>
            </div>
          )}
        </div>

        {/* Interactive Phone Screen Body */}
        <div
          key={`${role}-${stepIndex}`}
          className="min-h-[345px] space-y-3 p-4 transition-all duration-300"
        >
          {/* PARENT SCREENS */}
          {isParent && stepIndex === 0 && (
            <div className="space-y-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Add Child Profile
              </p>
              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F3E8FF] text-sm font-black text-[#26043A]">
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
                <div className="mt-2.5 flex items-center justify-between rounded-xl bg-[#E6FBF0] px-3 py-2 text-[10px] font-bold text-[#059669]">
                  <span>Student ID Card</span>
                  <span className="font-mono">#KT-2041 ✓</span>
                </div>
              </div>

              {siblingAdded && (
                <div className="rounded-2xl border border-[#00C853]/40 bg-white p-3 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E6FBF0] text-xs font-black text-[#059669]">
                        DK
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-[#26043A]">
                          Diya Kumar
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Grade 2 · #KT-2042
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSiblingAdded(false);
                        triggerPhoneToast('Removed sibling preview');
                      }}
                      className="text-[10px] font-bold text-rose-500 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const next = !siblingAdded;
                  setSiblingAdded(next);
                  triggerPhoneToast(
                    next ? 'Sibling Diya added (+₹29/mo)' : 'Sibling removed',
                  );
                }}
                className="w-full rounded-2xl border border-dashed border-[#A855F7]/60 bg-[#FAF7FD] p-2.5 text-center text-[10px] font-bold text-[#26043A] transition hover:bg-[#F3E8FF] active:scale-[0.98]"
              >
                {siblingAdded
                  ? '✓ 2 Children Ready (₹58/mo total)'
                  : '+ Tap to Add Sibling (₹29/mo per child)'}
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerPhoneToast('Child profile saved ✓');
                  onSelectStep(1);
                }}
                className="w-full rounded-full bg-[#26043A] py-2.5 text-center text-[11px] font-extrabold text-white shadow-plum transition hover:bg-[#3B095B] active:scale-[0.98]"
              >
                Save Child Profile →
              </button>
            </div>
          )}

          {isParent && stepIndex === 1 && (
            <div className="space-y-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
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
                    Verified
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2.5 rounded-xl bg-[#E6FBF0] p-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#26043A] text-xs font-extrabold text-[#FACC15]">
                    🛺
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-[#26043A]">
                      Ramesh Kumar
                    </p>
                    <p className="text-[10px] font-semibold text-[#059669]">
                      Verified Auto · KA 01 AB 4821
                    </p>
                  </div>
                  {driverLinked && (
                    <span className="rounded-full bg-[#26043A] px-2 py-0.5 text-[9px] font-bold text-[#6EE7B7]">
                      Linked
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDriverLinked(true);
                  triggerPhoneToast('Linked to Ramesh Kumar ✓');
                  onSelectStep(2);
                }}
                className="w-full rounded-full bg-[#00C853] py-2.5 text-center text-[11px] font-extrabold text-white shadow-mint transition hover:bg-[#059669] active:scale-[0.98]"
              >
                {driverLinked
                  ? 'Linked ✓ Continue to Stops →'
                  : 'Tap to Link Once (No Daily Booking) →'}
              </button>
            </div>
          )}

          {isParent && stepIndex === 2 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Tap to Choose Stops
                </p>
                <span className="text-[9px] font-bold text-[#059669]">
                  Interactive
                </span>
              </div>
              <div className="space-y-2 rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-sm">
                {parentStops.map((stop, idx) => {
                  const isPickup = selectedPickupIdx === idx;
                  const isDrop = selectedDropIdx === idx;
                  const active = isPickup || isDrop;
                  return (
                    <button
                      key={stop.name}
                      type="button"
                      onClick={() => {
                        if (idx < 2) {
                          setSelectedPickupIdx(idx);
                          triggerPhoneToast(`Pickup set: ${stop.name}`);
                        } else {
                          setSelectedDropIdx(idx);
                          triggerPhoneToast(`Drop set: ${stop.name}`);
                        }
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[11px] transition active:scale-[0.98] ${
                        active
                          ? 'border border-[#00C853]/50 bg-[#E6FBF0] font-extrabold text-[#26043A]'
                          : 'border border-transparent bg-[#F8F9FB] font-medium text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      <div>
                        <p>{stop.name}</p>
                        <p className="text-[9px] text-slate-500">{stop.time}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                          isPickup
                            ? 'bg-[#00C853] text-white'
                            : isDrop
                              ? 'bg-[#26043A] text-white'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {isPickup ? 'Pickup ✓' : isDrop ? 'Drop ✓' : 'Select'}
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerPhoneToast('Daily stops saved ✓');
                  onSelectStep(3);
                }}
                className="w-full rounded-full bg-[#26043A] py-2.5 text-center text-[11px] font-extrabold text-white shadow-plum transition hover:bg-[#3B095B] active:scale-[0.98]"
              >
                Save Daily Stops →
              </button>
            </div>
          )}

          {isParent && stepIndex === 3 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-2xl bg-amber-100 px-3.5 py-2.5 text-amber-950">
                <div>
                  <p className="text-[9px] font-bold uppercase">
                    {parentRideStage === 'APPROACHING'
                      ? 'Approaching Stop'
                      : parentRideStage === 'PICKED_UP'
                        ? 'Child Onboard'
                        : 'Dropped Safely'}
                  </p>
                  <p className="text-xs font-extrabold">
                    {parentRideStage === 'DROPPED'
                      ? parentStops[selectedDropIdx].name
                      : parentStops[selectedPickupIdx].name}
                  </p>
                </div>
                <span className="rounded-xl bg-white px-2.5 py-1 font-mono text-sm font-black text-[#26043A] shadow-sm">
                  {parentRideStage === 'APPROACHING'
                    ? `${mins}:${secs}`
                    : parentRideStage === 'PICKED_UP'
                      ? 'LIVE'
                      : 'DONE'}
                </span>
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-sm">
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="inline-flex items-center gap-1 text-[#059669]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#00C853]" />
                    LIVE GPS ACTIVE
                  </span>
                  <span className="rounded-full bg-[#26043A] px-2.5 py-0.5 font-mono text-[#00C853]">
                    {parentRideStage === 'DROPPED' ? '0 km/h' : '32 km/h'}
                  </span>
                </div>

                {/* Live route progress */}
                <div className="mt-3 flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#00C853]" />
                  <div
                    className={`h-1.5 rounded-full bg-[#00C853] transition-all duration-500 ${
                      parentRideStage === 'APPROACHING'
                        ? 'w-1/3'
                        : parentRideStage === 'PICKED_UP'
                          ? 'w-2/3'
                          : 'flex-1'
                    }`}
                  />
                  <span className="text-sm">🛺</span>
                  {parentRideStage !== 'DROPPED' && (
                    <div className="h-1.5 flex-1 rounded-full bg-[#E5E7EB]" />
                  )}
                  <span className="h-2.5 w-2.5 rounded-full bg-[#26043A]" />
                </div>

                <div className="mt-3 rounded-xl bg-[#E6FBF0] px-3 py-2 text-[10px] font-extrabold text-[#059669]">
                  {parentRideStage === 'APPROACHING'
                    ? '⏳ Auto 400m away · Ready for Student ID Scan'
                    : parentRideStage === 'PICKED_UP'
                      ? '✓ Student ID #KT-2041 Scanned · Picked Up'
                      : '✓ Dropped at School Gate · GPS Stopped'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next =
                      parentRideStage === 'APPROACHING'
                        ? 'PICKED_UP'
                        : parentRideStage === 'PICKED_UP'
                          ? 'DROPPED'
                          : 'APPROACHING';
                    setParentRideStage(next);
                    triggerPhoneToast(
                      next === 'PICKED_UP'
                        ? 'Picked up · Alert sent!'
                        : next === 'DROPPED'
                          ? 'Safe drop confirmed ✓'
                          : 'Restarted live trip preview',
                    );
                  }}
                  className="rounded-full bg-[#00C853] py-2 text-[10px] font-extrabold text-white shadow-mint transition hover:bg-[#059669] active:scale-[0.98]"
                >
                  {parentRideStage === 'APPROACHING'
                    ? 'Simulate Pickup ✓'
                    : parentRideStage === 'PICKED_UP'
                      ? 'Simulate Drop ✓'
                      : 'Replay Ride ↻'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerPhoneToast('Calling Driver Ramesh (+91 98765...)')
                  }
                  className="rounded-full border border-[#26043A]/20 bg-white py-2 text-[10px] font-extrabold text-[#26043A] transition hover:bg-[#F3E8FF] active:scale-[0.98]"
                >
                  📞 Call Driver
                </button>
              </div>
            </div>
          )}

          {/* DRIVER SCREENS */}
          {!isParent && stepIndex === 0 && (
            <div className="space-y-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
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
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-extrabold uppercase text-[#059669]">
                    Monthly Driver Bonus
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const next = driverKids >= 20 ? 8 : driverKids + 4;
                      setDriverKids(next);
                      triggerPhoneToast(
                        `${next} kids = ₹${next * 11}/mo UPI reward`,
                      );
                    }}
                    className="rounded-full bg-white px-2 py-0.5 text-[9px] font-extrabold text-[#26043A] shadow-sm hover:bg-slate-50"
                  >
                    {driverKids} kids ↻
                  </button>
                </div>
                <p className="mt-1 text-lg font-black text-[#26043A]">
                  ₹{driverKids * 11} / month
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-slate-600">
                  ₹11/child/month direct UPI reward + 100% auto fare
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerPhoneToast('Driver account activated (₹0) ✓');
                  onSelectStep(1);
                }}
                className="w-full rounded-full bg-[#00C853] py-2.5 text-center text-[11px] font-extrabold text-white shadow-mint transition hover:bg-[#059669] active:scale-[0.98]"
              >
                Activate Driver Account (₹0) →
              </button>
            </div>
          )}

          {!isParent && stepIndex === 1 && (
            <div className="space-y-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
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
                  <button
                    type="button"
                    onClick={() => {
                      setLinkAccepted(true);
                      triggerPhoneToast('Aarav linked to your route ✓');
                      onSelectStep(2);
                    }}
                    className="rounded-full bg-[#00C853] py-2 text-center text-[10px] font-extrabold text-white transition hover:bg-[#059669] active:scale-[0.98]"
                  >
                    {linkAccepted ? 'Accepted ✓' : 'Accept Once ✓'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLinkAccepted(false);
                      triggerPhoneToast('Request dismissed');
                    }}
                    className="rounded-full bg-slate-100 py-2 text-center text-[10px] font-bold text-slate-600 transition hover:bg-slate-200 active:scale-[0.98]"
                  >
                    Decline
                  </button>
                </div>
              </div>
              <p className="text-center text-[10px] font-semibold text-slate-500">
                No daily ride requests after accepting once!
              </p>
            </div>
          )}

          {!isParent && stepIndex === 2 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Build Daily Route Stops
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const next = !extraStopAdded;
                    setExtraStopAdded(next);
                    triggerPhoneToast(
                      next ? 'Added Green Valley stop' : 'Removed extra stop',
                    );
                  }}
                  className="text-[10px] font-extrabold text-[#059669] hover:underline"
                >
                  {extraStopAdded ? '− Remove Stop' : '+ Add Stop'}
                </button>
              </div>
              <div className="space-y-1.5 rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-sm">
                {driverStops.map((stop) => (
                  <div
                    key={stop}
                    className="flex items-center gap-2 rounded-xl bg-[#FAF7FD] px-3 py-2 text-[10px] font-bold text-[#26043A]"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#00C853]" />
                    <span className="truncate">{stop}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerPhoneToast('Daily route published ✓');
                  onSelectStep(3);
                }}
                className="w-full rounded-full bg-[#26043A] py-2.5 text-center text-[11px] font-extrabold text-white shadow-plum transition hover:bg-[#3B095B] active:scale-[0.98]"
              >
                Publish Daily Route →
              </button>
            </div>
          )}

          {!isParent && stepIndex === 3 && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#26043A] p-3.5 text-white">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-[#6EE7B7]">
                    {driverTripLive ? '● MORNING RIDE LIVE' : '○ TRIP PAUSED'}
                  </span>
                  <span className="font-mono font-bold">
                    {driverTripLive ? '32 km/h' : '0 km/h'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-extrabold">
                  Next: Maple Residency Gate
                </p>
                <p className="text-[10px] text-purple-200">
                  Parents auto-notified · 2-min countdown active
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !driverScanned;
                  setDriverScanned(next);
                  triggerPhoneToast(
                    next
                      ? 'ID #KT-2041 Scanned · Parent Notified ✓'
                      : 'Reset scanner',
                  );
                }}
                className={`w-full rounded-2xl border-2 border-dashed p-3.5 text-center transition active:scale-[0.98] ${
                  driverScanned
                    ? 'border-[#00C853] bg-[#E6FBF0]'
                    : 'border-[#26043A]/35 bg-white hover:bg-[#FAF7FD]'
                }`}
              >
                <p className="text-xs font-extrabold text-[#26043A]">
                  {driverScanned
                    ? '✓ Aarav (#KT-2041) Picked Up'
                    : '📷 Tap to Scan Student ID Card'}
                </p>
                <p className="mt-1 text-[10px] font-semibold text-[#059669]">
                  {driverScanned
                    ? 'Parent Priya notified with GPS & time'
                    : 'Instant parent alert on pickup & drop'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !driverTripLive;
                  setDriverTripLive(next);
                  triggerPhoneToast(
                    next ? 'GPS broadcasting resumed' : 'Trip ended · GPS stopped',
                  );
                }}
                className={`w-full rounded-full py-2 text-[10px] font-extrabold text-white transition active:scale-[0.98] ${
                  driverTripLive
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#00C853] hover:bg-[#059669]'
                }`}
              >
                {driverTripLive ? 'End Morning Trip' : 'Start Morning Trip ▶'}
              </button>
            </div>
          )}
        </div>

        {/* Real Clickable Mobile Bottom Navigation Bar inside Phone */}
        <div className="border-t border-[#E5E7EB] bg-white px-2 pb-2 pt-1.5">
          <div className="grid grid-cols-4 gap-1">
            {bottomTabs.map((tab, idx) => {
              const active = stepIndex === idx;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  className={`flex flex-col items-center justify-center rounded-xl py-1.5 transition ${
                    active
                      ? isParent
                        ? 'bg-[#F3E8FF] text-[#26043A]'
                        : 'bg-[#E6FBF0] text-[#059669]'
                      : 'text-slate-400 hover:bg-slate-50 hover:text-slate-700'
                  }`}
                >
                  <span className="text-sm leading-none">{tab.icon}</span>
                  <span className="mt-1 text-[9px] font-extrabold">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
          {/* Smartphone Home Indicator Bar */}
          <div className="mx-auto mt-2 h-1 w-24 rounded-full bg-slate-300" />
        </div>
      </div>
    </div>
  );
}
