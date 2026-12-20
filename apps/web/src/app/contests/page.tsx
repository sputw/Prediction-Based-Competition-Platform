'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

interface Contest {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  status: string;
  opensAt: string;
  locksAt: string;
  category: { key: string; label: string };
  _count: { predictions: number };
}

export default function ContestsPage() {
  const [contests, setContests] = useState<Contest[]>([]);
  const [category, setCategory] = useState('ALL');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const query = category === 'ALL' ? '' : `?category=${encodeURIComponent(category)}`;
    fetch(`${API}/contests${query}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load contests');
        return response.json() as Promise<Contest[]>;
      })
      .then(setContests)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to load contests'))
      .finally(() => setLoading(false));
  }, [category]);

  const categories = ['ALL', 'CRICKET', 'FOOTBALL', 'OTHER_SPORTS', 'TECHNOLOGY', 'ENTERTAINMENT', 'GENERAL_KNOWLEDGE', 'CURRENT_AFFAIRS'];

  return (
    <main className="content-page">
      <nav className="nav"><Link className="brand" href="/"><span className="brand-mark">P</span> predict<span className="brand-dot">.</span></Link><div className="nav-links"><Link href="/leaderboard">Leaderboard</Link><Link href="/profile">Profile</Link></div><Link className="sign-in" href="/login">Sign in ↗</Link></nav>
      <section className="section">
        <div className="eyebrow">FIND YOUR NEXT GOOD CALL</div>
        <h1 className="page-title">Open predictions.<br /><em>Open possibilities.</em></h1>
        <div className="category-list">{categories.map((item) => <button key={item} className={category === item ? 'category category-active' : 'category'} onClick={() => { setLoading(true); setCategory(item); }}>{item.replaceAll('_', ' ')}</button>)}</div>
        {loading && <p>Loading contests…</p>}
        {error && <p className="form-message">{error}</p>}
        {!loading && !error && contests.length === 0 && <p>No contests in this category yet. Check back soon.</p>}
        <div className="contest-grid">{contests.map((contest) => <article className="contest-card" key={contest.id}>
          <div className="contest-card-top"><span className="contest-category">{contest.category.label}</span><span className={contest.status === 'OPEN' ? 'status status-open' : 'status'}>{contest.status}</span></div>
          <div className="contest-visual">{contest.category.key === 'CRICKET' ? '🏏' : contest.category.key === 'FOOTBALL' ? '⚽' : '✳'}</div>
          <h3>{contest.title}</h3><p>{contest.description}</p>
          <p>Locks {new Date(contest.locksAt).toLocaleString()}</p>
          <div className="contest-card-bottom"><strong>{contest._count.predictions} predictions</strong><Link href={`/contests/${contest.slug}`}>View contest ↗</Link></div>
        </article>)}</div>
      </section>
    </main>
  );
}
