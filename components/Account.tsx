'use client';
import { useEffect, useRef, useState } from 'react';
import { getSession, signIn, signOut, type SessionUser } from '@/lib/auth-client';
import { useProgress } from './ProgressProvider';
import * as store from '@/lib/store/db';

export function useSessionUser() {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);
  useEffect(() => {
    getSession().then(setUser);
  }, []);
  return user;
}

function GoogleButton() {
  const devLogin = process.env.NEXT_PUBLIC_DEV_LOGIN === '1';
  return (
    <div className="btn-row">
      <button type="button" className="btn" onClick={() => signIn('google')} data-testid="google-signin">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
        Sign in with Google
      </button>
      {devLogin ? (
        <button type="button" className="btn small" onClick={() => signIn('dev')} data-testid="dev-signin">
          Dev sign-in
        </button>
      ) : null}
    </div>
  );
}

function useAccountActions() {
  const { data, requestSync, wipeDevice } = useProgress();
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `poker-training-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const deleteAccount = async () => {
    if (!confirm('Delete your account and every bit of progress stored for it, on the server and on this device? This cannot be undone.')) return;
    const r = await fetch('/api/account', { method: 'DELETE', credentials: 'same-origin' });
    if (!r.ok) {
      alert('Could not delete the account. Check your connection and try again.');
      return;
    }
    await wipeDevice();
    await signOut();
  };
  const doSignOut = async () => {
    // push what is waiting first, and let that sync finish before anything is cleared
    await requestSync('signout');
    // that may have joined a sync that started before the latest writes: one more pass picks them up
    if ((await store.outboxCount().catch(() => 0)) > 0) await requestSync('signout');
    // progress is on the server; clear this device so the next person starts clean
    if ((await store.outboxCount().catch(() => 0)) > 0 && !confirm('Some progress has not synced yet and will be lost from this device. Sign out anyway?')) return;
    await wipeDevice();
    await signOut();
  };
  return { exportJson, deleteAccount, doSignOut };
}

export function AccountRow() {
  const user = useSessionUser();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { exportJson, deleteAccount, doSignOut } = useAccountActions();
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);
  if (user === undefined) return <div className="account" style={{ minHeight: 57 }} />;
  if (!user)
    return (
      <div className="account" style={{ padding: 'var(--s2) var(--s4)' }}>
        <GoogleButton />
      </div>
    );
  const first = user.name?.split(' ')[0] ?? user.email ?? 'Account';
  return (
    <div className="account" ref={ref}>
      <button type="button" className="row account-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {user.image ? <img className="avatar" src={user.image} alt="" referrerPolicy="no-referrer" /> : <span className="avatar" />}
        <span className="label">{first}</span>
        <span className="badge">▾</span>
      </button>
      {open ? (
        <div className="menu" role="menu" onClick={() => setOpen(false)}>
          <button type="button" role="menuitem" className="row" onClick={exportJson}>Export progress</button>
          <button type="button" role="menuitem" className="row" onClick={deleteAccount}>Delete account</button>
          <button type="button" role="menuitem" className="row" onClick={doSignOut}>Sign out</button>
        </div>
      ) : null}
    </div>
  );
}

/** Account block for the Progress page (the phone has no sidebar). */
export function AccountPanel({ phoneOnly = false }: { phoneOnly?: boolean }) {
  const user = useSessionUser();
  const { sync } = useProgress();
  const { exportJson, deleteAccount, doSignOut } = useAccountActions();
  if (user === undefined) return null;
  return (
    <section className={`box${phoneOnly ? ' phone-only' : ''}`} style={{ marginTop: 'var(--s8)' }} aria-label="Account">
      <div className="box-h">
        <span>Account</span>
        <span className="meta">
          {user ? `Sync: ${sync.status === 'idle' ? 'up to date' : sync.status}${sync.pending ? ` · ${sync.pending} waiting` : ''}` : 'Guest: progress stays on this device'}
        </span>
      </div>
      <div className="box-b">
        {user ? (
          <>
            <p>
              Signed in as <b>{user.name}</b> <span className="meta">{user.email}</span>
            </p>
            <div className="btn-row">
              <button type="button" className="btn" onClick={exportJson}>Export progress</button>
              <button type="button" className="btn" onClick={deleteAccount}>Delete account</button>
              <button type="button" className="btn" onClick={doSignOut}>Sign out</button>
            </div>
          </>
        ) : (
          <>
            <p>Sign in with Google to keep your progress on every device.</p>
            <GoogleButton />
            <p className="meta" style={{ marginTop: 'var(--s3)' }}>
              <button type="button" className="btn small" onClick={exportJson}>Export progress (JSON)</button>
            </p>
          </>
        )}
      </div>
    </section>
  );
}

export function GuestBanner() {
  const user = useSessionUser();
  if (user !== null) return null;
  return (
    <div className="notice" style={{ display: 'flex', gap: 'var(--s3)', alignItems: 'center', flexWrap: 'wrap' }}>
      <span style={{ flex: 1 }}>Sign in with Google to keep your progress on every device.</span>
      <button type="button" className="btn small" onClick={() => signIn('google')}>Sign in with Google</button>
    </div>
  );
}
