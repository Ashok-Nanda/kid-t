'use client';

import React, { FormEvent, useEffect, useRef, useState } from 'react';
import { type PanelKind } from '@kid-t/shared';
import { adminApi } from '@/lib/api-client';
import { ShieldIcon } from '@/components/Icons';
import { RequiredStar } from '@/components/common';
import { usePanel } from '../context/PanelContext';

export function AuthScreen() {
  const {
    activePanel,
    twoFactorChallengeToken,
    clearTwoFactorChallenge,
    processAuthResult,
    applyAuthenticatedSession,
    loading,
    setLoading,
    error,
    setError,
  } = usePanel();

  const [authMode, setAuthMode] = useState<'otp' | 'password'>('otp');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [isNewStaffUser, setIsNewStaffUser] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const rawGoogleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
  const googleClientId =
    rawGoogleClientId &&
    !rawGoogleClientId.startsWith('your-') &&
    !rawGoogleClientId.startsWith('YOUR_')
      ? rawGoogleClientId
      : '';

  const requestedAuthRole =
    activePanel === 'support' ? 'SUPPORT_AGENT' : 'ORG_ADMIN';

  useEffect(() => {
    if (!googleClientId || twoFactorChallengeToken) return;
    let cancelled = false;

    const initGoogleButton = () => {
      if (cancelled || !googleBtnRef.current) return;
      const g = (window as unknown as {
        google?: {
          accounts?: {
            id?: {
              initialize: (opts: {
                client_id: string;
                callback: (resp: { credential?: string }) => void;
              }) => void;
              renderButton: (
                el: HTMLElement,
                opts: Record<string, unknown>,
              ) => void;
            };
          };
        };
      }).google;
      if (!g?.accounts?.id) return;
      g.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (resp) => {
          if (!resp.credential) return;
          setLoading(true);
          setError(null);
          try {
            const auth = await adminApi.loginWithGoogle(
              { idToken: resp.credential },
              requestedAuthRole,
            );
            await processAuthResult(auth);
          } catch (err) {
            setError(
              err instanceof Error ? err.message : 'Google sign-in failed.',
            );
          } finally {
            setLoading(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      g.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text: 'continue_with',
        width: 360,
      });
    };

    const existing = document.getElementById('kidt-gsi-script');
    if (existing) {
      if (
        (window as unknown as { google?: { accounts?: { id?: unknown } } })
          .google?.accounts?.id
      ) {
        initGoogleButton();
        return () => {
          cancelled = true;
        };
      }
      existing.addEventListener('load', initGoogleButton);
      return () => {
        cancelled = true;
        existing.removeEventListener('load', initGoogleButton);
      };
    }

    const script = document.createElement('script');
    script.id = 'kidt-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogleButton;
    document.head.appendChild(script);
    return () => {
      cancelled = true;
    };
  }, [googleClientId, twoFactorChallengeToken, requestedAuthRole]);

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const normalized = phone.replace(/\D/g, '').slice(-10);
      if (normalized.length < 10) {
        throw new Error('Enter a valid 10-digit mobile number.');
      }
      const res = await adminApi.sendOtp(`+91${normalized}`, requestedAuthRole);
      setIsNewStaffUser(res.isNewUser);
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const normalized = phone.replace(/\D/g, '').slice(-10);
      const auth = await adminApi.verifyOtp(
        `+91${normalized}`,
        otp.trim(),
        requestedAuthRole,
      );
      await processAuthResult(auth);
      setOtp('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordSignIn(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const auth = await adminApi.login(email.trim(), password);
      await processAuthResult(auth);
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Enter a valid Google email address.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const auth = await adminApi.loginWithGoogle(trimmed, requestedAuthRole);
      await processAuthResult(auth);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyTwoFactorLogin(e: FormEvent) {
    e.preventDefault();
    if (!twoFactorChallengeToken) return;
    setLoading(true);
    setError(null);
    try {
      const auth = await adminApi.completeTwoFactorChallenge(
        twoFactorChallengeToken,
        twoFactorCode.trim(),
      );
      await applyAuthenticatedSession(
        auth.accessToken,
        auth.user.displayName,
        auth.refreshToken,
      );
      setTwoFactorCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid 2FA code.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FB] p-6">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-card-hover">
        <div
          className={`px-6 py-6 text-white ${
            activePanel === 'support' ? 'bg-[#064E3B]' : 'bg-[#26043A]'
          }`}
        >
          <div className="flex items-center gap-3">
            <img
              src="/kid-t-icon.png"
              alt="Kid T icon"
              className="h-10 w-10 rounded-xl bg-white/10 object-contain p-1 shadow-sm"
            />
            <div>
              <h1 className="text-lg font-bold tracking-tight">Kid T</h1>
              <p className="text-xs text-[#E6FBF0]/90">
                Operations &amp; Safety Panel
              </p>
            </div>
          </div>
        </div>

        <div className="p-6">
          {twoFactorChallengeToken ? (
            <form onSubmit={handleVerifyTwoFactorLogin} className="space-y-4">
              <div className="flex items-center gap-2 text-[#26043A]">
                <ShieldIcon className="h-5 w-5 text-[#059669]" />
                <h2 className="text-base font-bold">Two-Factor Authentication</h2>
              </div>
              <p className="text-xs text-slate-500">
                Enter the 6-digit code from your authenticator app or a single-use backup
                recovery code.
              </p>
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Verification Code
                <RequiredStar />
              </label>
              <input
                type="text"
                required
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                placeholder="6-digit TOTP or XXXX-XXXX"
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 font-mono text-sm text-slate-800 focus:border-[#26043A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#26043A] py-2.5 text-sm font-semibold text-white shadow-plum hover:bg-[#380954] disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify & Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearTwoFactorChallenge();
                  setTwoFactorCode('');
                }}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-[#26043A]"
              >
                Back to sign in
              </button>
            </form>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#26043A]">Staff Sign In</h2>
                <button
                  type="button"
                  onClick={() =>
                    setAuthMode((m) => (m === 'otp' ? 'password' : 'otp'))
                  }
                  className="text-[11px] font-semibold text-[#059669] hover:underline"
                >
                  {authMode === 'otp' ? 'Use Email & Password' : 'Use Mobile OTP'}
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Modules and permissions adapt automatically to your authenticated role.
              </p>

              {error && (
                <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}

              {authMode === 'otp' ? (
                <form
                  onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
                  className="mt-5 space-y-4"
                >
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Mobile Number
                      <RequiredStar />
                    </label>
                    <div className="flex items-center rounded-xl border border-[#E5E7EB] px-3 py-2 focus-within:border-[#26043A]">
                      <span className="mr-2 text-sm font-semibold text-slate-500">
                        +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        disabled={otpSent}
                        value={phone}
                        onChange={(e) =>
                          setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        placeholder="Enter 10-digit mobile number"
                        className="w-full text-sm text-slate-800 focus:outline-none disabled:opacity-60"
                      />
                    </div>
                  </div>
                  {otpSent && (
                    <div>
                      <div className="mb-2 rounded-lg bg-[#F5EFFB] px-3 py-1.5 text-[11px] font-semibold text-[#26043A]">
                        {isNewStaffUser
                          ? `New number — account will be created as ${requestedAuthRole}.`
                          : 'Enter the 6-digit OTP sent to your mobile.'}
                      </div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        6-digit OTP
                        <RequiredStar />
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        placeholder="Enter OTP"
                        className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#26043A] focus:outline-none"
                      />
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-full bg-[#26043A] py-2.5 text-sm font-semibold text-white shadow-plum transition hover:bg-[#380954] disabled:opacity-50"
                  >
                    {loading
                      ? 'Please wait...'
                      : otpSent
                        ? 'Verify OTP & Continue'
                        : 'Send OTP'}
                  </button>
                  {otpSent && (
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtp('');
                      }}
                      className="w-full text-center text-xs font-semibold text-slate-500 hover:text-[#26043A]"
                    >
                      Change mobile number
                    </button>
                  )}
                </form>
              ) : (
                <form onSubmit={handlePasswordSignIn} className="mt-5 space-y-3.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Staff Email
                      <RequiredStar />
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@kidt-auto.example"
                      className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs text-slate-800 focus:border-[#26043A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Password
                      <RequiredStar />
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs text-slate-800 focus:border-[#26043A] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-full bg-[#26043A] py-2.5 text-sm font-semibold text-white shadow-plum transition hover:bg-[#380954] disabled:opacity-50"
                  >
                    {loading ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>
              )}

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-bold text-slate-400">OR</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="space-y-3">
                {googleClientId ? (
                  <div
                    ref={googleBtnRef}
                    className="flex min-h-[44px] w-full items-center justify-center"
                  />
                ) : (
                  <>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your Google email (dev mode)"
                      className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-xs text-slate-700 focus:border-[#26043A] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleGoogleSignIn}
                      className="flex w-full items-center justify-center gap-2.5 rounded-full border border-[#E5E7EB] bg-white py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      <svg
                        className="h-4 w-4 shrink-0"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.29A7.19 7.19 0 0 1 4.9 12c0-.79.14-1.57.38-2.29V6.6H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.4l4.01-3.11z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4.01 3.11c.95-2.84 3.6-4.95 6.72-4.95z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
