import { useEffect, useState } from 'react';
import { api, post } from './api.js';
import { useAuth } from './App.jsx';

export default function FollowButton({ userId }) {
  const { user } = useAuth();
  const [s, setS] = useState(null);
  const load = () => api(`/api/follow/${userId}/stats`).then(setS).catch(() => {});
  useEffect(() => { load(); }, [userId, user]);
  if (!s || user?.id === userId) return s ? <span className="muted">{s.followers} followers</span> : null;
  const toggle = async () => { if (!user) return; try { await post(`/api/follow/${userId}`); load(); } catch { /* ignore */ } };
  return (
    <span className="inline">
      <button className={`btn sm ${s.isFollowing ? 'ghost' : ''}`} onClick={toggle} disabled={!user}>{s.isFollowing ? 'Following' : 'Follow'}</button>
      <span className="muted">{s.followers} followers</span>
    </span>
  );
}
