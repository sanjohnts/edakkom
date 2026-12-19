import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleLogin as GoogleBtn } from '@react-oauth/google';
import { useLang } from '../lib/i18n';
import {
  apiFetch,
  clearToken,
  getToken,
  GOOGLE_CLIENT_ID,
  isBackendConnected,
  signInWithGoogleCredential,
  type AuthUser,
} from '../lib/api';
import { GoogleIcon } from './GoogleIcon';

/**
 * Header account button:
 * - Signed out: shows the compact Google "G" button (opens a small sign-in popover when clicked).
 * - Signed in: shows the user's Google photo (or initial) with a dropdown to sign out.
 */
export function GoogleLogin({ light }: { light?: boolean }) {
  const { t } = useLang();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [open, setOpen] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [err, setErr] = useState('');
  const box = useRef<HTMLDivElement>(null);

  const loadUser = useCallback(() => {
    if (!isBackendConnected || !getToken()) {
      setUser(null);
      return;
    }
    apiFetch<{ user: AuthUser }>('/api/auth/me')
      .then((r) => {
        setPhotoFailed(false);
        setUser(r.user);
      })
      .catch(() => setUser(null));
  }, []);

  useEffect(() => {
    loadUser();
    window.addEventListener('edakkom-auth', loadUser);
    return () => window.removeEventListener('edakkom-auth', loadUser);
  }, [loadUser]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  if (!isBackendConnected || !GOOGLE_CLIENT_ID) return null;

  const ring = light ? 'glass text-ivory' : 'border border-ink/15 bg-white text-ink';

  if (!user) {
    const label = t({ en: 'Sign in with Google', ml: 'Google-ൽ സൈൻ ഇൻ ചെയ്യൂ' });
    return (
      <div ref={box} className="relative">
        <button
          type="button"
          onClick={() => {
            setErr('');
            setOpen((o) => !o);
          }}
          aria-expanded={open}
          aria-label={label}
          title={label}
          className={`focus-ring flex size-10 items-center justify-center rounded-full transition-opacity hover:opacity-85 ${ring}`}
        >
          <GoogleIcon />
        </button>
        {open && (
          <div className="absolute top-full right-0 z-50 mt-2 w-68 rounded-2xl border border-ink/15 bg-paper p-4 text-sm text-ink shadow-xl">
            <p className="mb-3 text-xs font-medium text-ink-soft">{label}</p>
            <GoogleBtn
              onSuccess={async (res) => {
                if (!res.credential) return;
                try {
                  const u = await signInWithGoogleCredential(res.credential);
                  setUser(u);
                  setOpen(false);
                } catch (x) {
                  setErr(x instanceof Error ? x.message : String(x));
                }
              }}
              onError={() => setErr(t({ en: 'Google sign-in failed.', ml: 'Google സൈൻ ഇൻ പരാജയപ്പെട്ടു.' }))}
              shape="pill"
              size="medium"
              width="236"
            />
            {err && <p className="mt-2 text-xs text-laterite">{err}</p>}
          </div>
        )}
      </div>
    );
  }

  const initial = (user.name || user.email || '?')[0].toUpperCase();

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={user.name}
        className={`focus-ring flex size-10 items-center justify-center overflow-hidden rounded-full ${ring}`}
      >
        {user.avatar && !photoFailed ? (
          <img src={user.avatar} alt={user.name} onError={() => setPhotoFailed(true)} className="size-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <span className="text-xs font-semibold">{initial}</span>
        )}
      </button>
      {open && (
        <div className="absolute top-full right-0 z-50 mt-2 w-60 rounded-2xl border border-ink/15 bg-paper p-4 text-sm text-ink shadow-xl">
          <p className="truncate font-medium">{user.name}</p>
          <p className="truncate text-xs text-ink-soft">{user.email}</p>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              clearToken();
              setUser(null);
            }}
            className="mt-3 w-full rounded-full border border-ink/20 px-3 py-1.5 text-xs font-medium transition-colors hover:border-ink"
          >
            {t({ en: 'Sign out', ml: 'സൈൻ ഔട്ട്' })}
          </button>
        </div>
      )}
    </div>
  );
}
