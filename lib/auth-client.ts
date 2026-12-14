// Minimal Auth.js client helpers without next-auth/react (keeps the shell small).
// Sign-in is a full-page form POST, so it works inside an installed iPhone app
// (Google's consent screen opens in the app's own browser sheet, never a pop-up).

export interface SessionUser { id?: string; name?: string | null; email?: string | null; image?: string | null }

export async function getSession(): Promise<SessionUser | null> {
  try {
    const r = await fetch('/api/auth/session', { credentials: 'same-origin' });
    if (!r.ok) return null;
    const s = await r.json();
    return s?.user ?? null;
  } catch {
    return null;
  }
}

async function postForm(action: string, fields: Record<string, string>) {
  const r = await fetch('/api/auth/csrf', { credentials: 'same-origin' });
  const { csrfToken } = await r.json();
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = action;
  for (const [k, v] of Object.entries({ csrfToken, ...fields })) {
    const i = document.createElement('input');
    i.type = 'hidden';
    i.name = k;
    i.value = v;
    form.appendChild(i);
  }
  document.body.appendChild(form);
  form.submit();
}

export async function signIn(provider: 'google' | 'dev' = 'google') {
  sessionStorage.setItem('pt-merge-pending', '1');
  // OAuth providers start at /signin; the local-only credentials provider posts straight to its callback
  await postForm(provider === 'dev' ? '/api/auth/callback/dev' : `/api/auth/signin/${provider}`, { callbackUrl: location.href });
}

export async function signOut() {
  await postForm('/api/auth/signout', { callbackUrl: '/' });
}
