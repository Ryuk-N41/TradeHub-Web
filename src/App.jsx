import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { api, auth, post } from './api.js';
import { connect } from './realtime.js';
import { useToast } from './toast.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Market from './pages/Market.jsx';
import Product from './pages/Product.jsx';
import { SignalDetail, SignalList } from './pages/Signals.jsx';
import Wallet from './pages/Wallet.jsx';
import Seller from './pages/Seller.jsx';
import { ForumList, Topic } from './pages/Forum.jsx';
import Notifications from './pages/Notifications.jsx';
import ConfirmEmail from './pages/ConfirmEmail.jsx';
import Admin from './pages/Admin.jsx';
import Demo from './pages/Demo.jsx';
import Calendar from './pages/Calendar.jsx';
import Contests from './pages/Contests.jsx';
import { ArticleList, ArticleView } from './pages/Articles.jsx';
import Messages from './pages/Messages.jsx';
import Journal from './pages/Journal.jsx';
import { FreelanceDetail, FreelanceList } from './pages/Freelance.jsx';
import Watchlist from './pages/Watchlist.jsx';
import Purchases from './pages/Purchases.jsx';
import SellerProfile from './pages/SellerProfile.jsx';
import SignalsManage from './pages/SignalsManage.jsx';
import { ForgotPassword, ResetPassword, Settings } from './pages/Password.jsx';
import Favorites from './pages/Favorites.jsx';
import ProductManage from './pages/ProductManage.jsx';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

const NAV = [
  ['/', 'Home'], ['/market', 'Marketplace'], ['/signals', 'Signals'], ['/codebase', 'CodeBase'],
  ['/freelance', 'Freelance'], ['/forum', 'Forum'], ['/articles', 'Articles'], ['/messages', 'Messages'], ['/wallet', 'Wallet'], ['/seller', 'Seller dashboard'], ['/purchases', 'My purchases'], ['/favorites', 'Favorites'], ['/settings', 'Settings'], ['/admin', 'Admin'],
];
const TOOLS = [['/demo', 'Demo accounts'], ['/watchlist', 'Watchlist'], ['/calendar', 'Calendar'], ['/journal', 'Journal'], ['/contests', 'Contests']];

function Soon() {
  return (
    <div className="panel" style={{ padding: 40, textAlign: 'center' }}>
      <h2>404 - Page paoa jayni</h2>
      <Link className="btn" to="/">Home e jao</Link>
    </div>
  );
}

function Search() {
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const nav = useNavigate();
  const timer = useRef();

  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length < 2) { setRes(null); return; }
    timer.current = setTimeout(() => {
      api(`/api/search/suggest?q=${encodeURIComponent(q.trim())}`).then(setRes).catch(() => setRes(null));
    }, 250);
    return () => clearTimeout(timer.current);
  }, [q]);

  const go = (path) => { setQ(''); setRes(null); nav(path); };
  return (
    <div className="search">
      <input aria-label="Search" placeholder="Search products, signals, sellers..." value={q} onChange={(e) => setQ(e.target.value)} />
      {res && (
        <div className="drop panel">
          {res.products?.length === 0 && res.sellers?.length === 0 && <div className="muted pad">Kichu pawa jayni</div>}
          {res.products?.map((p) => (
            <button key={p.id} className="item" onClick={() => go(`/market/${p.id}`)}>{p.title}<span className="muted">{p.type}</span></button>
          ))}
          {res.sellers?.map((s) => (
            <button key={s.id} className="item" onClick={() => go(`/sellers/${s.id}`)}>{s.displayName}<span className="muted">seller</span></button>
          ))}
        </div>
      )}
    </div>
  );
}

function Topbar({ onMenu }) {
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);
  const nav = useNavigate();

  useEffect(() => {
    if (!user) { setUnread(0); return; }
    const load = () => api('/api/notifications/unread-count').then((r) => setUnread(r.count)).catch(() => {});
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [user]);

  const toast = useToast();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme); }, [theme]);
  // Real-time: notification/message shathe shathe ashe (SignalR), polling ta fallback
  useEffect(() => {
    if (!user) return undefined;
    return connect({
      notification: (n) => { setUnread((c) => c + 1); toast(n.message); },
      message: () => { toast('Notun message ashche'); window.dispatchEvent(new Event('tradehub:message')); },
      jobMessage: () => window.dispatchEvent(new Event('tradehub:message')),
    });
  }, [user]);

  return (
    <header className="topbar">
      <button className="btn ghost menu" onClick={onMenu} aria-label="Menu">☰</button>
      <button className="btn ghost" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Theme">{theme === 'dark' ? '☀' : '☾'}</button>
      <Search />
      {user ? (
        <>
          <button className="btn ghost" onClick={() => nav('/notifications')} aria-label="Notifications">
            Alerts{unread > 0 && <span className="badge">{unread}</span>}
          </button>
          <div className="user"><span className="avatar">{user.displayName?.[0]?.toUpperCase()}</span>{user.displayName}</div>
          <button className="btn ghost" onClick={logout}>Logout</button>
        </>
      ) : (
        <button className="btn" onClick={() => nav('/login')}>Login</button>
      )}
    </header>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [menu, setMenu] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    if (auth.token) api('/api/auth/me').then(setUser).catch(() => auth.clear());
  }, []);

  const logout = async () => {
    try { await post('/api/auth/logout', { refreshToken: auth.refresh }); } catch { /* ignore */ }
    auth.clear(); setUser(null); nav('/');
  };

  return (
    <AuthCtx.Provider value={{ user, setUser, logout }}>
      <div className="shell">
        <aside className={menu ? 'side open' : 'side'} onClick={() => setMenu(false)}>
          <div className="logo">Trade<span>Hub</span></div>
          {NAV.filter(([to]) => to !== '/admin' || user?.isAdmin).map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'nav on' : 'nav')}>{label}</NavLink>
          ))}
          <div className="muted cap">TRADING</div>
          {TOOLS.map(([to, label]) => (
            <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'nav on' : 'nav')}>{label}</NavLink>
          ))}
        </aside>
        <div className="main">
          <Topbar onMenu={() => setMenu(!menu)} />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/confirm-email" element={<ConfirmEmail />} />
            <Route path="/market" element={<Market />} />
            <Route path="/market/:id" element={<Product />} />
            <Route path="/signals" element={<SignalList />} />
            <Route path="/signals/:id" element={<SignalDetail />} />
            <Route path="/wallet" element={<Wallet />} />
            <Route path="/codebase" element={<Market codebase />} />
            <Route path="/forum" element={<ForumList />} />
            <Route path="/forum/:id" element={<Topic />} />
            <Route path="/seller" element={<Seller />} />
            <Route path="/seller/products/:id" element={<ProductManage />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/demo" element={<Demo />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/contests" element={<Contests />} />
            <Route path="/articles" element={<ArticleList />} />
            <Route path="/articles/:id" element={<ArticleView />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/freelance" element={<FreelanceList />} />
            <Route path="/freelance/:id" element={<FreelanceDetail />} />
            <Route path="/watchlist" element={<Watchlist />} />
            <Route path="/purchases" element={<Purchases />} />
            <Route path="/sellers/:id" element={<SellerProfile />} />
            <Route path="/signals/manage" element={<SignalsManage />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="*" element={<Soon />} />
          </Routes>
        </div>
      </div>
    </AuthCtx.Provider>
  );
}
