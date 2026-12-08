import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

const n = (v) => (v === '' ? null : +v);
const d = (v) => (v ? new Date(v).toISOString() : null);
const EMPTY = { symbol: 'EURUSD', direction: 'Buy', lots: '', entryPrice: '', exitPrice: '', stopLoss: '', takeProfit: '', openedAt: '', closedAt: '', profit: '', fees: '', strategy: '', notes: '' };

function Curve({ pts }) {
  if (pts.length < 2) return <span className="muted">Chart er jonno kom pokkhe 2 din er closed trade lagbe.</span>;
  const min = Math.min(...pts, 0), max = Math.max(...pts, 1), W = 600, H = 140;
  const p = pts.map((v, i) => `${(i / (pts.length - 1)) * W},${H - ((v - min) / (max - min || 1)) * H}`).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="140" preserveAspectRatio="none" role="img" aria-label="Equity curve"><polyline points={p} fill="none" stroke="#34d399" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
}

export default function Journal() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [list, setList] = useState(null);
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const load = () => {
    api('/api/journal/stats').then(setStats).catch(() => {});
    api('/api/journal?size=30').then((r) => setList(r.items)).catch(() => setList([]));
  };
  useEffect(() => { if (user) load(); }, [user]);

  if (!user) return <div className="panel pad">Journal er jonno <Link to="/login" className="up">login koro</Link>.</div>;

  const save = async (e) => {
    e.preventDefault();
    try {
      await post('/api/journal', {
        symbol: f.symbol, direction: f.direction, lots: n(f.lots), entryPrice: +f.entryPrice, exitPrice: n(f.exitPrice),
        stopLoss: n(f.stopLoss), takeProfit: n(f.takeProfit), openedAt: d(f.openedAt), closedAt: d(f.closedAt),
        profit: f.closedAt ? n(f.profit) : null, fees: n(f.fees), strategy: f.strategy || null, notes: f.notes || null,
      });
      setF(null); setMsg(null); load();
    } catch (err) { setMsg({ t: 'err', s: err.message }); }
  };
  const del = async (id) => { await api(`/api/journal/${id}`, { method: 'DELETE' }); load(); };

  return (
    <div className="stack">
      <div className="head"><h2>Trading journal</h2><button className="btn sm" onClick={() => setF(f ? null : { ...EMPTY })}>Add trade</button></div>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      {f && (
        <form className="panel stack" onSubmit={save}>
          <div className="inline">
            <input required placeholder="Symbol" value={f.symbol} onChange={set('symbol')} />
            <select value={f.direction} onChange={set('direction')}><option>Buy</option><option>Sell</option></select>
            <input type="number" step="any" placeholder="Lots" value={f.lots} onChange={set('lots')} />
          </div>
          <div className="inline">
            <input required type="number" step="any" placeholder="Entry" value={f.entryPrice} onChange={set('entryPrice')} />
            <input type="number" step="any" placeholder="Exit" value={f.exitPrice} onChange={set('exitPrice')} />
            <input type="number" step="any" placeholder="SL" value={f.stopLoss} onChange={set('stopLoss')} />
            <input type="number" step="any" placeholder="TP" value={f.takeProfit} onChange={set('takeProfit')} />
          </div>
          <div className="inline">
            <input required type="datetime-local" value={f.openedAt} onChange={set('openedAt')} aria-label="Opened at" />
            <input type="datetime-local" value={f.closedAt} onChange={set('closedAt')} aria-label="Closed at" />
          </div>
          <div className="inline">
            <input type="number" step="any" placeholder="Profit (closed hole)" value={f.profit} onChange={set('profit')} />
            <input type="number" step="any" placeholder="Fees" value={f.fees} onChange={set('fees')} />
            <input placeholder="Strategy" value={f.strategy} onChange={set('strategy')} />
          </div>
          <textarea rows="2" placeholder="Notes" value={f.notes} onChange={set('notes')} />
          <button className="btn sm">Save trade</button>
        </form>
      )}

      {stats?.hasData && (
        <>
          <div className="stats">
            <div className="panel stat"><span className="muted">Net profit</span><b className={stats.netProfit >= 0 ? 'up' : 'dn'}>{stats.netProfit}</b></div>
            <div className="panel stat"><span className="muted">Win rate</span><b>{stats.winRate}%</b></div>
            <div className="panel stat"><span className="muted">Profit factor</span><b>{stats.profitFactor ?? '-'}</b></div>
            <div className="panel stat"><span className="muted">Max drawdown</span><b>{stats.maxDrawdown}</b></div>
          </div>
          <div className="detail">
            <section className="panel stack"><h3>Equity curve</h3><Curve pts={stats.curve.map((c) => c.cumulative)} />
              <span className="muted">{stats.trades} trades · avg win {stats.avgWin} · avg loss {stats.avgLoss} · expectancy {stats.expectancy}</span></section>
            <aside className="panel stack"><h3>By symbol</h3>
              {stats.bySymbol.map((s) => <div className="row" key={s.symbol}><span>{s.symbol} <span className="muted">{s.trades} trades · {s.winRate}%</span></span><b className={s.net >= 0 ? 'up' : 'dn'}>{s.net}</b></div>)}</aside>
          </div>
        </>
      )}

      <section className="panel">
        <h3>Trades</h3>
        {list?.map((t) => (
          <div className="row" key={t.id}>
            <span><b>{t.symbol}</b> {t.direction} {t.lots ?? ''} <span className="muted">{t.entryPrice} → {t.exitPrice ?? 'open'} · {t.strategy ?? ''}</span></span>
            <span className="inline">{t.net != null && <b className={t.net >= 0 ? 'up' : 'dn'}>{t.net}</b>}<button className="link" onClick={() => del(t.id)}>delete</button></span>
          </div>
        ))}
        {list?.length === 0 && <span className="muted">Ekhono kono trade nai.</span>}
      </section>
    </div>
  );
}
