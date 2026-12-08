import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Contests() {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(null);
  const [board, setBoard] = useState(null);
  const [mine, setMine] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => { api('/api/contests').then((r) => { setList(r); setSel((s) => s ?? r[0]?.id ?? null); }).catch(() => setList([])); }, []);
  const loadSel = () => {
    api(`/api/contests/${sel}/leaderboard`).then(setBoard).catch(() => {});
    api(`/api/contests/${sel}`).then((r) => setMine(r.mine)).catch(() => {});
  };
  useEffect(() => {
    if (!sel) return;
    setBoard(null); loadSel();
    const id = setInterval(loadSel, 15000);
    return () => clearInterval(id);
  }, [sel, user]);

  const join = async () => {
    if (!user) { setMsg({ t: 'err', s: 'Join korte login koro' }); return; }
    try { await post(`/api/contests/${sel}/join`); setMsg({ t: 'ok', s: 'Join hoyecho. Demo trading page e giye trade koro.' }); loadSel(); }
    catch (e) { setMsg({ t: 'err', s: e.message }); }
  };

  const c = list?.find((x) => x.id === sel);
  return (
    <div className="stack">
      <h2>Contests <span className="chip">demo account, no prize money</span></h2>
      {list?.length === 0 && <div className="panel muted pad">Kono contest nai. Admin page theke ekta toiri koro.</div>}
      <div className="tags">{list?.map((x) => <button key={x.id} className={`btn sm ${sel === x.id ? '' : 'ghost'}`} onClick={() => setSel(x.id)}>{x.name} · {x.status}</button>)}</div>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      {c && (
        <div className="detail">
          <section className="panel">
            <h3>Leaderboard {board?.finalized && <span className="chip">Final</span>}</h3>
            {board?.leaderboard.map((r) => (
              <div className="row" key={r.userId}>
                <span><b>#{r.rank}</b> {r.name} <span className="muted">{r.trades} trades · {r.openPositions} open</span></span>
                <span>${r.equity.toFixed(2)} <b className={r.gainPercent >= 0 ? 'up' : 'dn'}>{r.gainPercent >= 0 ? '+' : ''}{r.gainPercent}%</b></span>
              </div>
            ))}
            {board?.leaderboard.length === 0 && <span className="muted">Ekhono keu join kore ni.</span>}
          </section>
          <aside className="panel stack">
            <b>{c.name}</b>
            <span className="muted">{c.description}</span>
            <div className="row"><span className="muted">Starts</span><span>{new Date(c.startsAt).toLocaleString()}</span></div>
            <div className="row"><span className="muted">Ends</span><span>{new Date(c.endsAt).toLocaleString()}</span></div>
            <div className="row"><span className="muted">Balance / leverage</span><span>${c.startingBalance} · 1:{c.leverage}</span></div>
            <div className="row"><span className="muted">Joined</span><span>{c.participants}</span></div>
            {mine ? <Link className="btn" to="/demo">Trade now</Link> : c.status !== 'Ended' && <button className="btn" onClick={join}>Join contest</button>}
            {mine?.finalRank && <div className="note ok">Tomar final rank: #{mine.finalRank}</div>}
          </aside>
        </div>
      )}
    </div>
  );
}
