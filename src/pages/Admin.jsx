import { useEffect, useState } from 'react';
import { api, download, post } from '../api.js';
import { useAuth } from '../App.jsx';
import { Link } from 'react-router-dom';
import { money } from './Market.jsx';

const TABS = ['Products', 'Sellers', 'Withdrawals', 'Refunds', 'Reports', 'Disputes', 'Users', 'Categories', 'Contests', 'Emails', 'Audit'];
const PATHS = {
  Products: '/api/admin/products?status=Pending',
  Sellers: '/api/verification/admin/seller?status=Pending',
  Withdrawals: '/api/wallet/admin/withdrawals?status=Pending',
  Reports: '/api/reports?status=Open',
  Users: '/api/admin/users',
  Contests: '/api/contests',
  Disputes: '/api/freelance?status=Disputed',
  Refunds: '/api/refunds?status=Pending',
  Categories: '/api/categories',
  Audit: '/api/admin/audit',
  Emails: '/api/admin/emails?status=Failed',
};

export default function Admin() {
  const { user } = useAuth();
  const [tab, setTab] = useState('Products');
  const [rows, setRows] = useState(null);
  const [stats, setStats] = useState(null);
  const [denied, setDenied] = useState(false);
  const [msg, setMsg] = useState(null);
  const [c, setC] = useState({ name: '', description: '', startsAt: '', endsAt: '', startingBalance: 10000, leverage: 100 });

  const loadStats = () => api('/api/admin/stats').then(setStats).catch(() => setDenied(true));
  const load = () => api(PATHS[tab]).then((r) => setRows(r.items || r)).catch((e) => setMsg({ t: 'err', s: e.message }));
  useEffect(() => { if (user) loadStats(); }, [user]);
  useEffect(() => { if (user && !denied) { setRows(null); load(); } }, [tab, user, denied]);

  if (!user) return <div className="panel pad">Admin e dhukte <Link to="/login" className="up">login koro</Link>.</div>;
  if (denied) return <div className="note err">Eta shudhu admin der jonno.</div>;

  const run = async (fn, ok) => {
    try { await fn(); setMsg({ t: 'ok', s: ok }); load(); loadStats(); } catch (e) { setMsg({ t: 'err', s: e.message }); }
  };
  const put = (path, body) => api(path, { method: 'PUT', body: JSON.stringify(body) });
  const ask = (q) => window.prompt(q) || '';

  const createContest = (e) => {
    e.preventDefault();
    run(() => post('/api/contests', { ...c, startsAt: new Date(c.startsAt).toISOString(), endsAt: new Date(c.endsAt).toISOString(),
      startingBalance: +c.startingBalance, leverage: +c.leverage, maxParticipants: null }), 'Contest toiri hoyeche');
  };

  return (
    <div className="stack">
      <div className="head"><h2>Admin</h2>
        <button className="btn ghost sm" onClick={() => run(() => post('/api/calendar/seed-sample'), 'Sample calendar event add hoyeche')}>Seed sample calendar</button>
      </div>
      {stats && (
        <div className="stats">
          <div className="panel stat"><span className="muted">Pending products</span><b>{stats.pendingProducts}</b></div>
          <div className="panel stat"><span className="muted">Pending withdrawals</span><b>{stats.pendingWithdrawals}</b></div>
          <div className="panel stat"><span className="muted">Open reports</span><b>{stats.openReports}</b></div>
          <div className="panel stat"><span className="muted">Platform fees</span><b>{money(stats.platformFees)}</b></div>
        </div>
      )}
      <div className="tags">{TABS.map((t) => <button key={t} className={`btn sm ${tab === t ? '' : 'ghost'}`} onClick={() => setTab(t)}>{t}</button>)}</div>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}

      {tab === 'Contests' && (
        <form className="panel stack" onSubmit={createContest}>
          <h3>New contest</h3>
          <input required placeholder="Name" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
          <input placeholder="Description" value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} />
          <div className="inline">
            <input type="datetime-local" required value={c.startsAt} onChange={(e) => setC({ ...c, startsAt: e.target.value })} />
            <input type="datetime-local" required value={c.endsAt} onChange={(e) => setC({ ...c, endsAt: e.target.value })} />
          </div>
          <div className="inline">
            <input type="number" placeholder="Starting balance" value={c.startingBalance} onChange={(e) => setC({ ...c, startingBalance: e.target.value })} />
            <input type="number" placeholder="Leverage" value={c.leverage} onChange={(e) => setC({ ...c, leverage: e.target.value })} />
            <button className="btn sm">Create</button>
          </div>
        </form>
      )}

      <div className="panel">
        {rows === null && <div className="muted pad">Loading...</div>}
        {rows?.length === 0 && <div className="muted pad">Kichu nai.</div>}

        {tab === 'Products' && rows?.map((p) => (
          <div className="row" key={p.id}>
            <span><b>{p.title}</b> {p.isVerified && <span className="chip">Verified</span>}<br /><span className="muted">{p.type} · {p.platform} · {money(p.price)} · by {p.author}{p.authorVerified ? ' ✓' : ''}</span></span>
            <span className="inline">
              <button className="btn ghost sm" onClick={() => run(() => download(`/api/codeitems/${p.id}/download`, p.title), 'Download shuru')}>File</button>
              <button className="btn sm" onClick={() => run(() => post(`/api/admin/products/${p.id}/approve`), 'Approved')}>Approve</button>
              <button className="btn ghost sm" onClick={() => { const r = ask('Reject er karon?'); if (r) run(() => post(`/api/admin/products/${p.id}/reject`, { reason: r }), 'Rejected'); }}>Reject</button>
              <button className="btn ghost sm" onClick={() => run(() => post(`/api/admin/products/${p.id}/verify`), 'Verified badge toggle hoyeche')}>Verify</button>
            </span>
          </div>
        ))}

        {tab === 'Sellers' && rows?.map((r) => (
          <div className="row" key={r.id}>
            <span><b>{r.user?.displayName}</b> <span className="muted">{r.user?.email} · {r.products} products · {r.sales} sales</span><br />{r.details}</span>
            <span className="inline">
              <button className="btn sm" onClick={() => run(() => post(`/api/verification/admin/seller/${r.id}/approve`, { note: '' }), 'Approved')}>Approve</button>
              <button className="btn ghost sm" onClick={() => run(() => post(`/api/verification/admin/seller/${r.id}/reject`, { note: ask('Karon?') }), 'Rejected')}>Reject</button>
            </span>
          </div>
        ))}

        {tab === 'Withdrawals' && rows?.map((w) => (
          <div className="row" key={w.id}>
            <span><b>{money(w.amount)}</b> · {w.user} <span className="muted">{w.method}: {w.account}</span></span>
            <span className="inline">
              <button className="btn sm" onClick={() => run(() => post(`/api/wallet/admin/withdrawals/${w.id}/approve`), 'Paid mark kora hoyeche')}>Paid</button>
              <button className="btn ghost sm" onClick={() => run(() => post(`/api/wallet/admin/withdrawals/${w.id}/reject`), 'Rejected, taka ferot')}>Reject</button>
            </span>
          </div>
        ))}

        {tab === 'Reports' && rows?.map((r) => (
          <div className="row" key={r.id}>
            <span><b>{r.targetType} #{r.targetId}</b> <span className="muted">by {r.reporter}</span><br />{r.reason}</span>
            <span className="inline">
              <button className="btn sm" onClick={() => run(() => put(`/api/reports/${r.id}`, { status: 'Resolved' }), 'Resolved')}>Resolve</button>
              <button className="btn ghost sm" onClick={() => run(() => put(`/api/reports/${r.id}`, { status: 'Dismissed' }), 'Dismissed')}>Dismiss</button>
            </span>
          </div>
        ))}

        {tab === 'Users' && rows?.map((u) => (
          <div className="row" key={u.id}>
            <span><b>{u.displayName}</b> <span className="muted">{u.email} {u.emailConfirmed ? '' : '(unconfirmed)'}</span></span>
            <span className="inline">
              <button className="btn ghost sm" onClick={() => { const a = ask('Wallet e koto taka joma korbe?'); if (+a) run(() => post('/api/wallet/admin/credit', { userId: u.id, amount: +a, note: 'Admin credit' }), 'Credit hoyeche'); }}>Credit</button>
              <button className="btn ghost sm" onClick={() => run(() => post(`/api/admin/users/${u.id}/ban`), 'Banned')}>Ban</button>
              <button className="btn ghost sm" onClick={() => run(() => post(`/api/admin/users/${u.id}/unban`), 'Unbanned')}>Unban</button>
            </span>
          </div>
        ))}

        {tab === 'Disputes' && rows?.map((j) => (
          <div className="row" key={j.id}>
            <span><b>{j.title}</b> <span className="muted">{money(j.budget)} · client {j.client}</span></span>
            <span className="inline">
              <Link className="btn ghost sm" to={`/freelance/${j.id}`}>Open</Link>
              <button className="btn sm" onClick={() => { const v = window.prompt('Client koto % ferot pabe? (0-100)'); if (v) run(() => post(`/api/freelance/${j.id}/resolve`, { clientPercent: +v }), 'Dispute resolved'); }}>Resolve</button>
            </span>
          </div>
        ))}

        {tab === 'Refunds' && rows?.map((r) => (
          <div className="row" key={r.id}>
            <span><b>{r.title}</b> <span className="muted">{r.user} · {money(r.pricePaid)} · {new Date(r.purchasedAt).toLocaleDateString()}</span><br />{r.reason}</span>
            <span className="inline">
              <button className="btn sm" onClick={() => run(() => post(`/api/refunds/${r.id}/approve`, { note: '' }), 'Refund approved')}>Approve</button>
              <button className="btn ghost sm" onClick={() => run(() => post(`/api/refunds/${r.id}/reject`, { note: ask('Karon?') }), 'Rejected')}>Reject</button>
            </span>
          </div>
        ))}

        {tab === 'Categories' && (
          <div className="stack pad">
            <button className="btn sm" onClick={() => { const name = ask('Category nam?'); if (name) run(() => post('/api/categories', { name, description: '', parentId: null, sortOrder: 99 }), 'Category toiri hoyeche'); }}>Add category</button>
            {rows?.map((c) => <div key={c.id}><b>{c.name}</b> <span className="muted">{c.products} products{c.children?.length ? ` · ${c.children.map((x) => x.name).join(', ')}` : ''}</span></div>)}
          </div>
        )}

        {tab === 'Audit' && rows?.map((a) => (
          <div className="row" key={a.id}>
            <span><b>{a.user}</b> <span className="muted">{a.action}</span> {a.details && <span className="muted">{a.details}</span>}</span>
            <span className="muted">{a.outcome} · {new Date(a.createdAt).toLocaleString()}</span>
          </div>
        ))}

        {tab === 'Emails' && rows?.map((m) => (
          <div className="row" key={m.id}>
            <span><b>{m.to}</b> <span className="muted">{m.subject} · {m.attempts} attempts</span><br /><span className="muted">{m.lastError}</span></span>
            <button className="btn sm" onClick={() => run(() => post(`/api/admin/emails/${m.id}/retry`), 'Abar queue te dewa hoyeche')}>Retry</button>
          </div>
        ))}

        {tab === 'Contests' && rows?.map((x) => (
          <div className="row" key={x.id}><span><b>{x.name}</b> <span className="muted">{x.status} · {x.participants} joined</span></span><span className="muted">{new Date(x.startsAt).toLocaleString()}</span></div>
        ))}
      </div>
    </div>
  );
}
