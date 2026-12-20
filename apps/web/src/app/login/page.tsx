'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('+91');
  const [displayName, setDisplayName] = useState('');
  const [code, setCode] = useState('');
  const [requested, setRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function requestCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(`${API}/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? 'Could not request a code');
      setRequested(true);
      setMessage('If this number is eligible, a verification code has been sent.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(`${API}/auth/otp/verify`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code, displayName }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? 'Verification failed');
      router.push('/profile');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <Link className="brand" href="/"><span className="brand-mark">P</span> predict<span className="brand-dot">.</span></Link>
      <section className="auth-card">
        <div className="eyebrow">YOUR GAME STARTS HERE</div>
        <h1>Welcome<br /><em>to the board.</em></h1>
        <p>Sign in with your mobile number. No passwords, no email, just a quick verification.</p>
        {!requested ? (
          <form onSubmit={requestCode} className="auth-form">
            <label htmlFor="phone">Mobile number</label>
            <input id="phone" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+919876543210" required />
            <button className="button button-primary" disabled={busy}>{busy ? 'Sending…' : 'Send verification code ↗'}</button>
          </form>
        ) : (
          <form onSubmit={verifyCode} className="auth-form">
            <label htmlFor="displayName">Your display name</label>
            <input id="displayName" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={40} required />
            <label htmlFor="code">6-digit verification code</label>
            <input id="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value.replace(/\\D/g, '').slice(0, 6))} minLength={6} maxLength={6} required />
            <button className="button button-primary" disabled={busy}>{busy ? 'Verifying…' : 'Verify & continue ↗'}</button>
            <button className="text-button" type="button" onClick={() => { setRequested(false); setCode(''); }}>Change mobile number</button>
          </form>
        )}
        {message && <p className="form-message" role="status">{message}</p>}
        <small>By continuing, you agree to the platform terms and privacy notice.</small>
      </section>
    </main>
  );
}
