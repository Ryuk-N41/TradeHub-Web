import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../App.jsx';

export default function ProductManage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [f, setF] = useState(null);
  const [cats, setCats] = useState([]);
  const [versions, setVersions] = useState([]);
  const [v, setV] = useState({ version: '', changelog: '' });
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = () => {
    api(`/api/codeitems/${id}`).then((p) => setF({
      title: p.title, description: p.description, price: p.price, categoryId: p.categoryId ?? '',
      platform: p.platform, tags: (p.tags || []).join(','), currentVersion: p.currentVersion, status: p.status }))
      .catch((e) => setMsg({ t: 'err', s: e.message }));
    api(`/api/codeitems/${id}/versions`).then(setVersions).catch(() => {});
  };
  useEffect(() => { if (user) { load(); api('/api/categories').then(setCats).catch(() => {}); } }, [id, user]);

  if (!user) return <div className="panel pad"><Link to="/login" className="up">Login koro</Link>.</div>;
  if (!f) return msg ? <div className="note err">{msg.s}</div> : <div className="panel card skel" />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const options = cats.flatMap((c) => [c, ...(c.children || []).map((x) => ({ ...x, name: `— ${x.name}` }))]);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api(`/api/codeitems/${id}`, { method: 'PUT', body: JSON.stringify({
        title: f.title, description: f.description, price: +f.price, categoryId: f.categoryId ? +f.categoryId : null,
        platform: f.platform, tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean) }) });
      setMsg({ t: 'ok', s: 'Save hoyeche' });
    } catch (err) { setMsg({ t: 'err', s: err.message }); }
  };

  const upload = async (e) => {
    e.preventDefault();
    if (!file) { setMsg({ t: 'err', s: 'File select koro' }); return; }
    const fd = new FormData();
    fd.append('version', v.version); fd.append('changelog', v.changelog); fd.append('file', file);
    try {
      await api(`/api/codeitems/${id}/versions`, { method: 'POST', body: fd });
      setMsg({ t: 'ok', s: 'Notun version upload hoyeche, buyer der notification gese' }); setV({ version: '', changelog: '' }); setFile(null); load();
    } catch (err) { setMsg({ t: 'err', s: err.message }); }
  };

  return (
    <div className="stack">
      <Link to="/seller" className="muted">← Seller dashboard</Link>
      <h2>Manage product <span className={`chip st-${f.status}`}>{f.status}</span></h2>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      <div className="detail">
        <form className="panel stack" onSubmit={save}>
          <h3>Details</h3>
          <input required value={f.title} onChange={set('title')} />
          <textarea rows="5" value={f.description} onChange={set('description')} />
          <div className="inline">
            <input type="number" min="0" step="0.01" value={f.price} onChange={set('price')} aria-label="Price" />
            <select value={f.platform} onChange={set('platform')}><option>Both</option><option>MT4</option><option>MT5</option></select>
            <select value={f.categoryId} onChange={set('categoryId')}><option value="">Category</option>{options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </div>
          <input placeholder="Tags: rsi,scalping" value={f.tags} onChange={set('tags')} />
          <button className="btn sm">Save</button>
        </form>
        <aside className="panel stack">
          <h3>New version (current v{f.currentVersion})</h3>
          <form className="stack" onSubmit={upload}>
            <input required placeholder="Version, jemon 1.1" value={v.version} onChange={(e) => setV({ ...v, version: e.target.value })} />
            <textarea rows="3" placeholder="Changelog" value={v.changelog} onChange={(e) => setV({ ...v, changelog: e.target.value })} />
            <input type="file" accept=".mq5,.ex5,.mq4,.ex4,.mqh,.zip" onChange={(e) => setFile(e.target.files[0])} />
            <button className="btn sm">Upload version</button>
          </form>
          {versions.map((x) => <div className="row" key={x.id}><span>v{x.version}<br /><span className="muted">{x.changelog}</span></span><span className="muted">{new Date(x.createdAt).toLocaleDateString()}</span></div>)}
        </aside>
      </div>
    </div>
  );
}
