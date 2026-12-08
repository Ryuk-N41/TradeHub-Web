import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, download, post } from '../api.js';
import { useAuth } from '../App.jsx';
import { money } from './Market.jsx';

export default function Purchases() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [sum, setSum] = useState(null);
  const [licenses, setLicenses] = useState([]);
  const [open, setOpen] = useState(null);
  const [acts, setActs] = useState([]);
  const [msg, setMsg] = useState(null);

  const load = () => {
    api('/api/purchases?size=50').then(setData).catch((e) => setMsg({ t: 'err', s: e.message }));
    api('/api/purchases/summary').then(setSum).catch(() => {});
    api('/api/licenses').then(setLicenses).catch(() => {});
  };
  useEffect(() => { if (user) load(); }, [user]);
  if (!user) return <div className="panel pad">Purchase history dekhte <Link to="/login" className="up">login koro</Link>.</div>;

  const lic = (key) => licenses.find((l) => l.key === key);
  const toggle = async (l) => {
    if (open === l.id) { setOpen(null); return; }
    setOpen(l.id);
    api(`/api/licenses/${l.id}/activations`).then(setActs).catch(() => setActs([]));
  };
  const free = async (l, a) => {
    try { await api(`/api/licenses/${l.id}/activations/${a.id}`, { method: 'DELETE' }); toggle({ id: -1 }); setOpen(l.id); setActs(acts.filter((x) => x.id !== a.id)); load(); }
    catch (e) { setMsg({ t: 'err', s: e.message }); }
  };
  const refund = async (p) => {
    const r = window.prompt('Refund er karon?');
    if (!r) return;
    try { await post('/api/refunds', { purchaseId: p.id, reason: r }); setMsg({ t: 'ok', s: 'Refund request pathano hoyeche' }); }
    catch (e) { setMsg({ t: 'err', s: e.message }); }
  };
  const copy = (key) => navigator.clipboard?.writeText(key).then(() => setMsg({ t: 'ok', s: 'License key copy hoyeche' }));

  return (
    <div className="stack">
      <h2>My purchases</h2>
      {sum && <div className="stats"><div className="panel stat"><span className="muted">Products</span><b>{sum.count}</b></div><div className="panel stat"><span className="muted">Total spent</span><b>{money(sum.totalSpent)}</b></div></div>}
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      <div className="panel">
        {data?.items.map((p) => {
          const l = lic(p.licenseKey);
          return (
            <div key={p.id} className="stack" style={{ padding: '12px 0', borderTop: '1px solid var(--line)' }}>
              <div className="head">
                <span><Link to={`/market/${p.productId}`}><b>{p.title}</b></Link> <span className="muted">{p.type} · {p.platform} · bought v{p.purchasedVersion} · {new Date(p.purchasedAt).toLocaleDateString()}</span>
                  {p.updateAvailable && <span className="chip">Update v{p.currentVersion}</span>}
                  {p.refundedAt ? <span className="chip st-Rejected">Refunded</span> : <button className="link" onClick={() => refund(p)}>Request refund</button>}</span>
                <span className="inline"><b>{money(p.pricePaid)}</b>
                  <button className="btn sm" onClick={() => download(`/api/codeitems/${p.productId}/download`, p.title).catch((e) => setMsg({ t: 'err', s: e.message }))}>Download</button></span>
              </div>
              {l && (
                <div className="inline">
                  <code style={{ background: '#0d1527', padding: '6px 10px', borderRadius: 8 }}>{l.key}</code>
                  <button className="btn ghost sm" onClick={() => copy(l.key)}>Copy</button>
                  <button className="btn ghost sm" onClick={() => toggle(l)}>{l.activationsUsed}/{l.maxActivations} accounts</button>
                  {l.isRevoked && <span className="chip st-Rejected">Revoked</span>}
                </div>
              )}
              {l && open === l.id && (
                <div className="stack">
                  {acts.map((a) => <div className="row" key={a.id}><span>Account {a.accountNumber} <span className="muted">{a.broker ?? ''} · last seen {new Date(a.lastSeenAt).toLocaleString()}</span></span><button className="link" onClick={() => free(l, a)}>deactivate</button></div>)}
                  {acts.length === 0 && <span className="muted">Kono account activate kora nai.</span>}
                </div>
              )}
            </div>
          );
        })}
        {data?.items.length === 0 && <div className="muted pad">Ekhono kichu kino ni. <Link to="/market" className="up">Marketplace</Link></div>}
      </div>
    </div>
  );
}
