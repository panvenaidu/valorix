'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { AuthError, completeRedirect, passwordIssues, updatePassword } from '@/lib/auth';
import { Field, Notice } from '@/components/ui/Form';
import { StatusScreen } from '@/components/ui/StatusScreen';
import { AuthStage } from './AuthStage';
import styles from './auth.module.css';

export function AuthRedirect({ reset = false }: { reset?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<'working' | 'error' | 'reset' | 'done'>('working');
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const issues = passwordIssues(password);

  useEffect(() => {
    completeRedirect()
      .then((next) => {
        if (reset) setState('reset');
        else router.replace(next);
      })
      .catch((cause) => {
        setState('error');
        setMessage(cause instanceof AuthError ? cause.message : 'Sign-in could not finish.');
      });
  }, [reset, router]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (issues.length) {
      setMessage(`Your password needs ${issues.join(', ')}.`);
      return;
    }
    try {
      await updatePassword(password);
      setState('done');
      setTimeout(() => router.replace('/account'), 1200);
    } catch (cause) {
      setMessage(cause instanceof AuthError ? cause.message : 'Could not save the new password.');
    }
  }

  if (state === 'working') return <StatusScreen busy title="Signing you in…" />;
  if (state === 'done') return <StatusScreen title="Password updated" />;
  if (state === 'error')
    return (
      <StatusScreen title="That link did not work" text={message}>
        <Link href="/login" className="btn btn-primary">Back to sign in</Link>
      </StatusScreen>
    );
  return (
    <AuthStage agent="cypher">
      <h1 className="t-head">Choose a new password</h1>
      <form onSubmit={save} className={`${styles.form} ${styles.first}`}>
        <Field id="new-password" label="New password" hint="At least 8 characters, with a letter and a number.">
          <input id="new-password" type="password" autoComplete="new-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="new-password-hint" minLength={8} maxLength={72} required />
        </Field>
        {message && <Notice tone="bad">{message}</Notice>}
        <button className={`btn btn-primary ${styles.wide}`} type="submit">Save password</button>
      </form>
    </AuthStage>
  );
}
