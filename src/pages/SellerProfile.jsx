import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../App.jsx';
import { ProductCard } from './Market.jsx';
import FollowButton from '../Follow.jsx';

export default function SellerProfile() {
  const { id } = useParams();
  const { user, setUser } = useAuth();
  const [p, setP] = useState(null);
  const [products, setProducts] = useState([]);
  const [signals, setSignals] = useState([]);
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState(null);
  const mine = user?.id === id;

  const load = () => {
    api(`/api/sellers/${id}`).then(setP).catch((e) => setMsg({ t: 'err', s: e.message }));
    api(`/api/sellers/${id}/products?size=12`).then((r) => setProducts(r.items)).catch(() => {});
    api(`/api/sellers/${id}/signals`).then(setSignals).catch(() => {});
  };
  useEffect(() => { setP(null); load(); }, [id]);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api('/api/auth/me', { method: 'PUT', body: JSON.stringify(edit) });
      setUser({ ...user, ...edit }); setEdit(null); setMsg({ t: 'ok', s: 'Profile update hoyeche' }); load();
    } catch (err) { setMsg({ t: 'err', s: err.message }); }
  };

  if (!p) return msg ? <div className="note err">{msg.s}</div> : <div className="panel card skel" />;
  const s = p.stats;
  return (
    <div className="stack">
      <section className="panel stack">
        <div className="head">
          <h2>{p.displayName} {p.verified && <span className="chip">Verified seller</span>}</h2>
          <FollowButton userId={id} />
          {mine && <button className="btn ghost sm" onClick={() => setEdit(edit ? null : { displayName: p.displayName, bio: p.bio ?? '', website: p.website ?? '', country: p.country ?? '' })}>Edit profile</button>}
        </div>
        <span className="muted">{p.country && `${p.country} · `}Joined {new Date(p.joinedAt).toLocaleDateString()}{p.website && <> · <a href={p.website} target="_blank" rel="noreferrer" className="up">{p.website}</a></>}</span>
        {p.bio && <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{p.bio}</p>}
        {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
        {edit && (
          <form className="stack" onSubmit={save}>
            <input required value={edit.displayName} onChange={(e) => setEdit({ ...edit, displayName: e.target.value })} placeholder="Name" />
            <textarea rows="3" value={edit.bio} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} placeholder="Bio" />
            <div className="inline"><input value={edit.website} onChange={(e) => setEdit({ ...edit, website: e.target.value })} placeholder="Website" /><input value={edit.country} onChange={(e) => setEdit({ ...edit, country: e.target.value })} placeholder="Country" /></div>
            <button className="btn sm">Save</button>
          </form>
        )}
      </section>
      <div className="stats">
        <div className="panel stat"><span className="muted">Products</span><b>{s.products}</b></div>
        <div className="panel stat"><span className="muted">Sales</span><b>{s.sales}</b></div>
        <div className="panel stat"><span className="muted">Rating</span><b>{s.rating ? `★ ${s.rating.toFixed(1)}` : '-'}</b></div>
        <div className="panel stat"><span className="muted">Freelance jobs done</span><b>{s.freelanceJobsDone}</b></div>
      </div>
      {signals.length > 0 && (
        <section className="panel"><h3>Signals</h3>
          {signals.map((x) => <Link to={`/signals/${x.id}`} className="row" key={x.id}><span>{x.name}</span><span className={x.gainPercent >= 0 ? 'up' : 'dn'}>{x.gainPercent}% · {x.subscribers} subscribers</span></Link>)}
        </section>
      )}
      <section><h3>Products</h3>
        <div className="cards">{products.map((x) => <ProductCard key={x.id} p={x} />)}</div>
        {products.length === 0 && <div className="panel muted pad">Kono approved product nai.</div>}
      </section>
    </div>
  );
}
