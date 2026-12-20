import Link from 'next/link';

const categories = ['Cricket', 'Football', 'Technology', 'Entertainment', 'Current affairs'];

const contests = [
  { category: 'CRICKET', title: 'Who will win the next India match?', detail: 'International cricket · Locks before toss', points: 'Up to 100 pts', status: 'OPEN' },
  { category: 'TECHNOLOGY', title: 'Which company will announce a new AI model next?', detail: 'Technology · Weekly prediction', points: 'Up to 80 pts', status: 'COMING SOON' },
  { category: 'FOOTBALL', title: 'Who advances to the next round?', detail: 'Football · Knockout stage', points: 'Up to 100 pts', status: 'OPEN' },
];

export default function HomePage() {
  return (
    <main>
      <nav className="nav">
        <a className="brand" href="#"><span className="brand-mark">P</span> predict<span className="brand-dot">.</span></a>
        <div className="nav-links"><Link href="/contests">Explore</Link><a href="#how">How it works</a><Link href="/leaderboard">Leaderboard</Link></div>
        <Link className="sign-in" href="/login">Sign in <span>↗</span></Link>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse" /> THE GAME IS KNOWLEDGE</div>
          <h1>Trust your read.<br /><em>Prove your</em> instincts.</h1>
          <p>Make predictions on the things happening around you. Climb the leaderboard, earn bragging rights, and play for the love of being right.</p>
          <div className="hero-actions"><a className="button button-primary" href="#contests">Explore predictions <span>↗</span></a><a className="button button-quiet" href="#how">How to play <span>↓</span></a></div>
          <div className="hero-note"><span className="avatars"><i>A</i><i>R</i><i>M</i></span><span>One community. Infinite opinions.</span></div>
        </div>
        <div className="hero-art" aria-label="Abstract prediction score illustration">
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="score-card">
            <div className="score-top"><span>YOUR PREDICTION</span><span className="live"><i /> LIVE</span></div>
            <div className="score-question">Will India win<br />the next match?</div>
            <div className="choice-row"><span className="choice active-choice">YES <b>↗</b></span><span className="choice">NO</span></div>
            <div className="score-bottom"><span>CONFIDENCE</span><strong>87%</strong></div>
            <div className="confidence-track"><i /></div>
          </div>
          <div className="floating-chip chip-points"><span>✳</span><div><b>+100 pts</b><small>Prediction correct</small></div></div>
          <div className="floating-chip chip-rank"><span>↗</span><div><b>#08</b><small>Your weekly rank</small></div></div>
          <div className="spark spark-a">✳</div><div className="spark spark-b">✦</div>
        </div>
      </section>

      <section className="ticker"><div><span>✳</span> NO ENTRY FEES</div><div><span>✳</span> NO BETTING</div><div><span>✳</span> JUST KNOWLEDGE</div><div><span>✳</span> VIRTUAL POINTS</div><div><span>✳</span> COMPETE FOR FREE</div></section>

      <section className="section contests" id="contests">
        <div className="section-heading"><div><div className="eyebrow">PICK YOUR PLAYGROUND</div><h2>Predictions worth<br /><em>talking about.</em></h2></div><a href="#contests" className="text-link">View all contests ↗</a></div>
        <div className="category-list">{categories.map((category, index) => <span className={index === 0 ? 'category category-active' : 'category'} key={category}>{category}</span>)}</div>
        <div className="contest-grid">{contests.map((contest, index) => <article className="contest-card" key={contest.title}><div className="contest-card-top"><span className="contest-category">{contest.category}</span><span className={contest.status === 'OPEN' ? 'status status-open' : 'status'}>{contest.status}</span></div><div className="contest-visual visual-one">{index === 0 ? '🏏' : index === 1 ? '✳' : '⚽'}</div><h3>{contest.title}</h3><p>{contest.detail}</p><div className="contest-card-bottom"><strong>{contest.points}</strong><Link href="/login" aria-label="Sign in to participate">Explore ↗</Link></div></article>)}</div>
      </section>

      <section className="how-section" id="how"><div className="eyebrow">SIMPLE AS THAT</div><h2>Think it. Pick it.<br /><em>Own it.</em></h2><div className="steps"><div><b>01</b><h3>Find your topic</h3><p>Sports, tech, entertainment and the stories everyone is following.</p></div><div><b>02</b><h3>Make your call</h3><p>Lock in your prediction before the deadline. Change it while the contest is open.</p></div><div><b>03</b><h3>Climb the board</h3><p>Results are verified, points are awarded, and your rank updates.</p></div></div></section>

      <section className="leaderboard-teaser" id="leaderboard"><div><div className="eyebrow">THE PROOF IS IN THE POINTS</div><h2>Good calls get<br /><em>noticed.</em></h2><p>Track your accuracy and see how you stack up every day, week, and month.</p></div><div className="leaderboard-panel"><div className="board-head"><span>THIS WEEK</span><span>TOP PREDICTORS ↗</span></div><div className="board-row"><b>01</b><span className="avatar avatar-gold">S</span><strong>Sample Player</strong><span>840 pts</span></div><div className="board-row"><b>02</b><span className="avatar avatar-blue">K</span><strong>Sample Player</strong><span>760 pts</span></div><div className="board-row"><b>03</b><span className="avatar avatar-pink">A</span><strong>Sample Player</strong><span>710 pts</span></div><small className="sample-note">Illustrative preview data</small></div></section>

      <footer><a className="brand" href="#"><span className="brand-mark">P</span> predict<span className="brand-dot">.</span></a><span>Free to play. Built around knowledge.</span><span>© 2026 Predict</span></footer>
      <div className="disclaimer">Predictions are for entertainment and skill-based competition only. Virtual points have no monetary value and cannot be purchased, transferred, or redeemed.</div>
    </main>
  );
}
