import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';
import FollowButton from '../Follow.jsx';

export function ArticleList() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState('');
  const load = () => api(`/api/articles?q=${encodeURIComponent(q)}`).then(setList).catch((e) => setMsg(e.message));
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [q]);
  const create = async (e) => {
    e.preventDefault();
    try { await post('/api/articles', form); setForm(null); setMsg(''); load(); } catch (err) { setMsg(err.message); }
  };
  return (
    <div className="stack">
      <div className="head"><h2>Articles</h2>{user && <button className="btn sm" onClick={() => setForm(form ? null : { title: '', body: '' })}>Write article</button>}</div>
      {msg && <div className="note err">{msg}</div>}
      {form && (
        <form className="panel stack" onSubmit={create}>
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea required rows="10" placeholder="Article likho..." value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          <button className="btn sm">Publish</button>
        </form>
      )}
      <input placeholder="Search articles..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="panel">
        {list?.map((a) => (
          <Link to={`/articles/${a.id}`} className="row" key={a.id}>
            <span><b>{a.title}</b><br /><span className="muted">{a.excerpt}</span></span>
            <span className="muted">{a.author} · {a.views} views · {a.likes} likes</span>
          </Link>
        ))}
        {list?.length === 0 && <div className="muted pad">Kono article nai.</div>}
      </div>
    </div>
  );
}

export function ArticleView() {
  const { id } = useParams();
  const { user } = useAuth();
  const [a, setA] = useState(null);
  const [msg, setMsg] = useState('');
  const [cmts, setCmts] = useState([]);
  const nav = useNavigate();
  const [edit, setEdit] = useState(null);
  const [cbody, setCbody] = useState('');
  const loadC = () => api(`/api/articles/${id}/comments`).then(setCmts).catch(() => {});
  useEffect(() => { loadC(); }, [id]);
  const load = () => api(`/api/articles/${id}`).then(setA).catch((e) => setMsg(e.message));
  useEffect(() => { setA(null); load(); }, [id]);
  const like = async () => {
    if (!user) { setMsg('Like dite login koro'); return; }
    try { await post('/api/likes/toggle', { targetType: 'Article', targetId: +id }); load(); } catch (e) { setMsg(e.message); }
  };
  const saveEdit = async (e) => {
    e.preventDefault();
    try { await api(`/api/articles/${id}`, { method: 'PUT', body: JSON.stringify(edit) }); setEdit(null); load(); } catch (x) { setMsg(x.message); }
  };
  const del = async () => {
    if (!window.confirm('Article delete korbe?')) return;
    try { await api(`/api/articles/${id}`, { method: 'DELETE' }); nav('/articles'); } catch (x) { setMsg(x.message); }
  };
  if (!a) return msg ? <div className="note err">{msg}</div> : <div className="panel card skel" />;
  return (
    <div className="stack">
      <Link to="/articles" className="muted">← Articles</Link>
      <article className="panel stack">
        <h2>{a.title}</h2>
        <span className="muted">{a.author} · {new Date(a.createdAt).toLocaleDateString()} · {a.views} views</span>
        <FollowButton userId={a.authorId} />
        {edit ? (
          <form className="stack" onSubmit={saveEdit}>
            <input required value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
            <textarea required rows="10" value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} />
            <div className="inline"><button className="btn sm">Save</button><button type="button" className="link" onClick={() => setEdit(null)}>Cancel</button></div>
          </form>
        ) : <p style={{ whiteSpace: 'pre-wrap', margin: 0, lineHeight: 1.7 }}>{a.body}</p>}
        <div className="inline">
          <button className="btn ghost sm" onClick={like}>♡ {a.likes}</button>
          {user && a.authorId === user.id && !edit && <button className="link" onClick={() => setEdit({ title: a.title, body: a.body })}>Edit</button>}
          {user && (a.authorId === user.id || user.isAdmin) && <button className="link" onClick={del}>Delete</button>}
        </div>
      </article>
      {msg && <div className="note err">{msg}</div>}
      <section className="panel stack">
        <h3>{cmts.length} comments</h3>
        {cmts.map((c) => (
          <div className="row" key={c.id}>
            <span><b>{c.user}</b> <span className="muted">{new Date(c.createdAt).toLocaleDateString()}</span><br />{c.body}</span>
            {user && c.userId === user.id && <button className="link" onClick={async () => { await api(`/api/articles/${id}/comments/${c.id}`, { method: 'DELETE' }); loadC(); }}>delete</button>}
          </div>
        ))}
        {user ? (
          <form className="inline" onSubmit={async (e) => { e.preventDefault(); if (!cbody.trim()) return; try { await post(`/api/articles/${id}/comments`, { body: cbody }); setCbody(''); loadC(); } catch (x) { setMsg(x.message); } }}>
            <input placeholder="Comment likho..." value={cbody} onChange={(e) => setCbody(e.target.value)} /><button className="btn sm">Send</button>
          </form>
        ) : <span className="muted">Comment korte login koro.</span>}
      </section>
    </div>
  );
}
