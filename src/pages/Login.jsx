import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, auth, post } from '../api.js';
import { useAuth } from '../App.jsx';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', password: '', displayName: '', code: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [need2fa, setNeed2fa] = useState(false);
  const { setUser } = useAuth();
  const nav = useNavigate();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg({ type: '', text: '' });
    try {
      if (mode === 'register') {
        await post('/api/auth/register', form);
        setMsg({ type: 'ok', text: 'Email e confirmation link gese. Confirm kore login koro.' });
        setMode('login');
      } else {
        const r = await post('/api/auth/login', { email: form.email, password: form.password, code: form.code || null });
        if (r.requiresTwoFactor) { setNeed2fa(true); setMsg({ type: 'ok', text: 'Authenticator app er 6 digit code dao.' }); return; }
        auth.save(r);
        setUser(await api('/api/auth/me'));
        nav('/');
      }
    } catch (err) {
      setMsg({ type: 'err', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel auth" onSubmit={submit}>
      <h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
      {mode === 'register' && (
        <label>Display name<input required value={form.displayName} onChange={set('displayName')} /></label>
      )}
      <label>Email<input type="email" required value={form.email} onChange={set('email')} /></label>
      <label>Password<input type="password" required minLength={8} value={form.password} onChange={set('password')} /></label>
      {need2fa && <label>2FA code<input autoFocus required value={form.code} onChange={set('code')} placeholder="123456 ba recovery code" /></label>}
      {msg.text && <div className={msg.type === 'ok' ? 'note ok' : 'note err'}>{msg.text}</div>}
      <button className="btn" disabled={busy}>{busy ? 'Wait...' : mode === 'login' ? 'Login' : 'Register'}</button>
      <button type="button" className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'Account nai? Register koro' : 'Account ache? Login koro'}
      </button>
      <Link to="/forgot-password" className="muted">Password bhule gechho?</Link>
    </form>
  );
}
