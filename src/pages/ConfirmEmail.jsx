import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { post } from '../api.js';

// Email er link (/confirm-email?userId=...&token=...) khulle ei page backend ke confirm korte bole
export default function ConfirmEmail() {
  const [q] = useSearchParams();
  const [state, setState] = useState({ t: '', s: 'Confirm hocche...' });

  useEffect(() => {
    const userId = q.get('userId');
    const token = q.get('token');
    if (!userId || !token) { setState({ t: 'err', s: 'Link ta thik na.' }); return; }
    post('/api/auth/confirm-email', { userId, token })
      .then(() => setState({ t: 'ok', s: 'Email confirm hoyeche. Ekhon login korte paro.' }))
      .catch((e) => setState({ t: 'err', s: e.message }));
  }, []);

  return (
    <div className="panel auth">
      <h2>Email confirmation</h2>
      <div className={`note ${state.t}`}>{state.s}</div>
      <Link className="btn" to="/login">Go to login</Link>
    </div>
  );
}
