'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { AuthError, passwordIssues, resendConfirmation, sendReset, signIn, signInWithGoogle, signUp, useSession } from '@/lib/auth';
import { track } from '@/lib/analytics';

type Mode = 'login' | 'signup' | 'forgot';

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

const COPY: Record<Mode, { eyebrow: string; title: string; text: string; cta: string }> = {
  login: { eyebrow: 'Welcome back', title: 'Sign in', text: 'Pick up your match log and saved picks on any device.', cta: 'Sign in' },
  signup: { eyebrow: 'Join Valorix', title: 'Create account', text: 'Save your matches, your main agent and your rank in one place.', cta: 'Create account' },
  forgot: { eyebrow: 'Account help', title: 'Reset password', text: 'Enter your email and we will send you a secure reset link.', cta: 'Send reset link' },
};

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { session, ready } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [next, setNext] = useState('/account');
  const [pending, setPending] = useState('');
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function resend() {
    if (!pending || cooldown) return;
    setError('');
    try {
      await resendConfirmation(pending);
      setNotice(`Sent a new confirmation link to ${pending}. Check your inbox and spam folder.`);
      setCooldown(60);
    } catch (cause) {
      setError(cause instanceof AuthError ? cause.message : 'Could not send the email. Try again.');
    }
  }
  const copy = COPY[mode];
  const issues = passwordIssues(password);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('next');
    if (value && value.startsWith('/') && !value.startsWith('//')) setNext(value);
  }, []);
  useEffect(() => {
    if (ready && session && mode !== 'forgot') router.replace(next);
  }, [ready, session, mode, next, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    setError('');
    setNotice('');
    if (mode === 'signup' && issues.length) {
      setError(`Your password needs ${issues.join(', ')}.`);
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        try {
          await signIn(email, password);
          track('login', { method: 'email' });
        } catch (cause) {
          if (cause instanceof AuthError && /confirm your email/i.test(cause.message)) setPending(email);
          throw cause;
        }
        router.replace(next);
      } else if (mode === 'signup') {
        const ready = await signUp(email, password, String(data.get('name') ?? '').trim().slice(0, 32));
        track('sign_up', { method: 'email' });
        if (ready) router.replace(next);
        else {
          setPending(email);
          setCooldown(60);
          setNotice(`We sent a confirmation link to ${email}. Open it to finish creating your account.`);
        }
      } else {
        await sendReset(email);
        setNotice(`If an account exists for ${email}, a reset link is on its way.`);
      }
    } catch (cause) {
      setError(cause instanceof AuthError ? cause.message : 'Could not reach the server. Check your connection.');
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError('');
    try {
      await signInWithGoogle(next);
    } catch (cause) {
      setError(cause instanceof AuthError ? cause.message : 'Google sign-in could not start.');
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl overflow-hidden border border-white/[0.08] bg-[#0c0f15] md:grid-cols-[1fr_1.05fr]">
      <aside className="relative hidden min-h-[560px] overflow-hidden bg-[radial-gradient(120%_80%_at_0%_100%,rgba(255,70,85,0.35),transparent_60%),#10141c] p-10 md:block">
        <div className="grid-bg drift absolute -inset-14 opacity-60" aria-hidden="true" />
        <div className="relative">
          <span className="eyebrow">Valorix account</span>
          <p className="display mt-5 text-6xl text-[#f3f1ec]">Your game,<br />saved.</p>
          <ul className="stagger mt-8 space-y-4 text-sm text-[#a9b1bd]">
            {['Match log synced across your phone and laptop', 'Win rate, K/D and form at a glance', 'Your main agent and rank on your profile', 'Protected sign-in, your data stays yours'].map((item) => (
              <li key={item} className="flex gap-3">
                <span className="mt-1.5 size-2 rotate-45 bg-[#ff4655]" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <section className="stagger p-6 sm:p-10">
        <span className="eyebrow">{copy.eyebrow}</span>
        <h1 className="display mt-3 text-5xl text-[#f3f1ec] sm:text-6xl">{copy.title}</h1>
        <p className="mt-3 text-sm leading-6 text-[#8f98a5]">{copy.text}</p>

        {mode !== 'forgot' && (
          <>
            <button type="button" onClick={google} className="mt-7 flex h-12 w-full cursor-pointer items-center gel justify-center gap-3 rounded-full border border-white/15 bg-white text-sm font-semibold text-[#111] transition hover:bg-[#ece8e1]">
              <GoogleMark /> Continue with Google
            </button>
            <div className="my-6 flex items-center gap-3 text-[11px] font-bold tracking-[0.2em] text-[#8b94a1] uppercase">
              <span className="h-px flex-1 bg-white/10" /> or with email <span className="h-px flex-1 bg-white/10" />
            </div>
          </>
        )}

        <form onSubmit={submit} className={`space-y-4 ${mode === 'forgot' ? 'mt-7' : ''}`} noValidate={false}>
          {mode === 'signup' && (
            <label className="block text-[11px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase">
              Player name
              <input name="name" className="field mt-2" autoComplete="nickname" maxLength={32} required placeholder="What should we call you?" />
            </label>
          )}
          <label className="block text-[11px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase">
            Email
            <input name="email" type="email" className="field mt-2" autoComplete="email" required placeholder="you@example.com" />
          </label>
          {mode !== 'forgot' && (
            <label className="block text-[11px] font-bold tracking-[0.16em] text-[#8b94a1] uppercase">
              <span className="flex items-center justify-between">
                Password
                {mode === 'login' && (
                  <Link href="/forgot-password" className="tracking-normal text-[#ff6b77] normal-case hover:underline">
                    Forgot password?
                  </Link>
                )}
              </span>
              <span className="relative mt-2 block">
                <input
                  name="password"
                  type={show ? 'text' : 'password'}
                  className="field pr-16"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                  minLength={mode === 'signup' ? 8 : 1}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-3 cursor-pointer text-xs font-semibold tracking-normal text-[#a9b1bd] normal-case hover:text-white" aria-label={show ? 'Hide password' : 'Show password'}>
                  {show ? 'Hide' : 'Show'}
                </button>
              </span>
              {mode === 'signup' && (
                <span className="mt-2 flex gap-1.5" aria-hidden="true">
                  {[0, 1, 2].map((step) => (
                    <span key={step} className={`role-fill h-1 flex-1 ${3 - issues.length > step ? (issues.length ? 'bg-[#f6b545]' : 'bg-[#3fd8b5]') : 'bg-white/10'}`} />
                  ))}
                </span>
              )}
              {mode === 'signup' && password && issues.length > 0 && (
                <span className="mt-2 block text-xs font-normal tracking-normal text-[#8f98a5] normal-case">Add {issues.join(', ')}.</span>
              )}
            </label>
          )}
          {error && <p role="alert" className="rise border-l-2 border-[#ff4655] bg-[#ff4655]/10 px-3 py-2 text-sm text-[#ffb3ba]">{error}</p>}
          {notice && <p role="status" className="rise border-l-2 border-[#3fd8b5] bg-[#3fd8b5]/10 px-3 py-2 text-sm text-[#b5f5e5]">{notice}</p>}
          {pending && mode !== 'forgot' && (
            <button type="button" onClick={resend} disabled={cooldown > 0} className="btn btn-ghost w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50">
              {cooldown > 0 ? `Resend confirmation email in ${cooldown}s` : 'Resend confirmation email'}
            </button>
          )}
          <button disabled={busy} className="btn btn-primary w-full cursor-pointer disabled:opacity-60" type="submit">
            {busy ? 'Please wait…' : copy.cta}
          </button>
          {mode === 'signup' && (
            <p className="text-xs leading-5 text-[#8f98a5]">
              By creating an account, you agree to the{' '}
              <Link className="font-semibold text-[#c7ced7] underline underline-offset-2 hover:text-white" href="/terms">Terms of service</Link> and{' '}
              <Link className="font-semibold text-[#c7ced7] underline underline-offset-2 hover:text-white" href="/privacy">Privacy policy</Link>.
            </p>
          )}
        </form>

        <p className="mt-6 text-sm text-[#8f98a5]">
          {mode === 'login' && <>New here? <Link className="font-semibold text-[#ff6b77] hover:underline" href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></>}
          {mode === 'signup' && <>Already have an account? <Link className="font-semibold text-[#ff6b77] hover:underline" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></>}
          {mode === 'forgot' && <>Remembered it? <Link className="font-semibold text-[#ff6b77] hover:underline" href="/login">Back to sign in</Link></>}
        </p>
      </section>
    </div>
  );
}
