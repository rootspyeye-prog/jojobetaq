import React, { useState, useEffect, useCallback, useRef } from 'react';
import './SubAdminPanel.css';

const API = process.env.REACT_APP_BACKEND_URL;
const WS_URL = API.replace('https://', 'wss://').replace('http://', 'ws://');

const NAV_ICONS = {
  users: <svg className="sap-nav-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>,
  deposits: <svg className="sap-nav-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15 0-1.09 1.01-1.85 2.7-1.85 1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61 0 2.31 1.91 3.46 4.7 4.13 2.5.6 3 1.48 3 2.41 0 .69-.49 1.79-2.7 1.79-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55 0-2.84-2.43-3.81-4.7-4.4z"/></svg>,
  withdrawals: <svg className="sap-nav-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M19 14V6c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zm-2 0H3V6h14v8zm-7-7c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3zm13 0v11c0 1.1-.9 2-2 2H4v-2h17V7h2z"/></svg>,
  support: <svg className="sap-nav-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/><path d="M7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"/></svg>,
  payments: <svg className="sap-nav-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M20 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"/></svg>,
  logs: <svg className="sap-nav-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>,
  logout: <svg className="sap-nav-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/></svg>,
};
const PERM_LABELS = { users: 'Kullanicilar', deposits: 'Yatirimlar', withdrawals: 'Cekimler', support: 'Canli Destek', payments: 'Odemeler', logs: 'Loglar' };

export default function SubAdminPanel() {
  const [token, setToken] = useState(localStorage.getItem('sub_admin_token') || '');
  const [subAdmin, setSubAdmin] = useState(null);
  const [license, setLicense] = useState(null);
  const [tab, setTab] = useState('');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');

  const verify = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API}/api/sub-admin/me`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setSubAdmin(data.sub_admin);
        setLicense(data.license);
        if (data.sub_admin.permissions?.length) setTab(data.sub_admin.permissions[0]);
      } else { setToken(''); localStorage.removeItem('sub_admin_token'); }
    } catch { setToken(''); localStorage.removeItem('sub_admin_token'); }
  }, [token]);

  useEffect(() => { verify(); }, [verify]);

  const login = async (e) => {
    e.preventDefault(); setLoginError('');
    try {
      const res = await fetch(`${API}/api/sub-admin/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      localStorage.setItem('sub_admin_token', data.token);
      setToken(data.token);
      setSubAdmin(data.sub_admin);
      setLicense(data.license);
      if (data.sub_admin.permissions?.length) setTab(data.sub_admin.permissions[0]);
    } catch (err) { setLoginError(err.message); }
  };

  const logout = () => { setToken(''); setSubAdmin(null); localStorage.removeItem('sub_admin_token'); };

  if (!subAdmin) {
    return (
      <div className="sap-login-wrap">
        <div className="sap-login-card">
          <img src="/assets/img/jojobet-logo.png" alt="" style={{ height: 40 }} />
          <h2 className="sap-login-title">Yonetici Paneli</h2>
          <p className="sap-login-sub">Alt yonetici giris</p>
          {loginError && <div className="sap-login-error">{loginError}</div>}
          <form onSubmit={login}>
            <input className="sap-login-input" placeholder="Kullanici adi" value={loginUser} onChange={e => setLoginUser(e.target.value)} data-testid="sa-login-user" />
            <input className="sap-login-input" type="password" placeholder="Sifre" value={loginPass} onChange={e => setLoginPass(e.target.value)} data-testid="sa-login-pass" />
            <button className="sap-login-btn" type="submit" data-testid="sa-login-btn">Giris Yap</button>
          </form>
        </div>
      </div>
    );
  }

  const perms = subAdmin.permissions || [];

  return (
    <div className="sap-wrap" data-testid="sub-admin-panel">
      <div className="sap-sidebar">
        <div className="sap-sidebar-header">
          <img src="/assets/img/jojobet-logo.png" alt="" className="sap-sidebar-logo" />
          <div className="sap-sidebar-badge">ALT YONETICI</div>
          <div className="sap-sidebar-user">{subAdmin.username}</div>
          <div className="sap-sidebar-license">{license?.name}</div>
        </div>
        {perms.map(pid => (
          <button key={pid} onClick={() => setTab(pid)} className={`sap-nav-item ${tab === pid ? 'active' : ''}`} data-testid={`sa-tab-${pid}`}>
            {NAV_ICONS[pid] || null}
            {PERM_LABELS[pid] || pid}
          </button>
        ))}
        <button onClick={logout} className="sap-nav-item sap-nav-logout" data-testid="sa-logout">
          {NAV_ICONS.logout}
          Cikis Yap
        </button>
      </div>

      <div className="sap-content">
        <div className="sap-content-header">
          <h2 className="sap-content-title">{PERM_LABELS[tab] || tab}</h2>
          <span className="sap-license-key">Lisans: {license?.license_key}</span>
        </div>

        {tab === 'users' && <UsersView token={token} />}
        {(tab === 'deposits' || tab === 'withdrawals') && <TransactionsView token={token} type={tab} />}
        {tab === 'support' && <ChatView token={token} />}
        {tab === 'payments' && <div className="sap-empty">Odeme yontemleri bolumu yaklasinda</div>}
        {tab === 'logs' && <div className="sap-empty">Log bolumu yaklasinda</div>}
      </div>
    </div>
  );
}

function UsersView({ token }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/api/sub-admin/users`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) { const d = await res.json(); setUsers(d.users || []); }
      } catch {}
      setLoading(false);
    })();
  }, [token]);

  const totalBalance = users.reduce((s, u) => s + (u.balance || 0), 0);

  if (loading) return <div className="sap-loading">Yukleniyor...</div>;
  return (
    <>
      <div className="sap-stats">
        <div className="sap-stat-card"><div className="sap-stat-label">Toplam Kullanici</div><div className="sap-stat-value gold">{users.length}</div></div>
        <div className="sap-stat-card"><div className="sap-stat-label">Toplam Bakiye</div><div className="sap-stat-value green">{totalBalance.toFixed(2)} TL</div></div>
        <div className="sap-stat-card"><div className="sap-stat-label">Jojobet Kullanicilari</div><div className="sap-stat-value">{users.filter(u => u.register_source === 'jojobet').length}</div></div>
      </div>
      <div className="sap-table-wrap">
        <table className="sap-table">
          <thead><tr><th>Kullanici</th><th>Email</th><th>Bakiye</th><th>Kaynak</th><th>Kayit Tarihi</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td style={{fontWeight:700}}>{u.username}</td>
                <td>{u.email}</td>
                <td style={{color:'#4caf50',fontWeight:700}}>{(u.balance || 0).toFixed(2)} TL</td>
                <td><span className={`sap-status ${u.register_source === 'jojobet' ? 'approved' : 'pending'}`}>{u.register_source || 'Site'}</span></td>
                <td style={{color:'#888',fontSize:'11px'}}>{u.created_at ? new Date(u.created_at).toLocaleDateString('tr-TR') : '-'}</td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan="5" className="sap-empty">Kullanici yok</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function TransactionsView({ token, type }) {
  const [txs, setTxs] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API}/api/sub-admin/transactions`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) { const d = await res.json(); setTxs((d.transactions || []).filter(t => t.type === (type === 'deposits' ? 'deposit' : 'withdrawal'))); }
      } catch {}
      setLoading(false);
    })();
  }, [token, type]);

  const total = txs.reduce((s, t) => s + (t.amount || 0), 0);
  const pending = txs.filter(t => t.status === 'pending').length;

  if (loading) return <div className="sap-loading">Yukleniyor...</div>;
  return (
    <>
      <div className="sap-stats">
        <div className="sap-stat-card"><div className="sap-stat-label">Toplam Islem</div><div className="sap-stat-value gold">{txs.length}</div></div>
        <div className="sap-stat-card"><div className="sap-stat-label">Toplam Tutar</div><div className="sap-stat-value green">{total.toFixed(2)} TL</div></div>
        <div className="sap-stat-card"><div className="sap-stat-label">Bekleyen</div><div className="sap-stat-value">{pending}</div></div>
      </div>
      <div className="sap-table-wrap">
        <table className="sap-table">
          <thead><tr><th>Tarih</th><th>Kullanici</th><th>Tutar</th><th>Yontem</th><th>Durum</th><th>Dekont</th></tr></thead>
          <tbody>
            {txs.map(tx => (
              <tr key={tx.id}>
                <td style={{fontSize:'12px'}}>{new Date(tx.created_at).toLocaleString('tr-TR')}</td>
                <td>{tx.user_id?.slice(0, 8)}</td>
                <td style={{color:'#4caf50',fontWeight:700}}>{(tx.amount || 0).toFixed(2)} TL</td>
                <td>{tx.method_name || '-'}</td>
                <td><span className={`sap-status ${tx.status}`}>{tx.status === 'pending' ? 'Bekliyor' : tx.status === 'approved' ? 'Onaylandi' : 'Reddedildi'}</span></td>
                <td>{tx.receipt_path ? <button className="sap-receipt-btn" onClick={() => window.open(`${API}/api/files/download?path=${encodeURIComponent(tx.receipt_path)}&auth=${token}`, '_blank')}>Indir</button> : <span style={{color:'#555'}}>-</span>}</td>
              </tr>
            ))}
            {txs.length === 0 && <tr><td colSpan="6" className="sap-empty">Islem yok</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ChatView({ token }) {
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const ws = new WebSocket(`${WS_URL}/api/ws/admin/chat?token=${token}`);
    wsRef.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.type === 'active_sessions') setSessions(data.sessions || []);
      if (data.type === 'online_users') {
        setSessions(prev => prev.map(s => ({ ...s, is_online: (data.users || []).includes(s.user_id) })));
      }
      if (data.type === 'session_messages') {
        if (data.session_id === activeSession?.session_id) setMessages(data.messages || []);
      }
      if (data.type === 'new_message') {
        setMessages(prev => [...prev, data]);
      }
      if (data.type === 'new_session') {
        setSessions(prev => {
          if (prev.find(s => s.session_id === data.session.session_id)) return prev;
          return [data.session, ...prev];
        });
      }
    };
    return () => { if (ws.readyState === WebSocket.OPEN) ws.close(); };
  }, [token]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const selectSession = (session) => {
    setActiveSession(session);
    setMessages([]);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'get_messages', session_id: session.session_id }));
    }
  };

  const sendMsg = () => {
    if (!input.trim() || !activeSession || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({
      type: 'admin_message',
      user_id: activeSession.user_id,
      session_id: activeSession.session_id,
      content: input.trim()
    }));
    setInput('');
  };

  const formatTime = (t) => { try { return new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };

  return (
    <div className="sap-chat-wrap">
      <div className="sap-chat-sessions">
        <div className="sap-chat-sessions-title">
          Sohbetler ({sessions.length})
          <span style={{ float: 'right', fontSize: 10, color: connected ? '#4caf50' : '#ff4444' }}>{connected ? 'Bagli' : 'Baglantiyi bekliyorum...'}</span>
        </div>
        {sessions.map(s => (
          <button key={s.session_id} onClick={() => selectSession(s)} className={`sap-session-item ${activeSession?.session_id === s.session_id ? 'active' : ''}`}>
            <div className="sap-session-user">
              {s.username || s.user_id?.slice(0, 8)}
              <span className="sap-session-online" style={{ background: s.is_online ? '#4caf50' : '#555' }} />
            </div>
            <div style={{ color: '#888', fontSize: 11, marginTop: 2 }}>{s.reason || 'Genel'}</div>
          </button>
        ))}
        {sessions.length === 0 && <div className="sap-empty">Aktif sohbet yok</div>}
      </div>

      <div className="sap-chat-area">
        {activeSession ? (
          <>
            <div className="sap-chat-header">
              {activeSession.username || activeSession.user_id?.slice(0, 8)}
              <span style={{ color: activeSession.is_online ? '#4caf50' : '#555', fontSize: 11, marginLeft: 8 }}>
                {activeSession.is_online ? 'Cevrimici' : 'Cevrimdisi'}
              </span>
            </div>
            <div className="sap-chat-messages">
              {messages.map((msg, i) => (
                <div key={msg.id || i} className={`sap-chat-msg ${msg.sender === 'user' ? 'user' : 'admin'}`}>
                  {msg.content}
                  <div className="sap-chat-msg-time">{formatTime(msg.timestamp)}</div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <div className="sap-chat-input-row">
              <input className="sap-chat-input" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMsg()} placeholder="Mesaj yazin..." data-testid="sa-chat-input" />
              <button className="sap-chat-send" onClick={sendMsg} data-testid="sa-chat-send">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#0e1e0e"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" /></svg>
              </button>
            </div>
          </>
        ) : (
          <div className="sap-empty" style={{ margin: 'auto' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="#333" style={{ marginBottom: 12 }}><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z" /><path d="M7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z" /></svg>
            <div>Bir sohbet secin</div>
          </div>
        )}
      </div>
    </div>
  );
}
