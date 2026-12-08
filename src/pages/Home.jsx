import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const SYMBOLS = 'EURUSD,GBPUSD,USDJPY,XAUUSD,BTCUSD';

// API te price history nai, tai card er sparkline id theke toiri (shudhu design er jonno)
function spark(seed) {
  let x = seed * 9301 + 49297; let y = 20;
  return Array.from({ length: 8 }, (_, i) => {
    x = (x * 9301 + 49297) % 233280; y = Math.min(34, Math.max(4, y + (x / 233280 - 0.55) * 14));
    return `${i * 17},${(38 - y).toFixed(1)}`;
  }).join(' ');
}

const money = (n) => (n === 0 ? 'Free' : `$${Number(n).toFixed(2)}`);

function Stat({ label, value }) {
  return <div className="panel stat"><span className="muted">{label}</span><b>{value ?? '-'}</b></div>;
}

function Market() {
  const [quotes, setQuotes] = useState([]);
  const [source, setSource] = useState('');
  const prev = useRef({});
  const [dir, setDir] = useState({});

  useEffect(() => {
    let live = true;
    const load = () => api(`/api/quotes?symbols=${SYMBOLS}`).then((r) => {
      if (!live) return;
      const d = {};
      r.quotes.forEach((q) => { const p = prev.current[q.symbol]; if (p != null && p !== q.price) d[q.symbol] = q.price > p ? 'up' : 'dn'; prev.current[q.symbol] = q.price; });
      setDir((o) => ({ ...o, ...d })); setQuotes(r.quotes); setSource(r.source);
    }).catch(() => {});
    load();
    const id = setInterval(load, 5000);
    return () => { live = false; clearInterval(id); };
  }, []);

  return (
    <section className="panel">
      <h3>Live market <span className="chip">{source || '...'}</span></h3>
      {quotes.map((q) => (
        <div className="row" key={q.symbol}>
          <span>{q.symbol}</span>
          <b className={dir[q.symbol]}>{q.price.toFixed(q.digits)}</b>
          <span className={dir[q.symbol] || 'muted'}>{dir[q.symbol] === 'up' ? '▲' : dir[q.symbol] === 'dn' ? '▼' : '•'}</span>
        </div>
      ))}
      {quotes.length === 0 && <div className="muted">Loading...</div>}
    </section>
  );
}

export default function Home() {
  const [products, setProducts] = useState(null);
  const [total, setTotal] = useState(null);
  const [signals, setSignals] = useState(null);
  const [sellers, setSellers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/codeitems?sort=popular&size=4').then((r) => { setProducts(r.items); setTotal(r.total); }).catch((e) => setError(e.message));
    api('/api/signals').then(setSignals).catch(() => setSignals([]));
    api('/api/sellers/top?limit=4').then(setSellers).catch(() => {});
    api('/api/forum?size=3').then((r) => setPosts(r.items)).catch(() => {});
  }, []);

  return (
    <div className="home">
      <div className="col">
        <section className="hero">
          <h1>Trading tools, signals and code from verified sellers</h1>
          <p className="muted">Every product is admin-approved, license-protected and rated by buyers.</p>
          <div className="actions">
            <Link className="btn" to="/market">Explore marketplace</Link>
            <Link className="btn ghost" to="/seller">Start selling</Link>
          </div>
        </section>

        <div className="stats">
          <Stat label="Products" value={total} />
          <Stat label="Signals" value={signals?.length} />
          <Stat label="Top sellers" value={sellers.length || null} />
          <Stat label="Forum topics" value={posts.length ? `${posts.length}+` : null} />
        </div>

        {error && <div className="note err">Backend e connect hocche na: {error}. Backend chalu ache kina ar CORS/https check koro.</div>}

        <section>
          <div className="head"><h3>Popular products</h3><Link to="/market" className="muted">View all</Link></div>
          <div className="cards">
            {products === null && [0, 1, 2, 3].map((i) => <div key={i} className="panel card skel" />)}
            {products?.length === 0 && <div className="panel muted pad">Ekhono kono approved product nai. Admin diye ekta product approve koro.</div>}
            {products?.map((p) => (
              <Link to={`/market/${p.id}`} key={p.id} className="panel card">
                <svg viewBox="0 0 119 38" width="100%" height="56" aria-hidden="true">
                  <polyline fill="none" stroke={p.price === 0 ? '#34d399' : '#60a5fa'} strokeWidth="2" strokeLinejoin="round" points={spark(p.id)} />
                </svg>
                <b>{p.title}</b>
                <span className="muted">{p.type} · {p.platform}{p.isVerified ? ' · Verified' : ''}</span>
                <span className="muted">{p.rating ? `★ ${p.rating.toFixed(1)} (${p.reviewCount})` : 'No reviews yet'} · by {p.author}</span>
                <div className="buy"><b>{money(p.price)}</b><span className="btn sm">View</span></div>
              </Link>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="head"><h3>Top signals</h3><Link to="/signals" className="muted">View all</Link></div>
          <div className="row muted"><span>Name</span><span>Growth</span><span>Subscribers</span><span>Price</span></div>
          {signals?.slice(0, 5).map((s) => (
            <Link to={`/signals/${s.id}`} className="row" key={s.id}>
              <span>{s.name}</span>
              <span className={s.gainPercent >= 0 ? 'up' : 'dn'}>{s.gainPercent >= 0 ? '+' : ''}{s.gainPercent}%</span>
              <span>{s.subscribers}</span>
              <span>{s.monthlyPrice === 0 ? 'Free' : `$${s.monthlyPrice}/mo`}</span>
            </Link>
          ))}
          {signals?.length === 0 && <div className="muted pad">Kono signal nai.</div>}
        </section>
      </div>

      <div className="col">
        <Market />
        <section className="panel">
          <h3>Top sellers</h3>
          {sellers.map((s) => (
            <Link to={`/sellers/${s.id}`} className="row" key={s.id}>
              <span>{s.displayName}{s.verified && <span className="chip">Verified</span>}</span>
              <span className="muted">{s.sales} sales</span>
            </Link>
          ))}
          {sellers.length === 0 && <div className="muted">Ekhono seller nai.</div>}
        </section>
        <section className="panel">
          <h3>Latest forum</h3>
          {posts.map((t) => (
            <Link to={`/forum/${t.id}`} className="row" key={t.id}><span>{t.title}</span><span className="muted">{t.replies}</span></Link>
          ))}
          {posts.length === 0 && <div className="muted">Kono topic nai.</div>}
        </section>
      </div>
    </div>
  );
}
