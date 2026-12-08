import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Messages() {
  const { user } = useAuth();
  const [inbox, setInbox] = useState([]);
  const [peer, setPeer] = useState(null);
  const [thread, setThread] = useState([]);
  const [body, setBody] = useState('');
  const [q, setQ] = useState('');
  const [found, setFound] = useState([]);
  const [err, setErr] = useState('');
  const end = useRef();

  const loadInbox = () => api('/api/messages').then(setInbox).catch(() => {});
  const loadThread = () => peer && api(`/api/messages/with/${peer.id}`).then(setThread).catch(() => {});

  useEffect(() => { if (user) loadInbox(); }, [user]);
  useEffect(() => {
    const h = () => { loadInbox(); loadThread(); };
    window.addEventListener('tradehub:message', h);
    return () => window.removeEventListener('tradehub:message', h);
  }, [peer]);
  useEffect(() => {
    if (!peer) return;
    loadThread();
    const id = setInterval(() => { loadThread(); loadInbox(); }, 5000);
    return () => clearInterval(id);
  }, [peer]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [thread]);
  useEffect(() => {
    if (q.trim().length < 2) { setFound([]); return; }
    const t = setTimeout(() => api(`/api/search?q=${encodeURIComponent(q.trim())}&limit=5`)
      .then((r) => setFound(r.users.filter((u) => u.id !== user?.id))).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [q]);

  if (!user) return <div className="panel pad">Message dekhte <Link to="/login" className="up">login koro</Link>.</div>;

  const send = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    try { await post('/api/messages', { toUserId: peer.id, body }); setBody(''); setErr(''); loadThread(); loadInbox(); } catch (x) { setErr(x.message); }
  };
  const block = async () => {
    if (!window.confirm(`${peer.name} ke block/unblock korbe?`)) return;
    try { const r = await post(`/api/messages/block/${peer.id}`); setErr(r.blocked ? 'Block kora hoyeche' : 'Unblock kora hoyeche'); } catch (x) { setErr(x.message); }
  };
  const open = (id, name) => { setPeer({ id, name }); setQ(''); setFound([]); };

  return (
    <div className="stack">
      <h2>Messages</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '280px minmax(0,1fr)', gap: 16 }}>
        <section className="panel stack">
          <input placeholder="User khojo (nam)..." value={q} onChange={(e) => setQ(e.target.value)} />
          {found.map((u) => <button key={u.id} className="item" onClick={() => open(u.id, u.displayName)}>{u.displayName}<span className="muted">new chat</span></button>)}
          {inbox.map((c) => (
            <button key={c.userId} className="item" onClick={() => open(c.userId, c.name)}>
              <span>{c.name}</span>{c.unread > 0 && <span className="badge">{c.unread}</span>}
            </button>
          ))}
          {inbox.length === 0 && <span className="muted">Kono conversation nai.</span>}
        </section>
        <section className="panel stack">
          {!peer && <span className="muted">Bam dike theke ekjon select koro.</span>}
          {peer && (
            <>
              <div className="head"><b>{peer.name}</b><button className="link" onClick={block}>Block / unblock</button></div>
              <div className="chat">
                {thread.map((m) => <div key={m.id} className={m.senderId === user.id ? 'bubble me' : 'bubble'}>{m.body}<small>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></div>)}
                <div ref={end} />
              </div>
              {err && <div className="note err">{err}</div>}
              <form className="inline" onSubmit={send}><input placeholder="Message likho..." value={body} onChange={(e) => setBody(e.target.value)} /><button className="btn sm">Send</button></form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
