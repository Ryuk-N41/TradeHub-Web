import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

function Chart({ values, color = '#3b82f6' }) {
  if (values.length < 2) return <div className="muted pad">Chart er jonno kom pokkhe 2 ta data dorkar.</div>;
  const min = Math.min(...values, 0), max = Math.max(...values, 1), W = 600, H = 160;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - ((v - min) / (max - min || 1)) * H}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="180" preserveAspectRatio="none" role="img" aria-label="Growth chart">
      <polygon points={`0,${H} ${pts} ${W},${H}`} fill={color} opacity=".15" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function SignalList() {
  const [sort, setSort] = useState('gain');
  const [list, setList] = useState(null);
  useEffect(() => { setList(null); api(`/api/signals?sort=${sort}`).then(setList).catch(() => setList([])); }, [sort]);
  return (
    <div className="stack">
      <div className="head"><h2>Signals <Link to="/signals/manage" className="chip">Manage mine</Link></h2>
        <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="gain">Top growth</option><option value="subscribers">Most subscribers</option></select>
      </div>
      <div className="panel">
        <div className="row muted"><span>Name</span><span>Growth</span><span>Subscribers</span><span>Price</span></div>
        {list?.map((s) => (
          <Link to={`/signals/${s.id}`} className="row" key={s.id}>
            <span>{s.name}<span className="muted"> by {s.provider}</span></span>
            <span className={s.gainPercent >= 0 ? 'up' : 'dn'}>{s.gainPercent >= 0 ? '+' : ''}{s.gainPercent}%</span>
            <span>{s.subscribers}</span><span>{s.monthlyPrice === 0 ? 'Free' : `$${s.monthlyPrice}/mo`}</span>
          </Link>
        ))}
        {list?.length === 0 && <div className="muted pad">Kono signal nai.</div>}
      </div>
    </div>
  );
}

export function SignalDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [s, setS] = useState(null);
  const [sum, setSum] = useState(null);
  const [series, setSeries] = useState([]);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api(`/api/signals/${id}`).then(setS).catch((e) => setMsg({ t: 'err', s: e.message }));
    api(`/api/signals/${id}/stats/summary`).then(setSum).catch(() => {});
    api(`/api/signals/${id}/stats`).then((r) => setSeries(r.series)).catch(() => {});
  }, [id]);

  const subscribe = async () => {
    if (!user) { nav('/login'); return; }
    try { await post(`/api/signals/${id}/subscribe`); setMsg({ t: 'ok', s: 'Subscribed (30 din)' }); } catch (e) { setMsg({ t: 'err', s: e.message }); }
  };
  if (!s) return msg ? <div className="note err">{msg.s}</div> : <div className="panel card skel" />;

  return (
    <div className="stack">
      <Link to="/signals" className="muted">← Signals</Link>
      <div className="detail">
        <section className="panel stack">
          <h2>{s.name}</h2>
          <span className="muted">by {s.provider} · {s.subscribers} subscribers</span>
          <p style={{ margin: 0 }}>{s.description}</p>
          <Chart values={series.map((x) => x.growthPercent)} />
          <Chart values={series.map((x) => -x.drawdownPercent)} color="#f87171" />
          {sum?.disclaimer && <div className="note">{sum.disclaimer}</div>}
        </section>
        <aside className="panel stack">
          <div className="price">{s.monthlyPrice === 0 ? 'Free' : `$${s.monthlyPrice}/mo`}</div>
          <button className="btn" onClick={subscribe}>Subscribe</button>
          {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
          {sum?.hasData && (
            <>
              <div className="row"><span className="muted">Growth</span><b className={sum.growth >= 0 ? 'up' : 'dn'}>{sum.growth}%</b></div>
              <div className="row"><span className="muted">Max drawdown</span><b>{sum.maxDrawdown}%</b></div>
              <div className="row"><span className="muted">Risk</span><b>{sum.riskLevel}</b></div>
              <div className="row"><span className="muted">Win rate</span><b>{sum.winRate}%</b></div>
              <div className="row"><span className="muted">Trades</span><b>{sum.trades}</b></div>
              <div className="row"><span className="muted">Profitable months</span><b>{sum.profitableMonths}/{sum.totalMonths}</b></div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
