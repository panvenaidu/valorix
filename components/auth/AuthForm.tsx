'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { AuthError, passwordIssues, resendConfirmation, sendReset, signIn, signInWithGoogle, signUp, useSession } from '@/lib/auth';
import { track } from '@/lib/analytics';
import { Field, Notice } from '@/components/ui/Form';
import { AuthStage } from './AuthStage';
import styles from './auth.module.css';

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

const COPY = {
  login: { agent: 'jett', title: 'Sign in', text: 'Pick up your match log and saved picks on any device.', cta: 'Sign in' },
  signup: { agent: 'reyna', title: 'Create account', text: 'Save your matches, your main agent and your rank in one place.', cta: 'Create account' },
  forgot: { agent: 'cypher', title: 'Reset password', text: 'Enter your email and we will send you a secure reset link.', cta: 'Send reset link' },
} as const;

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

  const waiting = mode === 'signup' && Boolean(pending);
  const messages = (
    <>
      {error && <Notice tone="bad">{error}</Notice>}
      {notice && <Notice tone="good">{notice}</Notice>}
      {pending && mode !== 'forgot' && (
        <button type="button" onClick={resend} disabled={cooldown > 0} className={`btn btn-ghost ${styles.wide}`}>
          {cooldown > 0 ? `Resend confirmation email in ${cooldown}s` : 'Resend confirmation email'}
        </button>
      )}
    </>
  );

  return (
    <AuthStage agent={copy.agent}>
      {waiting && (
        <div className={styles.sent}>
          <span className={styles.mail} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2.5" y="5" width="19" height="14" rx="3" />
              <path d="m3.5 7 8.5 6.2L20.5 7" />
            </svg>
          </span>
          <h1 className="t-head">Check your email</h1>
          {messages}
          <p className={styles.foot}>
            Wrong address?{' '}
            <button
              type="button"
              onClick={() => {
                setPending('');
                setNotice('');
                setError('');
              }}
            >
              Use a different email
            </button>
          </p>
        </div>
      )}

      {/* Kept in the page while waiting, so what was typed is still there on the way back. */}
      <div hidden={waiting}>
        {!waiting && (
          <>
            <h1 className="t-head">{copy.title}</h1>
            <p className={`t-body ${styles.text}`}>{copy.text}</p>
          </>
        )}

        {mode !== 'forgot' && (
          <>
            <button type="button" onClick={google} className={styles.google}>
              <GoogleMark /> Continue with Google
            </button>
            <p className={styles.or}>or with email</p>
          </>
        )}

        <form onSubmit={submit} className={`${styles.form} ${mode === 'forgot' ? styles.first : ''}`}>
          {mode === 'signup' && (
            <Field id="auth-name" label="Player name">
              <input id="auth-name" name="name" className="field" autoComplete="nickname" maxLength={32} required placeholder="What should we call you?" />
            </Field>
          )}
          <Field id="auth-email" label="Email">
            <input id="auth-email" name="email" type="email" className="field" autoComplete="email" required placeholder="you@example.com" />
          </Field>
          {mode !== 'forgot' && (
            <Field
              id="auth-password"
              label="Password"
              action={mode === 'login' && <Link href="/forgot-password">Forgot password?</Link>}
              hint={mode === 'signup' && password && issues.length > 0 ? `Add ${issues.join(', ')}.` : undefined}
            >
              <div className={styles.password}>
                <input
                  id="auth-password"
                  name="password"
                  type={show ? 'text' : 'password'}
                  className="field pr-16"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  aria-describedby={mode === 'signup' && password && issues.length > 0 ? 'auth-password-hint' : undefined}
                  required
                  minLength={mode === 'signup' ? 8 : 1}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                  {show ? 'Hide' : 'Show'}
                </button>
              </div>
              {mode === 'signup' && (
                <div className={styles.meter} data-level={3 - issues.length} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
              )}
            </Field>
          )}
          {!waiting && messages}
          <button disabled={busy} className={`btn btn-primary ${styles.wide}`} type="submit">
            {busy ? 'Please wait…' : copy.cta}
          </button>
          {mode === 'signup' && (
            <p className={styles.small}>
              By creating an account, you agree to the <Link href="/terms">Terms of service</Link> and <Link href="/privacy">Privacy policy</Link>.
            </p>
          )}
        </form>

        <p className={styles.foot}>
          {mode === 'login' && <>New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></>}
          {mode === 'signup' && <>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link></>}
          {mode === 'forgot' && <>Remembered it? <Link href="/login">Back to sign in</Link></>}
        </p>
      </div>
    </AuthStage>
  );
}
