import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { post } from '../api.js';
import { useAuth } from '../App.jsx';

function Box({ title, children, msg }) {
  return (
    <div className="panel auth">
      <h2>{title}</h2>
      {children}
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
    </div>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    try { await post('/api/auth/forgot-password', { email }); setMsg({ t: 'ok', s: 'Account thakle reset link pathano hoyeche (development e link ta backend console e print hoy).' }); }
    catch (err) { setMsg({ t: 'err', s: err.message }); }
  };
  return (
    <Box title="Password bhule gechho?" msg={msg}>
      <form className="stack" onSubmit={submit}>
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn">Reset link pathao</button>
      </form>
      <Link to="/login" className="muted">← Login</Link>
    </Box>
  );
}

export function ResetPassword() {
  const [q] = useSearchParams();
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await post('/api/auth/reset-password', { email: q.get('email'), token: q.get('token'), newPassword: pw });
      setMsg({ t: 'ok', s: 'Password change hoyeche. Ekhon login koro.' });
    } catch (err) { setMsg({ t: 'err', s: err.message }); }
  };
  return (
    <Box title="Notun password" msg={msg}>
      <form className="stack" onSubmit={submit}>
        <input type="password" required minLength={8} placeholder="Notun password (min 8)" value={pw} onChange={(e) => setPw(e.target.value)} />
        <button className="btn">Password bodlao</button>
      </form>
      <Link to="/login" className="muted">Login</Link>
    </Box>
  );
}

export function Settings() {
  const { user, logout } = useAuth();
  const [f, setF] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState(null);
  if (!user) return <div className="panel pad"><Link to="/login" className="up">Login koro</Link>.</div>;
  const submit = async (e) => {
    e.preventDefault();
    try { await post('/api/auth/change-password', f); setMsg({ t: 'ok', s: 'Password change hoyeche, abar login koro.' }); setTimeout(logout, 1500); }
    catch (err) { setMsg({ t: 'err', s: err.message }); }
  };
  return (
    <div className="stack">
      <h2>Settings</h2>
      <form className="panel stack" style={{ maxWidth: 420 }} onSubmit={submit}>
        <h3>Change password</h3>
        <input type="password" required placeholder="Current password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} />
        <input type="password" required minLength={8} placeholder="New password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />
        <button className="btn">Change</button>
        {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      </form>
      <TwoFactor />
      <Link to={`/sellers/${user.id}`} className="muted">Profile edit korte: nijer profile page</Link>
    </div>
  );
}

function TwoFactor() {
  const { user, setUser } = useAuth();
  const [info, setInfo] = useState(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState(null);
  const [msg, setMsg] = useState(null);

  const setup = async () => { try { setInfo(await post('/api/auth/2fa/setup')); } catch (e) { setMsg({ t: 'err', s: e.message }); } };
  const enable = async (e) => {
    e.preventDefault();
    try { const r = await post('/api/auth/2fa/enable', { code }); setCodes(r.recoveryCodes); setInfo(null); setCode(''); setUser({ ...user, twoFactorEnabled: true }); }
    catch (x) { setMsg({ t: 'err', s: x.message }); }
  };
  const disable = async (e) => {
    e.preventDefault();
    try { await post('/api/auth/2fa/disable', { code }); setCode(''); setUser({ ...user, twoFactorEnabled: false }); setMsg({ t: 'ok', s: '2FA bondho hoyeche' }); }
    catch (x) { setMsg({ t: 'err', s: x.message }); }
  };

  return (
    <section className="panel stack" style={{ maxWidth: 420 }}>
      <h3>Two-factor authentication {user.twoFactorEnabled && <span className="chip">On</span>}</h3>
      {msg && <div className={`note ${msg.t}`}>{msg.s}</div>}
      {codes && <div className="note ok">Recovery code gulo ekhoni save koro (ar dekhabe na): <br />{codes.join('  ')}</div>}
      {user.twoFactorEnabled ? (
        <form className="stack" onSubmit={disable}>
          <input required placeholder="Authenticator code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn ghost">Turn off 2FA</button>
        </form>
      ) : !info ? (
        <button className="btn" onClick={setup}>Enable 2FA</button>
      ) : (
        <form className="stack" onSubmit={enable}>
          <span className="muted">Authenticator app (Google/Microsoft Authenticator) e "Enter a setup key" diye ei key ta dao:</span>
          <code style={{ wordBreak: 'break-all' }}>{info.key}</code>
          <input required placeholder="App e jei 6 digit code dekhay" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn">Confirm & enable</button>
        </form>
      )}
    </section>
  );
}
