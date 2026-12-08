import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Notifications() {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  const load = () => api('/api/notifications').then(setList).catch(() => setList([]));
  useEffect(() => { if (user) load(); }, [user]);

  if (!user) return <div className="panel pad">Notification dekhte <Link to="/login" className="up">login koro</Link>.</div>;

  const read = async (n) => { if (!n.isRead) { await post(`/api/notifications/${n.id}/read`); load(); } };
  const readAll = async () => { await post('/api/notifications/read-all'); load(); };

  return (
    <div className="stack">
      <div className="head"><h2>Notifications</h2><button className="btn ghost sm" onClick={readAll}>Mark all read</button></div>
      <div className="panel">
        {list?.map((n) => (
          <Link key={n.id} to={n.link || '/'} onClick={() => read(n)} className="row">
            <span style={{ fontWeight: n.isRead ? 400 : 700 }}>{!n.isRead && <span className="dot" />}{n.message}</span>
            <span className="muted">{new Date(n.createdAt).toLocaleString()}</span>
          </Link>
        ))}
        {list?.length === 0 && <div className="muted pad">Kono notification nai.</div>}
      </div>
    </div>
  );
}
