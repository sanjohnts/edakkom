import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { useLang } from '../lib/i18n';
import { supabase } from '../lib/supabase';
import { GoogleIcon } from './GoogleIcon';

/** The signed-in Google user, or null (anonymous sessions count as signed out). */
function useGoogleUser() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    if (!supabase) return;
    const keep = (u: User | null | undefined) => setUser(u && !u.is_anonymous ? u : null);
    supabase.auth.getSession().then(({ data }) => keep(data.session?.user));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => keep(s?.user));
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}

/**
 * Header button: the Google "G" when signed out; the person's Google photo
 * (or initial) when signed in, which opens a small menu to sign out.
 * Without Supabase (no .env) the button still shows, and says sign-in is not set up.
 */
export function GoogleLogin({ light }: { light?: boolean }) {
  const { t } = useLang();
  const user = useGoogleUser();
  const [open, setOpen] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [note, setNote] = useState(false);
  const box = useRef<HTMLDivElement>(null);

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

  const ring = light ? 'glass' : 'border border-ink/15 bg-white';

  if (!user) {
    const label = t({ en: 'Sign in with Google', ml: 'Google-ൽ സൈൻ ഇൻ ചെയ്യൂ' });
    return (
      <div ref={box} className="relative">
        <button
          type="button"
          onClick={() =>
            supabase
              ? supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href.split('#')[0] } })
              : setNote((n) => !n)
          }
          aria-label={label}
          title={label}
          className={`flex size-10 items-center justify-center rounded-full transition-transform hover:scale-105 ${ring}`}
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-white">
            <GoogleIcon />
          </span>
        </button>
        {note && (
          <p role="status" className="absolute top-12 right-0 w-60 rounded-2xl bg-bone p-4 text-sm text-ink shadow-xl ring-1 ring-ink/10">
            {t({ en: 'Google sign-in is not set up yet.', ml: 'Google സൈൻ ഇൻ ഇതുവരെ സജ്ജമാക്കിയിട്ടില്ല.' })}
          </p>
        )}
      </div>
    );
  }

  const m = user.user_metadata ?? {};
  const name: string = m.full_name || m.name || user.email || '';
  const photo: string | undefined = m.avatar_url || m.picture;

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={t({ en: `Signed in as ${name}`, ml: `${name} ആയി സൈൻ ഇൻ ചെയ്തു` })}
        aria-expanded={open}
        className={`relative flex size-10 items-center justify-center overflow-hidden rounded-full ${ring}`}
      >
        {photo && !photoFailed ? (
          <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} className="size-full object-cover" />
        ) : (
          <span className={`text-sm font-medium ${light ? 'text-ivory' : 'text-ink'}`}>{name.charAt(0).toUpperCase()}</span>
        )}
        <span className="absolute right-0 bottom-0 flex size-4 items-center justify-center rounded-full bg-white shadow [&_svg]:size-2.5">
          <GoogleIcon />
        </span>
      </button>
      {open && (
        <div className="absolute top-12 right-0 w-60 rounded-2xl bg-bone p-4 text-ink shadow-xl ring-1 ring-ink/10">
          <p className="truncate font-medium">{name}</p>
          {user.email && <p className="truncate text-sm text-ink-soft">{user.email}</p>}
          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await supabase!.auth.signOut();
              window.location.reload(); // so pages such as the contest forget the old votes
            }}
            className="mt-3 w-full rounded-full border border-ink/20 py-2 text-sm hover:border-ink"
          >
            {t({ en: 'Sign out', ml: 'സൈൻ ഔട്ട്' })}
          </button>
        </div>
      )}
    </div>
  );
}
