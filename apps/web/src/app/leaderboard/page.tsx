'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
interface Row { rank: number; profile: { id: string; displayName: string; avatarUrl?: string }; points: number; predictions: number; accuracy: number }

export default function LeaderboardPage() {
  const [period, setPeriod] = useState('weekly');
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/leaderboards/${period}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load leaderboard');
        return response.json() as Promise<Row[]>;
      })
      .then(setRows)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to load leaderboard'))
      .finally(() => setLoading(false));
  }, [period]);

  return <main className="content-page"><nav className="nav"><Link className="brand" href="/"><span className="brand-mark">P</span> predict<span className="brand-dot">.</span></Link><div className="nav-links"><Link href="/contests">Explore</Link><Link href="/profile">Profile</Link></div><Link className="sign-in" href="/login">Sign in ↗</Link></nav>
    <section className="section"><div className="eyebrow">THE PROOF IS IN THE POINTS</div><h1 className="page-title">The leaderboard.<br /><em>Make your mark.</em></h1>
      <div className="category-list">{['daily','weekly','monthly'].map((item) => <button key={item} className={period === item ? 'category category-active' : 'category'} onClick={() => { setLoading(true); setPeriod(item); }}>{item.toUpperCase()}</button>)}</div>
      {loading && <p>Loading rankings…</p>}{error && <p className="form-message">{error}</p>}
      {!loading && !error && rows.length === 0 && <p>No scores yet for this period.</p>}
      <div className="leaderboard-panel">{rows.map((row) => <div className="board-row" key={row.profile.id}><b>{String(row.rank).padStart(2,'0')}</b><span className="avatar avatar-gold">{row.profile.displayName.slice(0,1).toUpperCase()}</span><strong>{row.profile.displayName}</strong><span>{row.points} pts</span><small>{row.accuracy}% accuracy · {row.predictions} predictions</small></div>)}</div>
    </section></main>;
}
