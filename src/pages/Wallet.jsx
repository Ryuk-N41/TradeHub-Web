import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Wallet() {
  const { user } = useAuth();
  const [bal, setBal] = useState(null);
  const [tx, setTx] = useState([]);
  const [w, setW] = useState({ amount: '', method: 'bKash', account: '' });
  const [msg, setMsg] = useState(null);
  const [dep, setDep] = useState({ amount: '', provider: '' });
  const [methods, setMethods] = useState([]);

  const load = () => {
    api('/api/wallet').then((r) => setBal(r.balance)).catch(() => {});
    api('/api/wallet/transactions').then(setTx).catch(() => {});
  };
  useEffect(() => { if (user) { load(); api('/api/payments/methods').then((m) => { setMethods(m); setDep((d) => ({ ...d, provider: m[0]?.id ?? '' })); }).catch(() => {}); } }, [user]);

  if (!user) return <div className="panel pad">Wallet dekhte <Link to="/login" className="up">login koro</Link>.</div>;

  const deposit = async (e) => {
    e.preventDefault();
    try {
      const r = await post('/api/payments/deposits', { amount: +dep.amount, provider: dep.provider });
      if (r.checkoutUrl) { window.location.href = r.checkoutUrl; return; }
      if (r.devPayUrl) { await post(r.devPayUrl); setMsg({ t: 'ok', s: 'Dev deposit complete' }); load(); }
    } catch (err) { setMsg({ t: 'err', s: err.message }); }
  };

  const withdraw = async (e) => {
    e.preventDefault();
    try { await post('/api/wallet/withdraw', { ...w, amount: +w.amount }); setMsg({ t: 'ok', s: 'Withdraw request pathano hoyeche' }); load(); }
    catch (err) { setMsg({ t: 'err', s: err.message }); }
  };

  return (
    <div className="stack">
      <h2>Wallet</h2>
      <div className="detail">
        <section className="panel stack">
          <h3>Transactions</h3>
          {tx.map((t) => (
            <div className="row" key={t.id}>
              <span>{t.description || t.type}<span className="muted"> · {new Date(t.createdAt).toLocaleString()}</span></span>
              <b className={t.amount >= 0 ? 'up' : 'dn'}>{t.amount >= 0 ? '+' : ''}{t.amount.toFixed(2)}</b>
            </div>
          ))}
          {tx.length === 0 && <span className="muted">Ekhono kono transaction nai.</span>}
        </section>
        <aside className="panel stack">
          <span className="muted">Balance</span>
          <div className="price">${bal === null ? '...' : bal.toFixed(2)}</div>
          {methods.length > 0 && (
            <form className="stack" onSubmit={deposit}>
              <h3>Deposit</h3>
              <input type="number" min="1" step="0.01" placeholder="Amount" required value={dep.amount} onChange={(e) => setDep({ ...dep, amount: e.target.value })} />
              <select value={dep.provider} onChange={(e) => setDep({ ...dep, provider: e.target.value })}>{methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              <button className="btn">Add money</button>
            </form>
          )}
          <form className="stack" onSubmit={withdraw}>
            <input type="number" min="10" step="0.01" placeholder="Amount (min 10)" required value={w.amount} onChange={(e) => setW({ ...w, amount: e.target.value })} />
            <select value={w.method} onChange={(e) => setW({ ...w, method: e.target.value })}><option>bKash</option><option>Nagad</option><option>Bank</option></select>
            <input placeholder="Account number" required value={w.account} onChange={(e) => setW({ ...w, account: e.target.value })} />
            <button className="btn">Withdraw</button>
          </form>
          {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
          <span className="muted">Deposit ekhon admin kore dey (payment gateway pore).</span>
        </aside>
      </div>
    </div>
  );
}
