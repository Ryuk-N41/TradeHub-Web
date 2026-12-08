import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BASE, api, download, post } from '../api.js';
import { useAuth } from '../App.jsx';
import { ProductCard, money } from './Market.jsx';

export default function Product() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [p, setP] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [msg, setMsg] = useState(null);
  const [rv, setRv] = useState({ rating: 5, comment: '' });
  const [imgs, setImgs] = useState([]);
  const [cmts, setCmts] = useState([]);
  const [cbody, setCbody] = useState('');

  const load = () => {
    api(`/api/codeitems/${id}`).then(setP).catch((e) => setMsg({ t: 'err', s: e.message }));
    api(`/api/codeitems/${id}/reviews`).then(setReviews).catch(() => {});
    api(`/api/recommendations/related/${id}?limit=4`).then(setRelated).catch(() => {});
    api(`/api/codeitems/${id}/images`).then(setImgs).catch(() => {});
    api(`/api/codeitems/${id}/comments`).then(setCmts).catch(() => {});
  };
  useEffect(() => { setP(null); setMsg(null); load(); }, [id]);

  const act = async (fn, ok) => {
    if (!user) { nav('/login'); return; }
    try { const r = await fn(); setMsg({ t: 'ok', s: ok(r) }); load(); } catch (e) { setMsg({ t: 'err', s: e.message }); }
  };

  if (!p) return msg ? <div className="note err">{msg.s}</div> : <div className="panel card skel" />;
  const canGet = p.price === 0 || p.purchased;
  const isOwner = user && p.author?.id === user.id;
  const upload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData(); fd.append('file', file);
    act(() => api(`/api/codeitems/${id}/images`, { method: 'POST', body: fd }), () => 'Screenshot upload hoyeche');
  };

  return (
    <div className="stack">
      <Link to="/market" className="muted">← Marketplace</Link>
      <div className="detail">
        <section className="panel stack">
          {imgs.length > 0 && <div className="gallery">{imgs.map((i) => <img key={i.id} alt="Screenshot" src={BASE + i.url} />)}</div>}
          <h2>{p.title}{p.isVerified && <span className="chip">Verified</span>}</h2>
          <span className="muted">{p.type} · {p.platform} · v{p.currentVersion} · {p.category || 'Uncategorized'}</span>
          <div className="tags">{p.tags?.map((t) => <span key={t} className="chip">{t}</span>)}</div>
          <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{p.description || 'No description.'}</p>
          <span className="muted">{p.downloads} downloads · {p.favorites} favorites · {p.rating ? `★ ${p.rating.toFixed(1)} (${p.reviewCount})` : 'No reviews'}</span>
        </section>
        <aside className="panel stack">
          <div className="price">{money(p.price)}</div>
          {canGet
            ? <button className="btn" onClick={() => act(() => download(`/api/codeitems/${id}/download`, p.title), () => 'Download shuru hoyeche')}>Download</button>
            : <button className="btn" onClick={() => act(() => post(`/api/codeitems/${id}/buy`), (r) => `Kena hoyeche. License key: ${r.licenseKey}`)}>Buy now</button>}
          <button className="btn ghost" onClick={() => act(() => post(`/api/codeitems/${id}/favorite`), (r) => (r.favorited ? 'Favorite e add hoyeche' : 'Favorite theke soriyeche'))}>Favorite</button>
          <button className="link" onClick={() => { const r = window.prompt('Report er karon?'); if (r) act(() => post('/api/reports', { targetType: 'CodeItem', targetId: +id, reason: r }), () => 'Report pathano hoyeche'); }}>Report this product</button>
          {isOwner && <label className="muted">Screenshot add koro (jpg/png/webp, max 5MB)<input type="file" accept="image/*" onChange={upload} /></label>}
          {p.author && <Link to={`/sellers/${p.author.id}`} className="muted">Seller: {p.author.name}{p.author.verified && ' ✓'}</Link>}
          {p.purchased && <Link to="/purchases" className="muted">License key: My purchases e dekho</Link>}
          {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
        </aside>
      </div>

      <section className="panel stack">
        <h3>Reviews</h3>
        {reviews.map((r) => <div key={r.id} className="row"><span>{'★'.repeat(r.rating)} <span className="muted">{r.user}</span></span><span className="muted">{r.comment}</span></div>)}
        {reviews.length === 0 && <span className="muted">Ekhono review nai.</span>}
        {user && (
          <form className="inline" onSubmit={(e) => { e.preventDefault(); act(() => post(`/api/codeitems/${id}/reviews`, rv), () => 'Review save hoyeche'); }}>
            <select value={rv.rating} onChange={(e) => setRv({ ...rv, rating: +e.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select>
            <input placeholder="Tomar review..." value={rv.comment} onChange={(e) => setRv({ ...rv, comment: e.target.value })} />
            <button className="btn sm">Submit</button>
          </form>
        )}
      </section>

      <section className="panel stack">
        <h3>Comments ({cmts.length})</h3>
        {cmts.map((c) => (
          <div key={c.id} className="row">
            <span><b>{c.user}</b> <span className="muted">{new Date(c.createdAt).toLocaleDateString()}</span><br />{c.body}</span>
            {user && c.userId === user.id && <button className="link" onClick={() => act(() => api(`/api/codeitems/${id}/comments/${c.id}`, { method: 'DELETE' }), () => 'Comment muche geche')}>delete</button>}
          </div>
        ))}
        {user && (
          <form className="inline" onSubmit={(e) => { e.preventDefault(); if (cbody.trim()) act(() => post(`/api/codeitems/${id}/comments`, { body: cbody }).then(() => setCbody('')), () => 'Comment dewa hoyeche'); }}>
            <input placeholder="Prosno ba comment..." value={cbody} onChange={(e) => setCbody(e.target.value)} /><button className="btn sm">Send</button>
          </form>
        )}
      </section>

      {related.length > 0 && (
        <section><h3>Related</h3><div className="cards">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>
      )}
    </div>
  );
}
