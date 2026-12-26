'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { AuthError, completeRedirect, passwordIssues, updatePassword } from '@/lib/auth';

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

  return (
    <div className="panel mx-auto w-full max-w-md p-8 text-center">
      {state === 'working' && <p className="display text-4xl text-[#f3f1ec]">Signing you in…</p>}
      {state === 'error' && (
        <>
          <p className="display text-4xl text-[#f3f1ec]">That link did not work</p>
          <p className="mt-3 text-sm text-[#8f98a5]">{message}</p>
          <Link href="/login" className="btn btn-primary mt-6">Back to sign in</Link>
        </>
      )}
      {state === 'reset' && (
        <form onSubmit={save} className="text-left">
          <p className="display text-4xl text-[#f3f1ec]">Choose a new password</p>
          <input type="password" autoComplete="new-password" className="field mt-6" value={password} onChange={(e) => setPassword(e.target.value)} aria-label="New password" minLength={8} maxLength={72} required />
          {message && <p role="alert" className="mt-3 text-sm text-[#ffb3ba]">{message}</p>}
          <button className="btn btn-primary mt-5 w-full cursor-pointer" type="submit">Save password</button>
        </form>
      )}
      {state === 'done' && <p className="display text-4xl text-[#3fd8b5]">Password updated</p>}
    </div>
  );
}
