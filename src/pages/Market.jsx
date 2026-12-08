import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, BASE } from '../api.js';

export const money = (n) => (n === 0 ? 'Free' : `$${Number(n).toFixed(2)}`);
const TYPES = ['Indicator', 'ExpertAdvisor', 'Script', 'Library'];
const SORTS = [['new', 'Newest'], ['popular', 'Popular'], ['rating', 'Top rated'], ['priceAsc', 'Price: low'], ['priceDesc', 'Price: high'], ['updated', 'Recently updated']];

export function ProductCard({ p }) {
  return (
    <Link to={`/market/${p.id}`} className="panel card">
      {p.coverImageId && <img className="cover" alt="" src={`${BASE}/api/codeitems/${p.id}/images/${p.coverImageId}/file`} />}
      <b>{p.title}</b>
      <span className="muted">{p.type} · {p.platform}{p.isVerified ? ' · Verified' : ''}</span>
      <span className="muted">{p.rating ? `★ ${p.rating.toFixed(1)} (${p.reviewCount})` : 'No reviews yet'} · by {p.author}</span>
      <div className="buy"><b>{money(p.price)}</b><span className="btn sm">View</span></div>
    </Link>
  );
}

export default function Market({ codebase = false }) {
  const [f, setF] = useState({ q: '', type: '', platform: '', categoryId: '', free: '', sort: 'new', page: 1 });
  const [cats, setCats] = useState([]);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, page: 1 });

  useEffect(() => { api('/api/categories').then(setCats).catch(() => {}); }, []);
  useEffect(() => {
    const p = new URLSearchParams({ size: 12 });
    Object.entries(f).forEach(([k, v]) => { if (v !== '') p.set(k, v); });
    setData(null); setErr('');
    const t = setTimeout(() => api(`${codebase ? '/api/codebase' : '/api/codeitems'}?${p}`).then(setData).catch((e) => setErr(e.message)), 250);
    return () => clearTimeout(t);
  }, [f, codebase]);

  const options = cats.flatMap((c) => [c, ...(c.children || []).map((x) => ({ ...x, name: `— ${x.name}` }))]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;

  return (
    <div className="stack">
      <h2>{codebase ? 'CodeBase (free code)' : 'Marketplace'}</h2>
      <div className="panel filters">
        <input placeholder="Search..." value={f.q} onChange={set('q')} />
        <select value={f.type} onChange={set('type')}><option value="">All types</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={f.platform} onChange={set('platform')}><option value="">MT4 + MT5</option><option>MT4</option><option>MT5</option></select>
        <select value={f.categoryId} onChange={set('categoryId')}><option value="">All categories</option>{options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        {!codebase && <select value={f.free} onChange={set('free')}><option value="">Free + paid</option><option value="true">Free only</option><option value="false">Paid only</option></select>}
        <select value={f.sort} onChange={set('sort')}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      {err && <div className="note err">{err}</div>}
      <div className="cards three">
        {!data && !err && [0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="panel card skel" />)}
        {data?.items.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
      {data?.items.length === 0 && <div className="panel muted pad">Kichu pawa jayni.</div>}
      {data && pages > 1 && (
        <div className="pager">
          <button className="btn ghost sm" disabled={f.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>Prev</button>
          <span className="muted">Page {f.page} / {pages} ({data.total} products)</span>
          <button className="btn ghost sm" disabled={f.page >= pages} onClick={() => setF({ ...f, page: f.page + 1 })}>Next</button>
        </div>
      )}
    </div>
  );
}
