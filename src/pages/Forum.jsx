import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

const ago = (s) => new Date(s).toLocaleString();

export function ForumList() {
  const { user } = useAuth();
  const [cats, setCats] = useState([]);
  const [cat, setCat] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => { api('/api/forum/categories').then(setCats).catch(() => {}); }, []);
  const load = () => {
    const p = new URLSearchParams({ page, size: 15 });
    if (cat) p.set('categoryId', cat);
    api(`/api/forum?${p}`).then(setData).catch((e) => setMsg(e.message));
  };
  useEffect(load, [cat, page]);

  const create = async (e) => {
    e.preventDefault();
    try {
      await post('/api/forum', { title: form.title, body: form.body, categoryId: form.categoryId ? +form.categoryId : null,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) });
      setForm(null); setMsg(''); load();
    } catch (err) { setMsg(err.message); }
  };

  return (
    <div className="stack">
      <div className="head"><h2>Forum</h2>
        {user && <button className="btn sm" onClick={() => setForm(form ? null : { title: '', body: '', categoryId: '', tags: '' })}>New topic</button>}
      </div>
      {msg && <div className="note err">{msg}</div>}
      {form && (
        <form className="panel stack" onSubmit={create}>
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea required rows="5" placeholder="Tomar kotha..." value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          <div className="inline">
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}><option value="">Category</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <input placeholder="Tags: ea,rsi" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            <button className="btn sm">Post</button>
          </div>
        </form>
      )}
      <div className="tags">
        <button className={`btn sm ${cat === '' ? '' : 'ghost'}`} onClick={() => { setCat(''); setPage(1); }}>All</button>
        {cats.map((c) => <button key={c.id} className={`btn sm ${cat === String(c.id) ? '' : 'ghost'}`} onClick={() => { setCat(String(c.id)); setPage(1); }}>{c.name} ({c.topics})</button>)}
      </div>
      <div className="panel">
        {data?.items.map((t) => (
          <Link to={`/forum/${t.id}`} className="row" key={t.id}>
            <span>{t.isPinned && '📌 '}{t.isLocked && '🔒 '}<b>{t.title}</b><span className="muted"> · {t.category} · {t.author} · {ago(t.createdAt)}</span></span>
            <span className="muted">{t.replies} replies · {t.likes} likes · {t.views} views</span>
          </Link>
        ))}
        {data?.items.length === 0 && <div className="muted pad">Kono topic nai.</div>}
      </div>
      {data && data.total > data.size && (
        <div className="pager">
          <button className="btn ghost sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span className="muted">Page {page}</span>
          <button className="btn ghost sm" disabled={page * data.size >= data.total} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}

export function Topic() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [t, setT] = useState(null);
  const [body, setBody] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => api(`/api/forum/${id}`).then(setT).catch((e) => setMsg(e.message));
  useEffect(() => { setT(null); load(); }, [id]);

  const like = async (type, targetId) => { try { await post('/api/likes/toggle', { targetType: type, targetId }); load(); } catch (e) { setMsg(e.message); } };
  const comment = async (e) => {
    e.preventDefault();
    try { await post(`/api/forum/${id}/comments`, { body }); setBody(''); setMsg(''); load(); } catch (err) { setMsg(err.message); }
  };

  if (!t) return msg ? <div className="note err">{msg}</div> : <div className="panel card skel" />;
  return (
    <div className="stack">
      <Link to="/forum" className="muted">← Forum</Link>
      <section className="panel stack">
        <h2>{t.title}</h2>
        <span className="muted">{t.category} · {t.author} · {ago(t.createdAt)} · {t.views} views</span>
        <div className="tags">{t.tags?.map((x) => <span key={x} className="chip">{x}</span>)}</div>
        <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{t.body}</p>
        <div className="inline">
          <button className="btn ghost sm" onClick={() => user ? like('Topic', t.id) : setMsg('Like dite login koro')}>{t.likedByMe ? '♥' : '♡'} {t.likes}</button>
          {user && <button className="link" onClick={async () => { const r = window.prompt('Report er karon?'); if (r) { try { await post('/api/reports', { targetType: 'Topic', targetId: t.id, reason: r }); setMsg('Report pathano hoyeche'); } catch (e) { setMsg(e.message); } } }}>Report</button>}
          {user && t.authorId === user.id && <button className="link" onClick={async () => { if (window.confirm('Topic delete korbe?')) { await api(`/api/forum/${id}`, { method: 'DELETE' }); nav('/forum'); } }}>Delete</button>}
          {user?.isAdmin && <button className="link" onClick={async () => { await post(`/api/forum/${id}/pin`); load(); }}>{t.isPinned ? 'Unpin' : 'Pin'}</button>}
          {user?.isAdmin && <button className="link" onClick={async () => { await post(`/api/forum/${id}/lock`); load(); }}>{t.isLocked ? 'Unlock' : 'Lock'}</button>}
        </div>
      </section>
      {msg && <div className="note err">{msg}</div>}
      <section className="panel stack">
        <h3>{t.comments.length} comments</h3>
        {t.comments.map((c) => (
          <div key={c.id} className="row">
            <span><b>{c.author}</b> <span className="muted">{ago(c.createdAt)}</span><br />{c.body}</span>
            <button className="link" onClick={() => user ? like('Comment', c.id) : setMsg('Like dite login koro')}>♡ {c.likes}</button>
          </div>
        ))}
        {user && !t.isLocked && (
          <form className="inline" onSubmit={comment}>
            <input required placeholder="Comment likho..." value={body} onChange={(e) => setBody(e.target.value)} />
            <button className="btn sm">Send</button>
          </form>
        )}
        {t.isLocked && <span className="muted">Topic locked.</span>}
        {!user && <span className="muted"><Link to="/login" className="up">Login</Link> kore comment koro.</span>}
      </section>
    </div>
  );
}
