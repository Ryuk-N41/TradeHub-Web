import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

const today = () => new Date().toISOString().slice(0, 10);

export default function SignalsManage() {
  const { user } = useAuth();
  const [mine, setMine] = useState([]);
  const [f, setF] = useState({ name: '', description: '', monthlyPrice: '0' });
  const [sel, setSel] = useState(null);
  const [s, setS] = useState({ date: today(), balance: '', equity: '', growthPercent: '', drawdownPercent: '', trades: '', winningTrades: '' });
  const [msg, setMsg] = useState(null);

  const load = () => api(`/api/sellers/${user.id}/signals`).then(setMine).catch(() => {});
  useEffect(() => { if (user) load(); }, [user]);
  if (!user) return <div className="panel pad">Signal manage korte <Link to="/login" className="up">login koro</Link>.</div>;

  const run = async (fn, ok) => { try { await fn(); setMsg({ t: 'ok', s: ok }); load(); } catch (e) { setMsg({ t: 'err', s: e.message }); } };
  const create = (e) => { e.preventDefault(); run(() => post('/api/signals', { ...f, monthlyPrice: +f.monthlyPrice }), 'Signal toiri hoyeche'); };
  const submit = (e) => {
    e.preventDefault();
    run(() => post(`/api/signals/${sel}/stats`, {
      date: s.date, balance: +s.balance, equity: +s.equity, growthPercent: +s.growthPercent,
      drawdownPercent: +s.drawdownPercent, trades: +s.trades, winningTrades: +s.winningTrades }), 'Stat save hoyeche');
  };
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });

  return (
    <div className="stack">
      <Link to="/signals" className="muted">← Signals</Link>
      <h2>My signals</h2>
      <div className="note">Eta tomar nijer deya performance data. Real trading account theke verify kora hoy na, ar eta investment advice na.</div>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      <div className="detail">
        <section className="panel stack">
          <h3>Signals</h3>
          {mine.map((x) => (
            <div className="row" key={x.id}>
              <span><Link to={`/signals/${x.id}`}><b>{x.name}</b></Link> <span className="muted">{x.gainPercent}% · {x.subscribers} subscribers</span></span>
              <button className="btn ghost sm" onClick={() => setSel(sel === x.id ? null : x.id)}>Add daily stat</button>
            </div>
          ))}
          {mine.length === 0 && <span className="muted">Ekhono kono signal nai.</span>}
          {sel && (
            <form className="stack" onSubmit={submit}>
              <h3>Daily stat (signal #{sel})</h3>
              <input required type="date" value={s.date} onChange={set('date')} />
              <div className="inline"><input required type="number" step="any" placeholder="Balance" value={s.balance} onChange={set('balance')} /><input required type="number" step="any" placeholder="Equity" value={s.equity} onChange={set('equity')} /></div>
              <div className="inline"><input required type="number" step="any" placeholder="Growth % (total)" value={s.growthPercent} onChange={set('growthPercent')} /><input required type="number" step="any" min="0" max="100" placeholder="Drawdown %" value={s.drawdownPercent} onChange={set('drawdownPercent')} /></div>
              <div className="inline"><input required type="number" min="0" placeholder="Total trades" value={s.trades} onChange={set('trades')} /><input required type="number" min="0" placeholder="Winning trades" value={s.winningTrades} onChange={set('winningTrades')} /></div>
              <button className="btn sm">Save stat</button>
            </form>
          )}
        </section>
        <aside className="panel stack">
          <h3>New signal</h3>
          <form className="stack" onSubmit={create}>
            <input required placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <textarea rows="3" placeholder="Strategy, risk..." value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
            <input type="number" min="0" step="0.01" placeholder="Monthly price ($, 0 = free)" value={f.monthlyPrice} onChange={(e) => setF({ ...f, monthlyPrice: e.target.value })} />
            <button className="btn">Create signal</button>
          </form>
        </aside>
      </div>
    </div>
  );
}
