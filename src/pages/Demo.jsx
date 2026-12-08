import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

const fmt = (n, d = 2) => Number(n).toFixed(d);
const pl = (n) => <b className={n >= 0 ? 'up' : 'dn'}>{n >= 0 ? '+' : ''}{fmt(n)}</b>;

function Line({ values }) {
  if (values.length < 2) return null;
  const min = Math.min(...values), max = Math.max(...values), W = 600, H = 120;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - ((v - min) / (max - min || 1)) * H}`).join(' ');
  return <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="120" preserveAspectRatio="none" role="img" aria-label="Price chart"><polyline points={pts} fill="none" stroke="#3b82f6" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>;
}

function Candles({ data }) {
  if (data.length < 2) return null;
  const hi = Math.max(...data.map((c) => c.high)), lo = Math.min(...data.map((c) => c.low));
  const W = 600, H = 160, step = W / data.length;
  const y = (v) => H - ((v - lo) / (hi - lo || 1)) * H;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="160" preserveAspectRatio="none" role="img" aria-label="Candlestick chart">
      {data.map((c, i) => {
        const x = i * step + step / 2, col = c.close >= c.open ? '#34d399' : '#f87171';
        return (
          <g key={c.time} stroke={col} fill={col}>
            <line x1={x} x2={x} y1={y(c.high)} y2={y(c.low)} vectorEffect="non-scaling-stroke" />
            <rect x={x - step * 0.3} width={step * 0.6} y={y(Math.max(c.open, c.close))} height={Math.max(1, Math.abs(y(c.open) - y(c.close)))} />
          </g>
        );
      })}
    </svg>
  );
}

export default function Demo() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [sel, setSel] = useState(null);
  const [detail, setDetail] = useState(null);
  const [hist, setHist] = useState([]);
  const [symbols, setSymbols] = useState([]);
  const [o, setO] = useState({ symbol: 'EURUSD', lots: '0.10', sl: '', tp: '' });
  const [quote, setQuote] = useState(null);
  const [candles, setCandles] = useState([]);
  const [na, setNa] = useState({ name: 'My demo', balance: 10000, leverage: 100 });
  const [msg, setMsg] = useState(null);
  const [pend, setPend] = useState({ type: 'Limit', price: '' });
  const [pendings, setPendings] = useState([]);

  const loadAccounts = () => api('/api/demo/accounts').then((a) => { setAccounts(a); setSel((s) => s ?? a[0]?.id ?? null); }).catch(() => {});
  const loadDetail = () => sel && api(`/api/demo/accounts/${sel}`).then(setDetail).catch(() => {});
  const loadPend = () => sel && api(`/api/demo/accounts/${sel}/pending`).then(setPendings).catch(() => {});
  const loadHist = () => sel && api(`/api/demo/accounts/${sel}/history?size=15`).then((r) => setHist(r.items)).catch(() => {});

  useEffect(() => { if (user) { loadAccounts(); api('/api/quotes/symbols').then(setSymbols).catch(() => {}); } }, [user]);
  useEffect(() => {
    if (!sel) return;
    loadDetail(); loadHist(); loadPend();
    const id = setInterval(() => { loadDetail(); loadAccounts(); loadPend(); }, 5000);
    return () => clearInterval(id);
  }, [sel]);
  useEffect(() => {
    const q = () => api(`/api/quotes/${o.symbol}`).then((r) => setQuote(r.quote)).catch(() => {});
    q(); api(`/api/quotes/${o.symbol}/candles?interval=15m&count=60`).then((r) => setCandles(r.candles)).catch(() => {});
    const id = setInterval(q, 3000);
    return () => clearInterval(id);
  }, [o.symbol]);

  if (!user) return <div className="panel pad">Demo trading er jonno <Link to="/login" className="up">login koro</Link>.</div>;

  const run = async (fn, ok) => { try { const r = await fn(); setMsg({ t: 'ok', s: ok(r) }); loadDetail(); loadHist(); loadAccounts(); } catch (e) { setMsg({ t: 'err', s: e.message }); } };
  const order = (side) => run(() => post(`/api/demo/accounts/${sel}/orders`, {
    symbol: o.symbol, side, lots: +o.lots, stopLoss: o.sl ? +o.sl : null, takeProfit: o.tp ? +o.tp : null }), (r) => `${side} ${r.symbol} @ ${r.openPrice}`);
  const placePending = (side) => run(() => post(`/api/demo/accounts/${sel}/pending`, {
    symbol: o.symbol, side, lots: +o.lots, type: pend.type, triggerPrice: +pend.price,
    stopLoss: o.sl ? +o.sl : null, takeProfit: o.tp ? +o.tp : null }).then(loadPend), () => 'Pending order set hoyeche');
  const cancelPending = (pid) => run(() => api(`/api/demo/pending/${pid}`, { method: 'DELETE' }).then(loadPend), () => 'Pending order cancel hoyeche');
  const create = (e) => { e.preventDefault(); run(() => post('/api/demo/accounts', { name: na.name, initialBalance: +na.balance, leverage: +na.leverage }).then(async (r) => { await loadAccounts(); setSel(r.id); return r; }), () => 'Account toiri hoyeche'); };

  const a = detail?.account;
  return (
    <div className="stack">
      <h2>Demo trading <span className="chip">virtual money</span></h2>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      <div className="tags">
        {accounts.map((x) => <button key={x.id} className={`btn sm ${sel === x.id ? '' : 'ghost'}`} onClick={() => { setSel(x.id); setDetail(null); }}>{x.name} · ${fmt(x.equity)}</button>)}
      </div>
      {accounts.length === 0 && (
        <form className="panel inline" onSubmit={create}>
          <input value={na.name} onChange={(e) => setNa({ ...na, name: e.target.value })} />
          <input type="number" value={na.balance} onChange={(e) => setNa({ ...na, balance: e.target.value })} />
          <input type="number" value={na.leverage} onChange={(e) => setNa({ ...na, leverage: e.target.value })} />
          <button className="btn sm">Create demo account</button>
        </form>
      )}

      {a && (
        <>
          <div className="stats">
            <div className="panel stat"><span className="muted">Balance</span><b>${fmt(a.balance)}</b></div>
            <div className="panel stat"><span className="muted">Equity</span><b>${fmt(a.equity)}</b></div>
            <div className="panel stat"><span className="muted">Floating P/L</span>{pl(a.floatingProfit)}</div>
            <div className="panel stat"><span className="muted">Free margin</span><b>${fmt(a.freeMargin)}</b></div>
          </div>
          <div className="detail">
            <section className="panel stack">
              <div className="head">
                <select value={o.symbol} onChange={(e) => setO({ ...o, symbol: e.target.value })}>{symbols.map((s) => <option key={s.symbol}>{s.symbol}</option>)}</select>
                {quote && <span>Bid <b className="dn">{fmt(quote.bid, quote.digits)}</b> · Ask <b className="up">{fmt(quote.ask, quote.digits)}</b></span>}
              </div>
              <Candles data={candles} />
              <span className="muted">Simulated price na hole provider er price. Eta real trade na.</span>
            </section>
            <aside className="panel stack">
              <h3>New order</h3>
              <input type="number" step="0.01" min="0.01" value={o.lots} onChange={(e) => setO({ ...o, lots: e.target.value })} aria-label="Lots" />
              <input type="number" step="any" placeholder="Stop loss (optional)" value={o.sl} onChange={(e) => setO({ ...o, sl: e.target.value })} />
              <input type="number" step="any" placeholder="Take profit (optional)" value={o.tp} onChange={(e) => setO({ ...o, tp: e.target.value })} />
              <div className="inline"><button className="btn" onClick={() => order('Buy')}>Buy</button><button className="btn ghost" onClick={() => order('Sell')}>Sell</button></div>
              <h3>Pending order</h3>
              <div className="inline">
                <select value={pend.type} onChange={(e) => setPend({ ...pend, type: e.target.value })}><option>Limit</option><option>Stop</option></select>
                <input type="number" step="any" placeholder="Trigger price" value={pend.price} onChange={(e) => setPend({ ...pend, price: e.target.value })} />
              </div>
              <div className="inline"><button className="btn ghost sm" onClick={() => placePending('Buy')}>Buy pending</button><button className="btn ghost sm" onClick={() => placePending('Sell')}>Sell pending</button></div>
              {pendings.filter((x) => x.status === 'Active').map((x) => (
                <div className="row" key={x.id}><span>{x.side} {x.type} {x.symbol} @ {x.triggerPrice}</span><button className="link" onClick={() => cancelPending(x.id)}>cancel</button></div>
              ))}
            </aside>
          </div>

          <section className="panel">
            <div className="head"><h3>Open positions ({detail.positions.length})</h3>
              {!a.contestId && <button className="btn ghost sm" onClick={() => window.confirm('Reset korle shob position/history muche jabe') && run(() => post(`/api/demo/accounts/${sel}/reset`), () => 'Reset hoyeche')}>Reset account</button>}
            </div>
            {detail.positions.map((p) => (
              <div className="row" key={p.id}>
                <span><b>{p.symbol}</b> {p.side} {p.lots} <span className="muted">@ {p.openPrice} · now {p.currentPrice} · SL {p.stopLoss ?? '-'} · TP {p.takeProfit ?? '-'}</span></span>
                <span className="inline">{pl(p.floatingProfit)}<button className="btn ghost sm" onClick={() => run(() => post(`/api/demo/positions/${p.id}/close`), (r) => `Closed, P/L ${r.profit}`)}>Close</button></span>
              </div>
            ))}
            {detail.positions.length === 0 && <span className="muted">Kono open position nai.</span>}
          </section>

          <section className="panel">
            <h3>History</h3>
            {hist.map((h) => (
              <div className="row" key={h.id}><span>{h.symbol} {h.side} {h.lots} <span className="muted">{h.openPrice} → {h.closePrice} · {h.closeReason}</span></span>{pl(h.profit)}</div>
            ))}
            {hist.length === 0 && <span className="muted">Ekhono kono closed trade nai.</span>}
          </section>
        </>
      )}
    </div>
  );
}
