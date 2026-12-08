import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';
import { money } from './Market.jsx';

export default function Favorites() {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  const load = () => api('/api/favorites').then(setList).catch(() => setList([]));
  useEffect(() => { if (user) load(); }, [user]);
  if (!user) return <div className="panel pad"><Link to="/login" className="up">Login koro</Link>.</div>;
  return (
    <div className="stack">
      <h2>Favorites</h2>
      <div className="panel">
        {list?.map((p) => (
          <div className="row" key={p.id}>
            <Link to={`/market/${p.id}`}><b>{p.title}</b> <span className="muted">{p.type} · v{p.currentVersion}</span></Link>
            <span className="inline"><b>{money(p.price)}</b><button className="link" onClick={async () => { await post(`/api/codeitems/${p.id}/favorite`); load(); }}>remove</button></span>
          </div>
        ))}
        {list?.length === 0 && <div className="muted pad">Kono favorite nai.</div>}
      </div>
    </div>
  );
}
