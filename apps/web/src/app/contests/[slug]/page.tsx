'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
interface Contest { slug: string; title: string; description: string | null; status: string; opensAt: string; locksAt: string; scoringRule: { type: string; correctPoints: number; incorrectPoints: number }; category: { label: string } }

export default function ContestDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const [contest, setContest] = useState<Contest | null>(null);
  const [answer, setAnswer] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${API}/contests/${encodeURIComponent(params.slug)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Contest not found');
        return response.json() as Promise<Contest>;
      })
      .then(setContest)
      .catch((error: unknown) => setMessage(error instanceof Error ? error.message : 'Unable to load contest'));
  }, [params.slug]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(`${API}/contests/${encodeURIComponent(params.slug)}/predictions`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ payload: { answer } }),
      });
      const data = await response.json();
      if (response.status === 401) { router.push('/login'); return; }
      if (!response.ok) throw new Error(data.message ?? 'Prediction could not be submitted');
      setMessage('Your prediction has been recorded.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return <main className="content-page"><nav className="nav"><Link className="brand" href="/"><span className="brand-mark">P</span> predict<span className="brand-dot">.</span></Link><div className="nav-links"><Link href="/contests">Explore</Link><Link href="/leaderboard">Leaderboard</Link></div><Link className="sign-in" href="/profile">Profile ↗</Link></nav>
    <section className="section"><div className="eyebrow">MAKE YOUR CALL</div>
      {!contest && !message && <p>Loading contest…</p>}
      {message && <p className="form-message" role="status">{message}</p>}
      {contest && <><span className="contest-category">{contest.category.label} · {contest.status}</span><h1 className="page-title">{contest.title}</h1><p>{contest.description}</p><p className="form-message">Locks {new Date(contest.locksAt).toLocaleString()}</p>
        <div className="prediction-card"><div className="eyebrow">SCORING RULES</div><h2>{contest.scoringRule.correctPoints} points for a correct prediction</h2><p>{contest.scoringRule.incorrectPoints} points for an incorrect prediction. Your prediction can be changed until the lock time.</p>
          <form onSubmit={submit}><label htmlFor="answer">Your prediction</label><input id="answer" value={answer} onChange={(event) => setAnswer(event.target.value)} maxLength={250} required placeholder="Enter your prediction…" /><button className="button button-primary" disabled={busy || contest.status !== 'OPEN'}>{busy ? 'Submitting…' : 'Submit prediction ↗'}</button></form>
        </div></>}
    </section></main>;
}
