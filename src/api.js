export const BASE = import.meta.env.VITE_API_URL || 'https://localhost:7123';

export const auth = {
  get token() { return localStorage.getItem('at'); },
  get refresh() { return localStorage.getItem('rt'); },
  save(t) { localStorage.setItem('at', t.accessToken); localStorage.setItem('rt', t.refreshToken); },
  clear() { localStorage.removeItem('at'); localStorage.removeItem('rt'); },
};

function send(path, opts = {}) {
  const headers = { ...(opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(opts.headers || {}) };
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
  return fetch(BASE + path, { ...opts, headers });
}

// 401 hole refresh token diye ekbar notun token niye abar try kore
export async function api(path, opts = {}) {
  let res = await send(path, opts);
  if (res.status === 401 && auth.refresh) {
    const r = await fetch(BASE + '/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: auth.refresh }),
    });
    if (r.ok) { auth.save(await r.json()); res = await send(path, opts); } else auth.clear();
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    throw new Error(typeof data === 'string' ? data : data?.title || data?.[0]?.description || `Error ${res.status}`);
  }
  return data;
}

export const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body ?? {}) });

// Login lage emon file download (token header lage, tai simple <a href> cholbe na)
export async function download(path, name) {
  const res = await send(path, { headers: {} });
  if (!res.ok) throw new Error((await res.text()) || `Error ${res.status}`);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
