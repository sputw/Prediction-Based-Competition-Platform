'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
interface Profile { displayName: string; avatarUrl?: string; totalPoints: number; predictionCount: number; createdAt: string }

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch(`${API}/me`, { credentials: 'include' })
      .then(async (response) => {
        if (response.status === 401) { router.push('/login'); throw new Error('Please sign in'); }
        if (!response.ok) throw new Error('Unable to load your profile');
        return response.json() as Promise<Profile>;
      })
      .then(setProfile)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to load profile'));
  }, [router]);

  async function logout() {
    await fetch(`${API}/auth/logout`, { method: 'POST', credentials: 'include' });
    router.push('/');
  }

  return <main className="content-page"><nav className="nav"><Link className="brand" href="/"><span className="brand-mark">P</span> predict<span className="brand-dot">.</span></Link><div className="nav-links"><Link href="/contests">Explore</Link><Link href="/leaderboard">Leaderboard</Link></div><button className="sign-in" onClick={logout}>Log out ↗</button></nav>
    <section className="section"><div className="eyebrow">YOUR PLAYER CARD</div><h1 className="page-title">Your game.<br /><em>Your progress.</em></h1>
      {error && <p className="form-message">{error}</p>}
      {profile && <div className="profile-grid"><div className="profile-card"><div className="avatar avatar-gold">{profile.displayName.slice(0,1).toUpperCase()}</div><h2>{profile.displayName}</h2><p>Member since {new Date(profile.createdAt).toLocaleDateString()}</p></div><div className="profile-card"><span className="eyebrow">TOTAL POINTS</span><strong>{profile.totalPoints}</strong></div><div className="profile-card"><span className="eyebrow">PREDICTIONS</span><strong>{profile.predictionCount}</strong></div></div>}
    </section></main>;
}
