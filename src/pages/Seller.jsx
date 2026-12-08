import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';
import { money } from './Market.jsx';

const TYPES = ['Indicator', 'ExpertAdvisor', 'Script', 'Library'];

function Bars({ data }) {
  const max = Math.max(...data.map((d) => d.net), 1);
  return (
    <svg viewBox={`0 0 ${data.length * 10} 60`} width="100%" height="90" preserveAspectRatio="none" role="img" aria-label="Last 30 days earnings">
      {data.map((d, i) => (
        <rect key={d.date} x={i * 10 + 1} y={60 - (d.net / max) * 58} width="8" height={(d.net / max) * 58} rx="1" fill="#3b82f6">
          <title>{d.date}: ${d.net}</title>
        </rect>
      ))}
    </svg>
  );
}

export default function Seller() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [mine, setMine] = useState([]);
  const [cats, setCats] = useState([]);
  const [f, setF] = useState({ title: '', description: '', type: 'Indicator', platform: 'Both', price: '0', categoryId: '', tags: '' });
  const [file, setFile] = useState(null);
  const [details, setDetails] = useState('');
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const load = () => {
    api('/api/seller/dashboard').then(setD).catch((e) => setMsg({ t: 'err', s: e.message }));
    api('/api/codeitems/mine').then(setMine).catch(() => {});
  };
  useEffect(() => { if (user) { load(); api('/api/categories').then(setCats).catch(() => {}); } }, [user]);

  if (!user) return <div className="panel pad">Seller dashboard dekhte <Link to="/login" className="up">login koro</Link>.</div>;

  const upload = async (e) => {
    e.preventDefault();
    if (!file) { setMsg({ t: 'err', s: 'File select koro' }); return; }
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => { if (v !== '') fd.append(k, v); });
    fd.append('file', file);
    try {
      const r = await api('/api/codeitems', { method: 'POST', body: fd });
      setMsg({ t: 'ok', s: r.message }); setF({ ...f, title: '', description: '', tags: '' }); setFile(null); load();
    } catch (err) { setMsg({ t: 'err', s: err.message }); }
  };

  const verify = async (e) => {
    e.preventDefault();
    try { await post('/api/verification/seller', { details }); setMsg({ t: 'ok', s: 'Verification request pathano hoyeche' }); setDetails(''); load(); }
    catch (err) { setMsg({ t: 'err', s: err.message }); }
  };

  const options = cats.flatMap((c) => [c, ...(c.children || []).map((x) => ({ ...x, name: `— ${x.name}` }))]);

  return (
    <div className="stack">
      <h2>Seller dashboard {d?.verified && <span className="chip">Verified seller</span>}</h2>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}

      {d && (
        <>
          <div className="stats">
            <div className="panel stat"><span className="muted">Net earnings</span><b>{money(d.market.net)}</b></div>
            <div className="panel stat"><span className="muted">Sales</span><b>{d.market.sales}</b></div>
            <div className="panel stat"><span className="muted">Downloads</span><b>{d.products.downloads}</b></div>
            <div className="panel stat"><span className="muted">Wallet</span><b>{money(d.walletBalance)}</b></div>
          </div>
          <div className="detail">
            <section className="panel stack">
              <h3>Last 30 days (net)</h3>
              <Bars data={d.last30Days} />
              <span className="muted">Gross {money(d.market.gross)} · Platform fee {money(d.market.platformFee)} ({d.market.commissionRate * 100}%)</span>
            </section>
            <aside className="panel stack">
              <h3>Products</h3>
              <div className="row"><span className="muted">Approved</span><b>{d.products.approved}</b></div>
              <div className="row"><span className="muted">Pending</span><b>{d.products.pending}</b></div>
              <div className="row"><span className="muted">Rejected</span><b>{d.products.rejected}</b></div>
            </aside>
          </div>
        </>
      )}

      <div className="detail">
        <section className="panel stack">
          <h3>Upload new product</h3>
          <form className="stack" onSubmit={upload}>
            <input required placeholder="Title" value={f.title} onChange={set('title')} />
            <textarea rows="4" placeholder="Description" value={f.description} onChange={set('description')} />
            <div className="inline">
              <select value={f.type} onChange={set('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
              <select value={f.platform} onChange={set('platform')}><option>Both</option><option>MT4</option><option>MT5</option></select>
              <input type="number" min="0" step="0.01" placeholder="Price (0 = free)" value={f.price} onChange={set('price')} />
            </div>
            <div className="inline">
              <select value={f.categoryId} onChange={set('categoryId')}><option value="">Category</option>{options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              <input placeholder="Tags: rsi,scalping" value={f.tags} onChange={set('tags')} />
            </div>
            <input type="file" accept=".mq5,.ex5,.mq4,.ex4,.mqh,.zip" onChange={(e) => setFile(e.target.files[0])} />
            <button className="btn">Submit for approval</button>
          </form>
        </section>
        {d && !d.verified && (
          <aside className="panel stack">
            <h3>Get verified</h3>
            <span className="muted">{d.verificationRequest ? `Last request: ${d.verificationRequest}` : 'Experience, portfolio ba website link likho (min 20 character).'}</span>
            <form className="stack" onSubmit={verify}>
              <textarea rows="4" required minLength={20} value={details} onChange={(e) => setDetails(e.target.value)} />
              <button className="btn ghost">Request verification</button>
            </form>
          </aside>
        )}
      </div>

      <section className="panel">
        <h3>My products</h3>
        {mine.map((p) => (
          <div className="row" key={p.id}>
            <Link to={`/market/${p.id}`}>{p.title}<span className="muted"> · {p.type} · v{p.currentVersion}</span></Link>
            <span className="inline"><span className={`chip st-${p.status}`}>{p.status}</span> <span className="muted">{p.sales} sales · {money(p.price)}</span><Link to={`/seller/products/${p.id}`} className="btn ghost sm">Manage</Link></span>
          </div>
        ))}
        {mine.length === 0 && <span className="muted">Ekhono kono product nai.</span>}
        {mine.filter((p) => p.rejectReason).map((p) => <div key={p.id} className="note err">{p.title}: {p.rejectReason}</div>)}
      </section>
    </div>
  );
}
