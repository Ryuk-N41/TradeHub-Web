import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';
import { money } from './Market.jsx';

export function FreelanceList() {
  const { user } = useAuth();
  const [status, setStatus] = useState('Open');
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');
  const load = () => api(`/api/freelance?status=${status}`).then(setList).catch((e) => setMsg(e.message));
  useEffect(() => { setList(null); load(); }, [status]);
  const create = async (e) => {
    e.preventDefault();
    try { await post('/api/freelance', { ...form, budget: +form.budget }); setForm(null); setMsg(''); load(); } catch (err) { setMsg(err.message); }
  };
  return (
    <div className="stack">
      <div className="head"><h2>Freelance</h2>
        <span className="inline">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>{['Open', 'InProgress', 'Completed', 'Disputed', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}</select>
          {user && <button className="btn sm" onClick={() => setForm(form ? null : { title: '', description: '', budget: '' })}>Post a job</button>}
        </span>
      </div>
      {msg && <div className="note err">{msg}</div>}
      {form && (
        <form className="panel stack" onSubmit={create}>
          <input required placeholder="Job title (jemon: MT5 EA lagbe)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea required rows="4" placeholder="Ki kaj, requirement..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="inline"><input required type="number" min="1" step="0.01" placeholder="Budget ($)" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /><button className="btn sm">Post</button></div>
        </form>
      )}
      <div className="panel">
        {list?.map((j) => (
          <Link to={`/freelance/${j.id}`} className="row" key={j.id}>
            <span><b>{j.title}</b> <span className="muted">by {j.client} · {new Date(j.createdAt).toLocaleDateString()}</span></span>
            <span><b>{money(j.budget)}</b> <span className="muted">{j.offerCount} offers</span></span>
          </Link>
        ))}
        {list?.length === 0 && <div className="muted pad">Kono job nai.</div>}
      </div>
    </div>
  );
}

export function FreelanceDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [j, setJ] = useState(null);
  const [offers, setOffers] = useState([]);
  const [chat, setChat] = useState([]);
  const [offer, setOffer] = useState({ price: '', message: '' });
  const [body, setBody] = useState('');
  const [rv, setRv] = useState({ rating: 5, comment: '' });
  const [msg, setMsg] = useState(null);

  const isClient = user && j && j.clientId === user.id;
  const isDev = user && j && j.developerId === user.id;

  const load = () => api(`/api/freelance/${id}`).then(setJ).catch((e) => setMsg({ t: 'err', s: e.message }));
  useEffect(() => { setJ(null); load(); }, [id, user]);
  useEffect(() => {
    if (!j || !user) return;
    if (isClient && j.status === 'Open') api(`/api/freelance/${id}/offers`).then(setOffers).catch(() => {});
    if ((isClient || isDev) && j.status !== 'Open' && j.status !== 'Cancelled') {
      const l = () => api(`/api/freelance/${id}/messages`).then(setChat).catch(() => {});
      l(); const t = setInterval(l, 5000); return () => clearInterval(t);
    }
  }, [j?.status, user]);

  const run = async (fn, ok) => { try { await fn(); setMsg({ t: 'ok', s: ok }); load(); } catch (e) { setMsg({ t: 'err', s: e.message }); } };
  if (!j) return msg ? <div className="note err">{msg.s}</div> : <div className="panel card skel" />;

  return (
    <div className="stack">
      <Link to="/freelance" className="muted">← Freelance</Link>
      <div className="detail">
        <section className="panel stack">
          <h2>{j.title} <span className={`chip st-${j.status}`}>{j.status}</span></h2>
          <span className="muted">Client: {j.client}{j.developer && ` · Developer: ${j.developer}`}</span>
          <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{j.description}</p>

          {isClient && j.status === 'Open' && (
            <>
              <h3>Offers ({offers.length})</h3>
              {offers.map((o) => (
                <div className="row" key={o.id}>
                  <span><b>{o.developer}</b> <span className="muted">{o.message}</span></span>
                  <span className="inline"><b>{money(o.price)}</b><button className="btn sm" onClick={() => run(() => post(`/api/freelance/${id}/offers/${o.id}/accept`), 'Offer accept, taka escrow te gese')}>Accept</button></span>
                </div>
              ))}
              {offers.length === 0 && <span className="muted">Ekhono offer nai.</span>}
            </>
          )}

          {(isClient || isDev) && ['InProgress', 'Completed', 'Disputed'].includes(j.status) && (
            <>
              <h3>Chat</h3>
              <div className="chat">{chat.map((m) => <div key={m.id} className={m.senderId === user.id ? 'bubble me' : 'bubble'}>{m.body}</div>)}</div>
              <form className="inline" onSubmit={(e) => { e.preventDefault(); if (body.trim()) run(() => post(`/api/freelance/${id}/messages`, { body }).then(() => setBody('')), 'Message pathano hoyeche'); }}>
                <input placeholder="Message..." value={body} onChange={(e) => setBody(e.target.value)} /><button className="btn sm">Send</button>
              </form>
            </>
          )}
        </section>

        <aside className="panel stack">
          <div className="price">{money(j.budget)}</div>
          {j.escrowAmount > 0 && <span className="muted">Escrow te hold: {money(j.escrowAmount)}</span>}
          {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}

          {!user && <Link className="btn" to="/login">Login koro</Link>}
          {user && !isClient && j.status === 'Open' && (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/freelance/${id}/offers`, { price: +offer.price, message: offer.message }), 'Offer pathano hoyeche'); }}>
              <input required type="number" min="1" step="0.01" placeholder="Tomar price ($)" value={offer.price} onChange={(e) => setOffer({ ...offer, price: e.target.value })} />
              <textarea rows="3" placeholder="Kivabe korbe..." value={offer.message} onChange={(e) => setOffer({ ...offer, message: e.target.value })} />
              <button className="btn">Send offer</button>
            </form>
          )}
          {isClient && j.status === 'Open' && <button className="btn ghost" onClick={() => run(() => post(`/api/freelance/${id}/cancel`), 'Job cancel')}>Cancel job</button>}
          {isClient && j.status === 'InProgress' && <button className="btn" onClick={() => run(() => post(`/api/freelance/${id}/complete`), 'Complete, developer payment pabe')}>Approve & release payment</button>}
          {(isClient || isDev) && j.status === 'InProgress' && (
            <button className="btn ghost" onClick={() => { const r = window.prompt('Dispute er karon?'); if (r) run(() => post(`/api/freelance/${id}/dispute`, { reason: r }), 'Dispute khola hoyeche, admin dekhbe'); }}>Open dispute</button>
          )}
          {(isClient || isDev) && j.status === 'Completed' && (
            <form className="stack" onSubmit={(e) => { e.preventDefault(); run(() => post(`/api/freelance/${id}/review`, rv), 'Review dewa hoyeche'); }}>
              <select value={rv.rating} onChange={(e) => setRv({ ...rv, rating: +e.target.value })}>{[5, 4, 3, 2, 1].map((x) => <option key={x}>{x}</option>)}</select>
              <input placeholder="Review" value={rv.comment} onChange={(e) => setRv({ ...rv, comment: e.target.value })} />
              <button className="btn ghost">Leave review</button>
            </form>
          )}
          {j.status === 'Disputed' && <span className="muted">Admin dispute dekhche, Admin page > Disputes tab e resolve hobe.</span>}
        </aside>
      </div>
    </div>
  );
}
