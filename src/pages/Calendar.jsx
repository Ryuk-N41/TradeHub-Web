import { useEffect, useState } from 'react';
import { api, post } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Calendar() {
  const { user } = useAuth();
  const [impact, setImpact] = useState('');
  const [days, setDays] = useState(7);
  const [items, setItems] = useState(null);
  const [msg, setMsg] = useState('');

  const load = () => {
    const f = new Date(); f.setHours(0, 0, 0, 0);
    const t = new Date(f.getTime() + days * 86400000);
    const p = new URLSearchParams({ from: f.toISOString(), to: t.toISOString() });
    if (impact) p.set('minImpact', impact);
    api(`/api/calendar?${p}`).then((r) => setItems(r.items)).catch((e) => setMsg(e.message));
  };
  useEffect(() => { setItems(null); load(); }, [impact, days]);

  const toggle = async (e) => {
    if (!user) { setMsg('Reminder er jonno login koro'); return; }
    try {
      if (e.reminderSet) await api(`/api/calendar/${e.id}/reminder`, { method: 'DELETE' });
      else await post(`/api/calendar/${e.id}/reminder`, { minutesBefore: 15 });
      load();
    } catch (err) { setMsg(err.message); }
  };

  const groups = {};
  items?.forEach((e) => { (groups[new Date(e.eventTime).toDateString()] ||= []).push(e); });

  return (
    <div className="stack">
      <div className="head"><h2>Economic calendar</h2>
        <span className="inline">
          <select value={impact} onChange={(e) => setImpact(e.target.value)}><option value="">All impact</option><option>Medium</option><option>High</option></select>
          <select value={days} onChange={(e) => setDays(+e.target.value)}><option value="1">Today</option><option value="7">7 days</option><option value="30">30 days</option></select>
        </span>
      </div>
      {msg && <div className="note err">{msg}</div>}
      {items?.length === 0 && <div className="panel muted pad">Kono event nai. Admin page theke "Seed sample calendar" chapo.</div>}
      {Object.entries(groups).map(([day, list]) => (
        <section className="panel" key={day}>
          <h3>{day}</h3>
          {list.map((e) => (
            <div className="row" key={e.id}>
              <span><span className="muted">{new Date(e.eventTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span> <span className="chip">{e.currency}</span> <span className={`chip imp-${e.impact}`}>{e.impact}</span> {e.title}</span>
              <span className="inline">
                <span className="muted">F {e.forecast ?? '-'} · P {e.previous ?? '-'} · A <b>{e.actual ?? '-'}</b></span>
                <button className="btn ghost sm" onClick={() => toggle(e)}>{e.reminderSet ? 'Reminder on' : 'Remind me'}</button>
              </span>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
