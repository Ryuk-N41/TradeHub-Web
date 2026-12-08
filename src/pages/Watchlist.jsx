import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Watchlist() {
  const { user } = useAuth();
  const [quotes, setQuotes] = useState([]);
  const [source, setSource] = useState('');
  const [symbols, setSymbols] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [add, setAdd] = useState('EURUSD');
  const [al, setAl] = useState({ symbol: 'EURUSD', condition: 'Above', targetPrice: '' });
  const [msg, setMsg] = useState(null);
  const prev = useRef({});
  const [dir, setDir] = useState({});

  const loadQ = () => api('/api/quotes/watchlist').then((r) => {
    const d = {};
    r.quotes.forEach((q) => { const p = prev.current[q.symbol]; if (p != null && p !== q.price) d[q.symbol] = q.price > p ? 'up' : 'dn'; prev.current[q.symbol] = q.price; });
    setDir((o) => ({ ...o, ...d })); setQuotes(r.quotes); setSource(r.source);
  }).catch(() => {});
  const loadA = () => api('/api/quotes/alerts').then(setAlerts).catch(() => {});

  useEffect(() => {
    if (!user) return;
    api('/api/quotes/symbols').then(setSymbols).catch(() => {});
    loadQ(); loadA();
    const id = setInterval(() => { loadQ(); loadA(); }, 5000);
    return () => clearInterval(id);
  }, [user]);

  if (!user) return <div className="panel pad">Watchlist er jonno <Link to="/login" className="up">login koro</Link>.</div>;

  const run = async (fn, ok) => { try { await fn(); setMsg({ t: 'ok', s: ok }); loadQ(); loadA(); } catch (e) { setMsg({ t: 'err', s: e.message }); } };
  const del = (path) => api(path, { method: 'DELETE' });

  return (
    <div className="stack">
      <h2>Watchlist <span className="chip">{source || '...'}</span></h2>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      <div className="detail">
        <section className="panel stack">
          <div className="inline">
            <select value={add} onChange={(e) => setAdd(e.target.value)}>{symbols.map((s) => <option key={s.symbol}>{s.symbol}</option>)}</select>
            <button className="btn sm" onClick={() => run(() => post(`/api/quotes/watchlist/${add}`), `${add} add hoyeche`)}>Add</button>
          </div>
          {quotes.map((q) => (
            <div className="row" key={q.symbol}>
              <b>{q.symbol}</b>
              <span className={dir[q.symbol]}>{q.price.toFixed(q.digits)} <span className="muted">({q.bid.toFixed(q.digits)} / {q.ask.toFixed(q.digits)})</span></span>
              <button className="link" onClick={() => run(() => del(`/api/quotes/watchlist/${q.symbol}`), `${q.symbol} soriyeche`)}>remove</button>
            </div>
          ))}
          {quotes.length === 0 && <span className="muted">Watchlist faka. Upor theke symbol add koro.</span>}
        </section>
        <aside className="panel stack">
          <h3>Price alert</h3>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); run(() => post('/api/quotes/alerts', { ...al, targetPrice: +al.targetPrice }), 'Alert set hoyeche'); }}>
            <select value={al.symbol} onChange={(e) => setAl({ ...al, symbol: e.target.value })}>{symbols.map((s) => <option key={s.symbol}>{s.symbol}</option>)}</select>
            <select value={al.condition} onChange={(e) => setAl({ ...al, condition: e.target.value })}><option>Above</option><option>Below</option></select>
            <input required type="number" step="any" placeholder="Target price" value={al.targetPrice} onChange={(e) => setAl({ ...al, targetPrice: e.target.value })} />
            <button className="btn">Set alert</button>
          </form>
          {alerts.map((a) => (
            <div className="row" key={a.id}>
              <span>{a.symbol} {a.condition} {a.targetPrice}<br /><span className="muted">{a.isActive ? 'Active' : `Triggered @ ${a.triggeredPrice}`}</span></span>
              <button className="link" onClick={() => run(() => del(`/api/quotes/alerts/${a.id}`), 'Alert muche geche')}>delete</button>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}
