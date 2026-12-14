'use client';

import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';

export default function AdminLoginClient({ twoFactor }: { twoFactor: boolean }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needCode, setNeedCode] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-CSRF': '1' },
        body: JSON.stringify({ identifier, password, code: code || undefined }),
        credentials: 'same-origin',
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string; needCode?: boolean; next?: string; retryAfterSeconds?: number };
      if (res.status === 404) {
        setError('This sign-in link has expired. Open it again from the launcher.');
      } else if (data.needCode) {
        setNeedCode(true);
        setError(data.error || 'Enter your 6-digit code.');
      } else if (!res.ok || !data.success) {
        const wait = data.retryAfterSeconds ? ` Try again in about ${Math.ceil(data.retryAfterSeconds / 60)} min.` : '';
        setError((data.error || 'Sign-in failed.') + wait);
      } else {
        // The session is an HttpOnly cookie set by the server; nothing is kept in page JavaScript.
        window.location.replace(data.next && data.next.startsWith('/') && !data.next.startsWith('//') ? data.next : '/');
        return;
      }
    } catch {
      setError('Network error. Check your connection and try again.');
    }
    setBusy(false);
  };

  const showCode = twoFactor || needCode;

  return (
    <main className="min-h-screen bg-[#07090f] text-white flex items-center justify-center px-4 relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[480px] -translate-x-1/2 rounded-full bg-orange-500/20 blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute bottom-0 right-0 h-[320px] w-[320px] rounded-full bg-fuchsia-600/10 blur-[100px]" />
      <form onSubmit={submit} className="relative w-full max-w-sm rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-2xl backdrop-blur-xl">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-pink-600 shadow-lg shadow-orange-500/30">
            <ShieldCheck className="h-6 w-6" aria-hidden />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Control room</h1>
          <p className="mt-1 text-xs text-white/50">Authorised staff only. Every attempt is logged.</p>
        </div>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-xs font-medium text-white/60">Email</span>
          <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 focus-within:border-orange-400/60">
            <Mail className="h-4 w-4 text-white/40" aria-hidden />
            <input type="email" required autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="w-full bg-transparent py-3 text-sm outline-none placeholder:text-white/30" placeholder="you@example.com" />
          </span>
        </label>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-xs font-medium text-white/60">Password</span>
          <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 focus-within:border-orange-400/60">
            <Lock className="h-4 w-4 text-white/40" aria-hidden />
            <input type={show ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-transparent py-3 text-sm outline-none" />
            <button type="button" onClick={() => setShow((s) => !s)} className="text-white/40 hover:text-white" aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </span>
        </label>

        {showCode && (
          <label className="mb-4 block">
            <span className="mb-1.5 block text-xs font-medium text-white/60">Authenticator code</span>
            <span className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 focus-within:border-orange-400/60">
              <KeyRound className="h-4 w-4 text-white/40" aria-hidden />
              <input inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="w-full bg-transparent py-3 text-sm tracking-[0.4em] outline-none" placeholder="000000" />
            </span>
          </label>
        )}

        {error && <p role="alert" className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>}

        <button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-pink-600 py-3 text-sm font-semibold shadow-lg shadow-orange-500/20 transition hover:opacity-90 disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Sign in
        </button>
      </form>
    </main>
  );
}
