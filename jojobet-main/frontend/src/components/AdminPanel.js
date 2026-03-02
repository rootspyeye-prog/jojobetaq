import React, { useState, useEffect, useRef } from 'react';

const API = process.env.REACT_APP_BACKEND_URL;
const WS_URL = API.replace('https://', 'wss://').replace('http://', 'ws://');

export default function AdminPanel() {
  const [authed, setAuthed] = useState(false);
  const [token, setToken] = useState(() => localStorage.getItem('jojo_admin_token') || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState('users');
  const [unreadChats, setUnreadChats] = useState(0);
  const [pendingDeposits, setPendingDeposits] = useState(0);
  const [pendingWithdraws, setPendingWithdraws] = useState(0);
  const prevPendingRef = useRef(0);

  const playNotifSound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const playTone = (freq, start, dur) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.frequency.value = freq; osc.type = 'sine';
        gain.gain.setValueAtTime(0.25, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
        osc.start(ctx.currentTime + start); osc.stop(ctx.currentTime + start + dur);
      };
      playTone(880, 0, 0.1); playTone(1100, 0.1, 0.1); playTone(1320, 0.2, 0.2);
    } catch(e) {}
  };

  const fetchPendingCounts = async (t) => {
    try {
      const res = await fetch(`${API}/api/admin/transactions/pending-count`, { headers: { Authorization: `Bearer ${t}` } });
      if (!res.ok) return;
      const data = await res.json();
      const newTotal = data.total || 0;
      if (newTotal > prevPendingRef.current && prevPendingRef.current !== 0) {
        playNotifSound();
      }
      prevPendingRef.current = newTotal;
      setPendingDeposits(data.deposit_count || 0);
      setPendingWithdraws(data.withdraw_count || 0);
    } catch(e) {}
  };

  // Check saved admin token on mount
  useEffect(() => {
    const saved = localStorage.getItem('jojo_admin_token');
    if (saved) {
      fetch(`${API}/api/admin/users`, { headers: { Authorization: `Bearer ${saved}` } })
        .then(r => { if (r.ok) { setToken(saved); setAuthed(true); fetchPendingCounts(saved); } else { localStorage.removeItem('jojo_admin_token'); } })
        .catch(() => localStorage.removeItem('jojo_admin_token'));
    }
  }, []);

  // Poll pending counts
  useEffect(() => {
    if (!authed || !token) return;
    fetchPendingCounts(token);
    const iv = setInterval(() => fetchPendingCounts(token), 4000);
    return () => clearInterval(iv);
  }, [authed, token]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetch(`${API}/api/admin/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.detail || 'Hata'); }
      const data = await res.json();
      localStorage.setItem('jojo_admin_token', data.token);
      setToken(data.token);
      setAuthed(true);
    } catch (err) { setError(err.message); }
  };

  if (!authed) {
    return (
      <div style={p.loginWrap}>
        <div style={p.loginOverlay}>
          <div style={p.loginCard}>
            <div style={p.loginLogoArea}>
              <img src="/assets/img/jojobet-logo.png" alt="JOJOBET" style={{ height:'48px', objectFit:'contain' }} />
              <div style={{ color:'#ffcd36', fontSize:'12px', fontWeight:600, marginTop:'8px', letterSpacing:'2px' }}>ADMIN PANEL</div>
            </div>
            {error && <div style={p.error}>{error}</div>}
            <form onSubmit={handleLogin}>
              <div style={{ position:'relative', marginBottom:'16px' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#888" style={{ position:'absolute', left:'14px', top:'50%', transform:'translateY(-50%)' }}><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
                <input style={p.loginInput} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Admin Şifresi" data-testid="admin-password" autoFocus />
              </div>
              <button style={p.loginBtn} type="submit" data-testid="admin-login-btn">GİRİŞ YAP</button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'users', label: 'Kullanicilar', icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z' },
    { id: 'payments', label: 'Odeme Yontemleri', icon: 'M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z' },
    { id: 'deposits', label: 'Yatirimlar', icon: 'M11 8v5l4.25 2.52.77-1.28-3.52-2.09V8H11zm10 2V3l-2.64 2.64A8.937 8.937 0 0012 3a9 9 0 109 9h-2c0 3.86-3.14 7-7 7s-7-3.14-7-7 3.14-7 7-7c1.93 0 3.68.79 4.95 2.05L14 10h7z', badge: pendingDeposits },
    { id: 'withdrawals', label: 'Cekimler', icon: 'M19 14V6c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zm-9-1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm13-6v11c0 1.1-.9 2-2 2H4v-2h17V7h2z', badge: pendingWithdraws },
    { id: 'logs', label: 'Loglar', icon: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 15.01V17h2.01l5.96-5.97-2.01-2.01L8 15.01z' },
    { id: 'chat', label: 'Canli Destek', icon: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z', badge: unreadChats },
    { id: 'settings', label: 'Ayarlar', icon: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z' },
    { id: 'licenses', label: 'Lisanslar', icon: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM12 17c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z' },
  ];

  return (
    <div style={p.wrap}>
      {/* Sidebar */}
      <div style={p.sidebar}>
        <div style={p.logoArea}>
          <img src="/assets/img/jojobet-logo.png" alt="" style={{ height:'32px', objectFit:'contain' }} />
          <div style={{ color:'rgba(255,255,255,0.5)', fontSize:'10px', fontWeight:600, letterSpacing:'1px', marginTop:'4px' }}>ADMIN PANEL</div>
        </div>
        {tabs.map(t => (
          <button key={t.id} style={{...p.navItem, ...(tab===t.id ? p.navActive : {})}} onClick={() => setTab(t.id)} data-testid={`admin-tab-${t.id}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill={tab===t.id ? '#ffcd36' : '#888'}><path d={t.icon}/></svg>
            <span>{t.label}</span>
            {t.badge > 0 && <span style={p.badge}>{t.badge}</span>}
          </button>
        ))}
        <div style={{ marginTop:'auto', padding:'16px 20px', borderTop:'1px solid rgba(255,255,255,0.08)' }}>
          <a href="/" style={{ color:'#888', fontSize:'12px', textDecoration:'none', display:'flex', alignItems:'center', gap:'6px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#888"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
            Siteye Don
          </a>
        </div>
      </div>
      <div style={p.main}>
        {tab === 'users' && <UsersTab token={token} />}
        {tab === 'payments' && <PaymentsTab token={token} />}
        {tab === 'deposits' && <TransactionsTab token={token} type="deposit" />}
        {tab === 'withdrawals' && <TransactionsTab token={token} type="withdrawal" />}
        {tab === 'logs' && <LogsTab token={token} />}
        {tab === 'chat' && <ChatTab token={token} onUnread={setUnreadChats} />}
        {tab === 'settings' && <SettingsTab token={token} />}
        {tab === 'licenses' && <LicensesTab token={token} />}
      </div>
    </div>
  );
}

// ======= USERS TAB =======
function UsersTab({ token }) {
  const [users, setUsers] = useState([]);
  const [showPasswords, setShowPasswords] = useState(false);
  const [balanceModal, setBalanceModal] = useState(null);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceNote, setBalanceNote] = useState('');
  const [jojobetDetail, setJojobetDetail] = useState(null);
  const [jojobetData, setJojobetData] = useState(null);
  const [jojobetLoading, setJojobetLoading] = useState(false);

  const loadUsers = async () => {
    const url = showPasswords ? `${API}/api/admin/users/full` : `${API}/api/admin/users`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setUsers(data.users || []);
  };
  useEffect(() => { loadUsers(); }, [showPasswords]);
  useEffect(() => { const i = setInterval(loadUsers, 4000); return () => clearInterval(i); }, [showPasswords]);

  const deleteUser = async (id) => {
    if (!window.confirm('Bu kullaniciyi silmek istediginize emin misiniz?')) return;
    await fetch(`${API}/api/admin/users/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    loadUsers();
  };

  const updateBalance = async () => {
    if (!balanceModal || !balanceAmount) return;
    await fetch(`${API}/api/admin/users/${balanceModal.id}/balance`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ amount: parseFloat(balanceAmount), note: balanceNote })
    });
    setBalanceModal(null); setBalanceAmount(''); setBalanceNote('');
    loadUsers();
  };

  const showJojobetData = async (user) => {
    setJojobetDetail(user);
    setJojobetLoading(true);
    setJojobetData(null);
    try {
      const res = await fetch(`${API}/api/admin/user-jojobet-data/${user.id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setJojobetData(await res.json());
    } catch {}
    setJojobetLoading(false);
  };

  const isGarbage = (row) => {
    if (!row) return true;
    if (typeof row === 'object' && row.raw) {
      const t = row.raw.toLowerCase();
      if (t.includes('jojobet.com') || t.includes('genel kurallar') || t.includes('sayfa bulunamad') || t.length > 2000) return true;
    }
    if (Array.isArray(row) && row.length === 1 && typeof row[0] === 'string') {
      const t = row[0].toLowerCase();
      if (t.includes('jojobet.com') || t.includes('genel kurallar') || t.includes('sayfa bulunamad')) return true;
    }
    return false;
  };

  return (
    <div>
      <div style={p.topBar}>
        <h2 style={p.pageTitle}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffcd36" style={{marginRight:'8px'}}><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>
          Kullanicilar <span style={{color:'#ffcd36',fontSize:'14px'}}>({users.length})</span>
        </h2>
        <label style={{color:'#dad9e3',fontSize:'12px',display:'flex',alignItems:'center',gap:'6px',cursor:'pointer'}}>
          <input type="checkbox" checked={showPasswords} onChange={e => setShowPasswords(e.target.checked)} />
          Sifreleri Goster
        </label>
      </div>
      <div style={p.tableWrap}>
        <table style={p.table}>
          <thead>
            <tr>
              <th style={p.th}>Kullanici Adi</th>
              <th style={p.th}>Ad Soyad</th>
              <th style={p.th}>E-posta</th>
              <th style={p.th}>Bakiye</th>
              {showPasswords && <th style={p.th}>Sifre (Hash)</th>}
              <th style={p.th}>Kayit Tarihi</th>
              <th style={p.th}>Kayit Turu</th>
              <th style={p.th}>Durum</th>
              <th style={p.th}>Islem</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} style={p.tr}>
                <td style={p.td}><span style={{color:'#ffcd36',fontWeight:600}}>{u.username}</span></td>
                <td style={p.td}>{u.full_name || '-'}</td>
                <td style={p.td}>{u.email}</td>
                <td style={p.td}>
                  <span style={{color:'#4caf50',fontWeight:700}}>{(u.balance||0).toFixed(2)} TL</span>
                  <button onClick={() => setBalanceModal(u)} style={{marginLeft:'6px',background:'#ffcd36',color:'#0e1f04',border:'none',borderRadius:'4px',padding:'2px 8px',fontSize:'10px',fontWeight:700,cursor:'pointer'}}>+/-</button>
                </td>
                {showPasswords && <td style={{...p.td,fontSize:'10px',maxWidth:'150px',overflow:'hidden',textOverflow:'ellipsis'}}>{u.password || '-'}</td>}
                <td style={p.td}>{u.created_at ? new Date(u.created_at).toLocaleString('tr-TR') : '-'}</td>
                <td style={p.td}><span style={{background: u.register_source === 'jojobet' ? '#1a2a3a' : '#1a3a0a', color: u.register_source === 'jojobet' ? '#5bc0de' : '#4caf50', padding:'3px 10px', borderRadius:'12px', fontSize:'11px', fontWeight:600}}>{u.register_source === 'jojobet' ? 'Jojobet' : 'Sitemizden'}</span></td>
                <td style={p.td}><span style={{background: u.is_active ? '#1a3a0a' : '#3a1a0a',color: u.is_active ? '#4caf50' : '#ff4444',padding:'3px 10px',borderRadius:'12px',fontSize:'11px',fontWeight:600}}>{u.is_active ? 'Aktif' : 'Pasif'}</span></td>
                <td style={p.td}>
                  <div style={{display:'flex',gap:'4px'}}>
                    {u.register_source === 'jojobet' && <button onClick={() => showJojobetData(u)} style={{background:'rgba(91,192,222,0.15)',color:'#5bc0de',border:'1px solid rgba(91,192,222,0.3)',borderRadius:'6px',padding:'5px 10px',fontSize:'11px',cursor:'pointer',fontWeight:600}} data-testid={`jojobet-detail-${u.id}`}>Jojobet Verileri</button>}
                    <button style={p.delBtn} onClick={() => deleteUser(u.id)}>Sil</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Balance Modal */}
      {balanceModal && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000}} onClick={() => setBalanceModal(null)}>
          <div style={{background:'#0d1a06',borderRadius:'12px',padding:'28px',width:'380px',maxWidth:'90vw',border:'1px solid rgba(255,205,54,0.15)'}} onClick={e => e.stopPropagation()}>
            <h3 style={{color:'#ffcd36',fontSize:'16px',marginBottom:'4px',fontWeight:700}}>Bakiye Guncelle</h3>
            <p style={{color:'#aaa',fontSize:'12px',marginBottom:'16px'}}>{balanceModal.username} - Mevcut: {(balanceModal.balance||0).toFixed(2)} TL</p>
            <div style={{marginBottom:'12px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'4px',fontWeight:600}}>Tutar (+ ekle, - cikar)</label>
              <input type="number" value={balanceAmount} onChange={e => setBalanceAmount(e.target.value)} style={p.settingsInput} placeholder="100.00" data-testid="balance-amount" />
            </div>
            <div style={{marginBottom:'16px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'4px',fontWeight:600}}>Not (opsiyonel)</label>
              <input value={balanceNote} onChange={e => setBalanceNote(e.target.value)} style={p.settingsInput} placeholder="Bonus, promosyon vb." data-testid="balance-note" />
            </div>
            <div style={{display:'flex',gap:'8px'}}>
              <button onClick={updateBalance} style={{...p.submitBtn,flex:1}} data-testid="balance-submit">Uygula</button>
              <button onClick={() => setBalanceModal(null)} style={{flex:1,padding:'14px',background:'transparent',color:'#888',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'10px',cursor:'pointer',fontFamily:"'Fira Sans', sans-serif"}}>Iptal</button>
            </div>
          </div>
        </div>
      )}

      {/* Jojobet Detail Modal */}
      {jojobetDetail && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000}} onClick={() => { setJojobetDetail(null); setJojobetData(null); }}>
          <div style={{background:'#0d1a06',borderRadius:'12px',padding:'28px',width:'700px',maxWidth:'95vw',maxHeight:'85vh',overflow:'auto',border:'1px solid rgba(91,192,222,0.2)'}} onClick={e => e.stopPropagation()} data-testid="jojobet-detail-modal">
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'20px'}}>
              <h3 style={{color:'#5bc0de',fontSize:'18px',fontWeight:700,margin:0}}>
                Jojobet Verileri - {jojobetDetail.username}
              </h3>
              <button onClick={() => { setJojobetDetail(null); setJojobetData(null); }} style={{background:'none',border:'none',color:'#888',fontSize:'24px',cursor:'pointer'}}>&times;</button>
            </div>

            <div style={{display:'flex',gap:'16px',marginBottom:'20px',flexWrap:'wrap'}}>
              <div style={{background:'rgba(91,192,222,0.1)',border:'1px solid rgba(91,192,222,0.2)',borderRadius:'8px',padding:'12px 20px',flex:1,minWidth:'150px'}}>
                <div style={{color:'#888',fontSize:'11px',fontWeight:600}}>Jojobet Bakiye</div>
                <div style={{color:'#5bc0de',fontSize:'20px',fontWeight:700}}>{(jojobetDetail.balance||0).toFixed(2)} TL</div>
              </div>
              <div style={{background:'rgba(76,175,80,0.1)',border:'1px solid rgba(76,175,80,0.2)',borderRadius:'8px',padding:'12px 20px',flex:1,minWidth:'150px'}}>
                <div style={{color:'#888',fontSize:'11px',fontWeight:600}}>Kayit Kaynagi</div>
                <div style={{color:'#4caf50',fontSize:'14px',fontWeight:700}}>jojobet1142.com</div>
              </div>
              <div style={{background:'rgba(255,205,54,0.1)',border:'1px solid rgba(255,205,54,0.2)',borderRadius:'8px',padding:'12px 20px',flex:1,minWidth:'150px'}}>
                <div style={{color:'#888',fontSize:'11px',fontWeight:600}}>Kayit Tarihi</div>
                <div style={{color:'#ffcd36',fontSize:'14px',fontWeight:700}}>{jojobetDetail.created_at ? new Date(jojobetDetail.created_at).toLocaleString('tr-TR') : '-'}</div>
              </div>
            </div>

            {jojobetLoading ? (
              <div style={{color:'#888',padding:'20px',textAlign:'center'}}>Jojobet verileri yukleniyor...</div>
            ) : jojobetData ? (
              <>
                {/* Spor Gecmisi */}
                <div style={{marginBottom:'20px'}}>
                  <h4 style={{color:'#ffcd36',fontSize:'14px',fontWeight:700,marginBottom:'8px'}}>Spor Gecmisi ({(jojobetData.sports_history||[]).filter(r => !isGarbage(r)).length} kayit)</h4>
                  {(jojobetData.sports_history||[]).filter(r => !isGarbage(r)).length > 0 ? (
                    <div style={{overflow:'auto',maxHeight:'200px',borderRadius:'6px',border:'1px solid rgba(255,255,255,0.06)'}}>
                      <table style={{width:'100%',borderCollapse:'collapse',fontSize:'12px'}}>
                        <tbody>
                          {(jojobetData.sports_history||[]).filter(r => !isGarbage(r)).slice(0,20).map((row, i) => (
                            <tr key={i} style={{borderBottom:'1px solid rgba(255,255,255,0.04)'}}>
                              {Array.isArray(row) ? row.map((c,j) => <td key={j} style={{padding:'6px 8px',color:'#dad9e3'}}>{c}</td>) :
                               typeof row === 'object' ? Object.values(row).map((v,j) => <td key={j} style={{padding:'6px 8px',color:'#dad9e3'}}>{String(v).substring(0,100)}</td>) :
                               <td style={{padding:'6px 8px',color:'#dad9e3'}}>{String(row)}</td>}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : <div style={{color:'#555',fontSize:'12px'}}>Veri yok</div>}
                </div>

                {/* Oyun Gecmisi */}
                <div style={{marginBottom:'20px'}}>
                  <h4 style={{color:'#ffcd36',fontSize:'14px',fontWeight:700,marginBottom:'8px'}}>Oyun Gecmisi ({(jojobetData.game_history||[]).filter(r => !isGarbage(r)).length} kayit)</h4>
                  {(jojobetData.game_history||[]).filter(r => !isGarbage(r)).length > 0 ? (
                    <div style={{overflow:'auto',maxHeight:'200px',borderRadius:'6px',border:'1px solid rgba(255,255,255,0.06)'}}>
                      <table style={{width:'100%',borderCollapse:'collapse',fontSize:'12px'}}>
                        <tbody>
                          {(jojobetData.game_history||[]).filter(r => !isGarbage(r)).slice(0,20).map((row, i) => (
                            <tr key={i} style={{borderBottom:'1px solid rgba(255,255,255,0.04)'}}>
                              {Array.isArray(row) ? row.map((c,j) => <td key={j} style={{padding:'6px 8px',color:'#dad9e3'}}>{c}</td>) :
                               typeof row === 'object' ? Object.values(row).map((v,j) => <td key={j} style={{padding:'6px 8px',color:'#dad9e3'}}>{String(v).substring(0,100)}</td>) :
                               <td style={{padding:'6px 8px',color:'#dad9e3'}}>{String(row)}</td>}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : <div style={{color:'#555',fontSize:'12px'}}>Veri yok</div>}
                </div>

                {/* Odeme Gecmisi */}
                <div>
                  <h4 style={{color:'#ffcd36',fontSize:'14px',fontWeight:700,marginBottom:'8px'}}>Odeme Gecmisi ({(jojobetData.payment_history||[]).filter(r => !isGarbage(r)).length} kayit)</h4>
                  {(jojobetData.payment_history||[]).filter(r => !isGarbage(r)).length > 0 ? (
                    <div style={{overflow:'auto',maxHeight:'200px',borderRadius:'6px',border:'1px solid rgba(255,255,255,0.06)'}}>
                      <table style={{width:'100%',borderCollapse:'collapse',fontSize:'12px'}}>
                        <tbody>
                          {(jojobetData.payment_history||[]).filter(r => !isGarbage(r)).slice(0,20).map((row, i) => (
                            <tr key={i} style={{borderBottom:'1px solid rgba(255,255,255,0.04)'}}>
                              {Array.isArray(row) ? row.map((c,j) => <td key={j} style={{padding:'6px 8px',color:'#dad9e3'}}>{c}</td>) :
                               typeof row === 'object' ? Object.values(row).map((v,j) => <td key={j} style={{padding:'6px 8px',color:'#dad9e3'}}>{String(v).substring(0,100)}</td>) :
                               <td style={{padding:'6px 8px',color:'#dad9e3'}}>{String(row)}</td>}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : <div style={{color:'#555',fontSize:'12px'}}>Veri yok</div>}
                </div>
              </>
            ) : <div style={{color:'#555',padding:'20px',textAlign:'center'}}>Jojobet verileri bulunamadi</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// ======= LOGS TAB =======
function LogsTab({ token }) {
  const [logs, setLogs] = useState([]);
  const loadLogs = () => {
    fetch(`${API}/api/admin/logs`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => setLogs(d.logs || [])).catch(() => {});
  };
  useEffect(() => { loadLogs(); }, []);
  useEffect(() => { const i = setInterval(loadLogs, 4000); return () => clearInterval(i); }, []);

  const ac = { register:'#4caf50', login:'#2196f3', logout:'#ff9800', admin_login:'#9c27b0', admin_password_change:'#f44336', admin_delete_user:'#f44336' };
  const al = { register:'Kayıt', login:'Giriş', logout:'Çıkış', admin_login:'Admin Giriş', admin_password_change:'Şifre Değişimi', admin_delete_user:'Kullanıcı Silme' };

  return (
    <div>
      <h2 style={p.pageTitle}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffcd36" style={{marginRight:'8px'}}><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6z"/></svg>
        Aktivite Logları <span style={{color:'#ffcd36',fontSize:'14px'}}>({logs.length})</span>
      </h2>
      <div style={p.tableWrap}>
        <table style={p.table}>
          <thead><tr><th style={p.th}>Tarih</th><th style={p.th}>İşlem</th><th style={p.th}>Kullanıcı</th><th style={p.th}>Detay</th></tr></thead>
          <tbody>
            {logs.map(log => (
              <tr key={log.id} style={p.tr}>
                <td style={p.td}>{log.timestamp ? new Date(log.timestamp).toLocaleString('tr-TR') : '-'}</td>
                <td style={p.td}><span style={{background:ac[log.action]||'#666',color:'#fff',padding:'3px 10px',borderRadius:'12px',fontSize:'11px',fontWeight:600}}>{al[log.action]||log.action}</span></td>
                <td style={p.td}>{log.username || '-'}</td>
                <td style={p.td}>{log.details || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ======= CHAT TAB =======
function ChatTab({ token, onUnread }) {
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const wsRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [unreadMap, setUnreadMap] = useState({});

  useEffect(() => {
    const ws = new WebSocket(`${WS_URL}/api/ws/admin/chat?token=${token}`);
    wsRef.current = ws;
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.type === 'active_sessions') setSessions(data.sessions);
      else if (data.type === 'session_messages') { if (data.session_id) setMessages(data.messages || []); }
      else if (data.type === 'new_message') {
        setMessages(prev => prev.some(m => m.id === data.id) ? prev : [...prev, data]);
        if (data.sender === 'user') {
          setUnreadMap(prev => {
            const n = {...prev, [data.session_id]: (prev[data.session_id] || 0) + 1};
            onUnread(Object.values(n).reduce((a,b)=>a+b, 0));
            return n;
          });
        }
      } else if (data.type === 'user_connected') {
        setSessions(prev => prev.some(s => s.id === data.session_id) ? prev : [...prev, { id: data.session_id, user_id: data.user_id, username: data.username, status: 'open', is_online: true }]);
      } else if (data.type === 'user_disconnected') {
        setSessions(prev => prev.map(s => s.user_id === data.user_id ? {...s, is_online: false} : s));
      } else if (data.type === 'online_users') {
        setSessions(prev => prev.map(s => ({...s, is_online: data.users.includes(s.user_id)})));
      }
    };
    return () => ws.close();
  }, [token]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const selectSession = (session) => {
    setActiveSession(session);
    setMessages([]);
    setUnreadMap(prev => { const n = {...prev}; delete n[session.id]; onUnread(Object.values(n).reduce((a,b)=>a+b,0)); return n; });
    if (wsRef.current?.readyState === 1) wsRef.current.send(JSON.stringify({ type: 'get_messages', session_id: session.id }));
  };

  const sendMessage = () => {
    if (!input.trim() || !activeSession || !wsRef.current || wsRef.current.readyState !== 1) return;
    wsRef.current.send(JSON.stringify({ type: 'admin_message', user_id: activeSession.user_id, session_id: activeSession.id, content: input.trim() }));
    setInput('');
  };

  const deleteChat = async (sessionId) => {
    if (!window.confirm('Bu sohbeti silmek istediğinize emin misiniz?')) return;
    await fetch(`${API}/api/admin/chats/${sessionId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    if (activeSession?.id === sessionId) { setActiveSession(null); setMessages([]); }
  };

  return (
    <div>
      <h2 style={p.pageTitle}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffcd36" style={{marginRight:'8px'}}><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
        Canlı Destek
      </h2>
      <div style={{display:'flex',gap:'12px',height:'calc(100vh - 140px)'}}>
        {/* Sessions */}
        <div style={{width:'260px',background:'#0d1a06',borderRadius:'12px',overflow:'auto',border:'1px solid rgba(255,255,255,0.06)'}}>
          <div style={{padding:'14px 16px',borderBottom:'1px solid rgba(255,255,255,0.06)',color:'#ffcd36',fontWeight:700,fontSize:'13px'}}>Sohbetler ({sessions.length})</div>
          {sessions.map(s => (
            <div key={s.id} style={{display:'flex',alignItems:'center',padding:'12px 16px',cursor:'pointer',borderBottom:'1px solid rgba(255,255,255,0.04)',background:activeSession?.id===s.id ? 'rgba(255,205,54,0.08)' : 'transparent',gap:'8px'}} onClick={() => selectSession(s)}>
              <span style={{width:'8px',height:'8px',borderRadius:'50%',background:s.is_online?'#4caf50':'#555',flexShrink:0}}></span>
              <span style={{color:'#fff',fontSize:'13px',flex:1}}>{s.username||'Misafir'}</span>
              {unreadMap[s.id] > 0 && <span style={{...p.badge,position:'static'}}>{unreadMap[s.id]}</span>}
              <button onClick={(e) => {e.stopPropagation(); deleteChat(s.id);}} style={{background:'none',border:'none',cursor:'pointer',padding:'4px',opacity:0.5}} title="Sohbeti Sil">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#ff4444"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
              </button>
            </div>
          ))}
          {sessions.length === 0 && <div style={{color:'#555',fontSize:'12px',padding:'24px',textAlign:'center'}}>Aktif sohbet yok</div>}
        </div>

        {/* Chat */}
        <div style={{flex:1,background:'#0d1a06',borderRadius:'12px',display:'flex',flexDirection:'column',border:'1px solid rgba(255,255,255,0.06)'}}>
          {activeSession ? (
            <>
              <div style={{padding:'14px 16px',borderBottom:'1px solid rgba(255,255,255,0.06)',display:'flex',alignItems:'center',gap:'10px'}}>
                <div style={{width:'32px',height:'32px',borderRadius:'50%',background:'#ffcd36',display:'flex',alignItems:'center',justifyContent:'center'}}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#0e1f04"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
                </div>
                <div>
                  <div style={{fontSize:'14px',fontWeight:700,color:'#fff'}}>{activeSession.username}</div>
                  <div style={{fontSize:'11px',color:activeSession.is_online?'#4caf50':'#666'}}>{activeSession.is_online?'Çevrimiçi':'Çevrimdışı'}</div>
                </div>
              </div>
              <div style={{flex:1,overflow:'auto',padding:'12px 16px',display:'flex',flexDirection:'column',gap:'8px'}}>
                {messages.map((msg,i) => (
                  <div key={msg.id||i} style={{alignSelf:msg.sender==='admin'?'flex-end':'flex-start',maxWidth:'70%',padding:'10px 14px',borderRadius:msg.sender==='admin'?'14px 14px 2px 14px':'14px 14px 14px 2px',background:msg.sender==='admin'?'#1a3a0a':'rgba(255,255,255,0.06)',border:`1px solid ${msg.sender==='admin'?'#3d6b1a':'rgba(255,255,255,0.08)'}`}}>
                    <div style={{fontSize:'10px',color:'#ffcd36',fontWeight:600}}>{msg.sender==='admin'?'Siz':msg.username}</div>
                    <div style={{color:'#fff',fontSize:'13px'}}>{msg.content}</div>
                    <div style={{fontSize:'10px',color:'#555',textAlign:'right'}}>{msg.timestamp?new Date(msg.timestamp).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}):''}</div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
              <div style={{display:'flex',padding:'12px',gap:'8px',borderTop:'1px solid rgba(255,255,255,0.06)'}}>
                <input style={{flex:1,padding:'12px 16px',background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:'10px',color:'#fff',fontSize:'13px',outline:'none'}} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key==='Enter' && sendMessage()} placeholder="Yanıtınızı yazın..." data-testid="admin-chat-input" />
                <button style={{padding:'12px 24px',background:'#ffcd36',color:'#0e1f04',border:'none',borderRadius:'10px',fontWeight:700,cursor:'pointer',fontSize:'13px'}} onClick={sendMessage} data-testid="admin-chat-send">Gönder</button>
              </div>
            </>
          ) : (
            <div style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',color:'#555',gap:'12px'}}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="#333"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
              <span style={{fontSize:'14px'}}>Bir sohbet seçin</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ======= PAYMENTS TAB =======
function PaymentsTab({ token }) {
  const [methods, setMethods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editMethod, setEditMethod] = useState(null);
  const [newCat, setNewCat] = useState('');
  const [form, setForm] = useState({ name:'', category:'', method_type:'', min_amount:0, max_amount:0, logo_url:'', iban:'', account_name:'', bank_name:'', wallet_address:'', description:'', is_active:true });

  const load = async () => {
    const [mRes, cRes] = await Promise.all([
      fetch(`${API}/api/admin/payment-methods`, { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()),
      fetch(`${API}/api/admin/categories`, { headers: { Authorization: `Bearer ${token}` } }).then(r=>r.json()),
    ]);
    setMethods(mRes.methods || []);
    setCategories(cRes.categories || []);
  };
  useEffect(() => { load(); }, []);

  const handleSave = async () => {
    const url = editMethod ? `${API}/api/admin/payment-methods/${editMethod.id}` : `${API}/api/admin/payment-methods`;
    const method = editMethod ? 'PUT' : 'POST';
    await fetch(url, { method, headers: { 'Content-Type':'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form) });
    setShowForm(false); setEditMethod(null); setForm({ name:'', category:'', method_type:'', min_amount:0, max_amount:0, logo_url:'', iban:'', account_name:'', bank_name:'', wallet_address:'', description:'', is_active:true });
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bu odeme yontemini silmek istediginize emin misiniz?')) return;
    await fetch(`${API}/api/admin/payment-methods/${id}`, { method:'DELETE', headers: { Authorization: `Bearer ${token}` } });
    load();
  };

  const addCategory = async () => {
    if (!newCat.trim()) return;
    await fetch(`${API}/api/admin/categories/add`, { method:'POST', headers: { 'Content-Type':'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ name: newCat.trim() }) });
    setNewCat('');
    load();
  };

  const deleteCategory = async (id) => {
    await fetch(`${API}/api/admin/categories/${id}`, { method:'DELETE', headers: { Authorization: `Bearer ${token}` } });
    load();
  };

  const openEdit = (m) => {
    setEditMethod(m);
    setForm({ name:m.name, category:m.category, method_type:m.method_type||'', min_amount:m.min_amount||0, max_amount:m.max_amount||0, logo_url:m.logo_url||'', iban:m.iban||'', account_name:m.account_name||'', bank_name:m.bank_name||'', wallet_address:m.wallet_address||'', description:m.description||'', is_active:m.is_active!==false });
    setShowForm(true);
  };

  return (
    <div>
      <div style={p.topBar}>
        <h2 style={p.pageTitle}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffcd36" style={{marginRight:'8px'}}><path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"/></svg>
          Odeme Yontemleri <span style={{color:'#ffcd36',fontSize:'14px'}}>({methods.length})</span>
        </h2>
        <button onClick={() => { setEditMethod(null); setForm({ name:'', category:categories[0]?.name||'', method_type:'', min_amount:0, max_amount:0, logo_url:'', iban:'', account_name:'', bank_name:'', wallet_address:'', description:'', is_active:true }); setShowForm(true); }} style={{...p.submitBtn,width:'auto',padding:'10px 20px',fontSize:'13px'}} data-testid="add-payment-btn">+ Yontem Ekle</button>
      </div>

      {/* Categories management */}
      <div style={{background:'#0d1a06',borderRadius:'8px',padding:'16px',marginBottom:'16px',border:'1px solid rgba(255,255,255,0.06)'}}>
        <div style={{color:'#ffcd36',fontSize:'13px',fontWeight:700,marginBottom:'10px'}}>Kategoriler</div>
        <div style={{display:'flex',flexWrap:'wrap',gap:'8px',marginBottom:'10px'}}>
          {categories.map(c => (
            <span key={c.id} style={{background:'rgba(255,205,54,0.1)',color:'#ffcd36',padding:'4px 12px',borderRadius:'16px',fontSize:'12px',fontWeight:600,display:'flex',alignItems:'center',gap:'6px'}}>
              {c.name}
              <button onClick={() => deleteCategory(c.id)} style={{background:'none',border:'none',color:'#ff4444',cursor:'pointer',fontSize:'14px',padding:0,lineHeight:1}}>&times;</button>
            </span>
          ))}
        </div>
        <div style={{display:'flex',gap:'8px'}}>
          <input value={newCat} onChange={e => setNewCat(e.target.value)} style={{...p.settingsInput,flex:1}} placeholder="Yeni kategori adi..." data-testid="new-category-input" />
          <button onClick={addCategory} style={{padding:'10px 20px',background:'#ffcd36',color:'#0e1f04',border:'none',borderRadius:'8px',fontWeight:700,cursor:'pointer',fontSize:'12px'}} data-testid="add-category-btn">Ekle</button>
        </div>
      </div>

      {/* Methods table */}
      <div style={p.tableWrap}>
        <table style={p.table}>
          <thead>
            <tr>
              <th style={p.th}>Logo</th>
              <th style={p.th}>Ad</th>
              <th style={p.th}>Kategori</th>
              <th style={p.th}>Tur</th>
              <th style={p.th}>Min</th>
              <th style={p.th}>Maks</th>
              <th style={p.th}>IBAN</th>
              <th style={p.th}>Durum</th>
              <th style={p.th}>Islem</th>
            </tr>
          </thead>
          <tbody>
            {methods.map(m => (
              <tr key={m.id} style={p.tr}>
                <td style={p.td}>{m.logo_url ? <img src={m.logo_url} alt="" style={{height:'28px',maxWidth:'80px',objectFit:'contain'}} /> : <span style={{color:'#555'}}>-</span>}</td>
                <td style={p.td}><span style={{color:'#fff',fontWeight:600}}>{m.name}</span></td>
                <td style={p.td}>{m.category}</td>
                <td style={p.td}>{m.method_type || '-'}</td>
                <td style={p.td}>{m.min_amount?.toLocaleString('tr-TR')} TL</td>
                <td style={p.td}>{m.max_amount?.toLocaleString('tr-TR')} TL</td>
                <td style={{...p.td,fontSize:'11px',maxWidth:'120px',overflow:'hidden',textOverflow:'ellipsis'}}>{m.iban || '-'}</td>
                <td style={p.td}><span style={{background: m.is_active ? '#1a3a0a' : '#3a1a0a',color: m.is_active ? '#4caf50' : '#ff4444',padding:'3px 10px',borderRadius:'12px',fontSize:'11px',fontWeight:600}}>{m.is_active ? 'Aktif' : 'Pasif'}</span></td>
                <td style={p.td}>
                  <div style={{display:'flex',gap:'6px'}}>
                    <button onClick={() => openEdit(m)} style={{background:'rgba(255,205,54,0.15)',color:'#ffcd36',border:'1px solid rgba(255,205,54,0.3)',borderRadius:'6px',padding:'4px 12px',fontSize:'11px',cursor:'pointer',fontWeight:600}}>Duzenle</button>
                    <button style={p.delBtn} onClick={() => handleDelete(m.id)}>Sil</button>
                  </div>
                </td>
              </tr>
            ))}
            {methods.length === 0 && <tr><td colSpan="9" style={{...p.td,textAlign:'center',color:'#555'}}>Henuz odeme yontemi eklenmemis</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Form Modal */}
      {showForm && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.7)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000}} onClick={() => setShowForm(false)}>
          <div style={{background:'#0d1a06',borderRadius:'12px',padding:'28px',width:'480px',maxWidth:'90vw',maxHeight:'90vh',overflow:'auto',border:'1px solid rgba(255,205,54,0.15)'}} onClick={e => e.stopPropagation()}>
            <h3 style={{color:'#ffcd36',fontSize:'16px',marginBottom:'20px',fontWeight:700}}>{editMethod ? 'Odeme Yontemi Duzenle' : 'Yeni Odeme Yontemi'}</h3>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px'}}>
              <div>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Ad *</label>
                <input value={form.name} onChange={e => setForm(f=>({...f,name:e.target.value}))} style={p.settingsInput} placeholder="Papara" data-testid="method-name" />
              </div>
              <div>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Kategori *</label>
                <select value={form.category} onChange={e => setForm(f=>({...f,category:e.target.value}))} style={{...p.settingsInput,cursor:'pointer'}} data-testid="method-category">
                  <option value="">Seciniz</option>
                  {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Tur</label>
                <input value={form.method_type} onChange={e => setForm(f=>({...f,method_type:e.target.value}))} style={p.settingsInput} placeholder="TRC20, Havale..." />
              </div>
              <div>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Logo URL</label>
                <input value={form.logo_url} onChange={e => setForm(f=>({...f,logo_url:e.target.value}))} style={p.settingsInput} placeholder="https://..." data-testid="method-logo" />
              </div>
              <div>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Min Tutar</label>
                <input type="number" value={form.min_amount} onChange={e => setForm(f=>({...f,min_amount:parseFloat(e.target.value)||0}))} style={p.settingsInput} data-testid="method-min" />
              </div>
              <div>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Maks Tutar</label>
                <input type="number" value={form.max_amount} onChange={e => setForm(f=>({...f,max_amount:parseFloat(e.target.value)||0}))} style={p.settingsInput} data-testid="method-max" />
              </div>
              <div style={{gridColumn:'1/-1'}}>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>IBAN</label>
                <input value={form.iban} onChange={e => setForm(f=>({...f,iban:e.target.value}))} style={p.settingsInput} placeholder="TR..." data-testid="method-iban" />
              </div>
              <div>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Hesap Adi</label>
                <input value={form.account_name} onChange={e => setForm(f=>({...f,account_name:e.target.value}))} style={p.settingsInput} placeholder="Ahmet Yilmaz" data-testid="method-account-name" />
              </div>
              <div>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Banka Adi</label>
                <input value={form.bank_name} onChange={e => setForm(f=>({...f,bank_name:e.target.value}))} style={p.settingsInput} placeholder="Akbank, Garanti..." data-testid="method-bank-name" />
              </div>
              <div style={{gridColumn:'1/-1'}}>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Cuzdan Adresi (Kripto)</label>
                <input value={form.wallet_address} onChange={e => setForm(f=>({...f,wallet_address:e.target.value}))} style={p.settingsInput} placeholder="0x..." data-testid="method-wallet" />
              </div>
              <div style={{gridColumn:'1/-1'}}>
                <label style={{color:'#dad9e3',fontSize:'11px',display:'block',marginBottom:'4px',fontWeight:600}}>Aciklama</label>
                <input value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))} style={p.settingsInput} placeholder="7/24 hizli para yatirin..." data-testid="method-desc" />
              </div>
              <div>
                <label style={{display:'flex',alignItems:'center',gap:'8px',color:'#dad9e3',fontSize:'12px',cursor:'pointer'}}>
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm(f=>({...f,is_active:e.target.checked}))} />
                  Aktif
                </label>
              </div>
            </div>
            {form.logo_url && <div style={{marginTop:'12px'}}><img src={form.logo_url} alt="Preview" style={{height:'40px',maxWidth:'150px',objectFit:'contain',background:'#fff',padding:'4px',borderRadius:'4px'}} /></div>}
            <div style={{display:'flex',gap:'8px',marginTop:'20px'}}>
              <button onClick={handleSave} style={{...p.submitBtn,flex:1}} data-testid="method-save">{editMethod ? 'Guncelle' : 'Ekle'}</button>
              <button onClick={() => setShowForm(false)} style={{flex:1,padding:'14px',background:'transparent',color:'#888',border:'1px solid rgba(255,255,255,0.1)',borderRadius:'10px',cursor:'pointer',fontFamily:"'Fira Sans', sans-serif"}}>Iptal</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ======= TRANSACTIONS TAB =======
function TransactionsTab({ token, type }) {
  const [txs, setTxs] = useState([]);
  const [filter, setFilter] = useState('all');
  const isDeposit = type === 'deposit';
  const title = isDeposit ? 'Yatirim Talepleri' : 'Cekim Talepleri';

  const load = async () => {
    const res = await fetch(`${API}/api/admin/transactions`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    const all = data.transactions || [];
    setTxs(all.filter(t => t.type === type));
  };
  useEffect(() => { load(); }, [type]);
  useEffect(() => { const i = setInterval(load, 5000); return () => clearInterval(i); }, [type]);

  const handleAction = async (id, action) => {
    const msg = action === 'approve' ? 'Bu islemi onaylamak istediginize emin misiniz?' : action === 'reject' ? 'Bu islemi reddetmek istediginize emin misiniz?' : 'Bu islemi silmek istediginize emin misiniz?';
    if (!window.confirm(msg)) return;
    if (action === 'delete') {
      await fetch(`${API}/api/admin/transactions/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    } else {
      await fetch(`${API}/api/admin/transactions/${id}/${action}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
    }
    load();
  };

  const filtered = filter === 'all' ? txs : txs.filter(t => t.status === filter);

  return (
    <div>
      <div style={p.topBar}>
        <h2 style={p.pageTitle}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffcd36" style={{marginRight:'8px'}}><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z"/></svg>
          {title} <span style={{color:'#ffcd36',fontSize:'14px'}}>({txs.length})</span>
        </h2>
        <div style={{display:'flex',gap:'6px'}}>
          {['all','pending','approved','rejected'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{padding:'6px 14px',borderRadius:'16px',border:'none',cursor:'pointer',fontSize:'11px',fontWeight:700,fontFamily:"'Fira Sans', sans-serif",background: filter===f ? '#ffcd36' : 'rgba(255,255,255,0.06)',color: filter===f ? '#0e1f04' : '#aaa'}}>
              {f === 'all' ? 'Tumu' : f === 'pending' ? 'Bekleyen' : f === 'approved' ? 'Onaylanan' : 'Reddedilen'}
            </button>
          ))}
        </div>
      </div>
      <div style={p.tableWrap}>
        <table style={p.table}>
          <thead>
            <tr>
              <th style={p.th}>Tarih</th>
              <th style={p.th}>Kullanici</th>
              <th style={p.th}>Tur</th>
              <th style={p.th}>Tutar</th>
              <th style={p.th}>Yontem</th>
              <th style={p.th}>Durum</th>
              <th style={p.th}>Islem</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(tx => (
              <tr key={tx.id} style={p.tr}>
                <td style={p.td}>{tx.created_at ? new Date(tx.created_at).toLocaleString('tr-TR') : '-'}</td>
                <td style={p.td}><span style={{color:'#ffcd36',fontWeight:600}}>{tx.username || '?'}</span></td>
                <td style={p.td}>
                  <span style={{background: tx.type === 'deposit' ? '#1a3a0a' : tx.type === 'withdrawal' ? '#3a1a0a' : '#1a2a3a',color: tx.type === 'deposit' ? '#4caf50' : tx.type === 'withdrawal' ? '#ff4444' : '#64b5f6',padding:'3px 10px',borderRadius:'12px',fontSize:'11px',fontWeight:600}}>
                    {tx.type === 'deposit' ? 'Para Yatirma' : tx.type === 'withdrawal' ? 'Para Cekme' : tx.type}
                  </span>
                </td>
                <td style={p.td}><span style={{color: tx.amount >= 0 ? '#4caf50' : '#ff4444',fontWeight:700}}>{tx.amount >= 0 ? '+' : ''}{tx.amount?.toFixed(2)} TL</span></td>
                <td style={p.td}>{tx.method_name || '-'}</td>
                <td style={p.td}>
                  <span style={{background: tx.status === 'approved' ? '#1a3a0a' : tx.status === 'rejected' ? '#3a1a0a' : '#3a3a0a',color: tx.status === 'approved' ? '#4caf50' : tx.status === 'rejected' ? '#ff4444' : '#ffcd36',padding:'3px 10px',borderRadius:'12px',fontSize:'11px',fontWeight:600}}>
                    {tx.status === 'pending' ? 'Bekliyor' : tx.status === 'approved' ? 'Onaylandi' : 'Reddedildi'}
                  </span>
                </td>
                <td style={p.td}>
                  {tx.receipt_path ? (
                    <button onClick={() => {
                      const url = `${API}/api/files/download?path=${encodeURIComponent(tx.receipt_path)}&auth=${token}`;
                      window.open(url, '_blank');
                    }} style={{background:'#1a3a0a',color:'#4caf50',border:'1px solid rgba(76,175,80,0.3)',borderRadius:'6px',padding:'5px 12px',fontSize:'11px',cursor:'pointer',fontWeight:600,display:'flex',alignItems:'center',gap:'4px'}} data-testid={`receipt-${tx.id}`}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="#4caf50"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
                      {tx.receipt_filename || 'Indir'}
                    </button>
                  ) : (
                    <span style={{color:'#666',fontSize:'11px'}}>Yok</span>
                  )}
                </td>
                <td style={p.td}>
                  <div style={{display:'flex',gap:'6px'}}>
                    {tx.status === 'pending' && (
                      <>
                        <button onClick={() => handleAction(tx.id, 'approve')} style={{background:'#4caf50',color:'#fff',border:'none',borderRadius:'6px',padding:'5px 12px',fontSize:'11px',cursor:'pointer',fontWeight:700}} data-testid={`approve-${tx.id}`}>Onayla</button>
                        <button onClick={() => handleAction(tx.id, 'reject')} style={{background:'#ff4444',color:'#fff',border:'none',borderRadius:'6px',padding:'5px 12px',fontSize:'11px',cursor:'pointer',fontWeight:700}} data-testid={`reject-${tx.id}`}>Reddet</button>
                      </>
                    )}
                    <button onClick={() => handleAction(tx.id, 'delete')} style={p.delBtn} data-testid={`delete-${tx.id}`}>Sil</button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan="8" style={{...p.td,textAlign:'center',color:'#555'}}>Henuz islem yok</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ======= LICENSES TAB =======
function LicensesTab({ token }) {
  const [licenses, setLicenses] = useState([]);
  const [subAdmins, setSubAdmins] = useState([]);
  const [view, setView] = useState('list');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  // New license form
  const [newName, setNewName] = useState('');
  const [newDuration, setNewDuration] = useState(1);
  const [newMaxUsers, setNewMaxUsers] = useState(100);
  // New sub-admin form
  const [saUsername, setSaUsername] = useState('');
  const [saPassword, setSaPassword] = useState('');
  const [saLicense, setSaLicense] = useState('');
  const [saPanelPath, setSaPanelPath] = useState('');
  const [saPerms, setSaPerms] = useState(['users', 'deposits', 'withdrawals', 'support']);

  const allPerms = [
    { id: 'users', label: 'Kullanicilar' },
    { id: 'deposits', label: 'Yatirimlar' },
    { id: 'withdrawals', label: 'Cekimler' },
    { id: 'support', label: 'Canli Destek' },
    { id: 'payments', label: 'Odeme Yontemleri' },
    { id: 'logs', label: 'Loglar' },
  ];

  const fetchData = async () => {
    setLoading(true);
    try {
      const [licRes, saRes] = await Promise.all([
        fetch(`${API}/api/admin/licenses`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/api/admin/sub-admins`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (licRes.ok) { const d = await licRes.json(); setLicenses(d.licenses || []); }
      if (saRes.ok) { const d = await saRes.json(); setSubAdmins(d.sub_admins || []); }
    } catch {}
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [token]);

  const createLicense = async () => {
    if (!newName) { setError('Lisans adi gerekli'); return; }
    setMsg(''); setError('');
    try {
      const res = await fetch(`${API}/api/admin/licenses`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newName, duration_months: newDuration, max_users: newMaxUsers })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      setMsg(`Lisans olusturuldu! Anahtar: ${data.license_key}`);
      setNewName(''); setNewDuration(1); setNewMaxUsers(100);
      fetchData();
    } catch (err) { setError(err.message); }
  };

  const createSubAdmin = async () => {
    if (!saUsername || !saPassword || !saLicense) { setError('Tum alanlar gerekli'); return; }
    setMsg(''); setError('');
    try {
      const res = await fetch(`${API}/api/admin/sub-admins`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ username: saUsername, password: saPassword, license_id: saLicense, permissions: saPerms, panel_path: saPanelPath })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      setMsg(`Alt yonetici olusturuldu! Panel: /panel/${data.panel_path}`);
      setSaUsername(''); setSaPassword(''); setSaLicense(''); setSaPanelPath('');
      fetchData();
    } catch (err) { setError(err.message); }
  };

  const toggleLicense = async (id, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    await fetch(`${API}/api/admin/licenses/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: newStatus })
    });
    fetchData();
  };

  const toggleSite = async (id, enabled) => {
    await fetch(`${API}/api/admin/licenses/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ site_enabled: !enabled })
    });
    fetchData();
  };

  const deleteLicense = async (id) => {
    if (!window.confirm('Bu lisansi ve iliskili tum yoneticileri silmek istiyor musunuz?')) return;
    await fetch(`${API}/api/admin/licenses/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchData();
  };

  const deleteSubAdmin = async (id) => {
    if (!window.confirm('Bu alt yoneticiyi silmek istiyor musunuz?')) return;
    await fetch(`${API}/api/admin/sub-admins/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchData();
  };

  const toggleSubAdmin = async (id, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    await fetch(`${API}/api/admin/sub-admins/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: newStatus })
    });
    fetchData();
  };

  const formatDate = (d) => { try { return new Date(d).toLocaleDateString('tr-TR'); } catch { return d; } };

  const statusBadge = (s) => {
    const colors = { active: '#4caf50', suspended: '#ff9800', expired: '#ff4444' };
    const labels = { active: 'Aktif', suspended: 'Askida', expired: 'Suresi Dolmus' };
    return { background: `${colors[s]}22`, color: colors[s], padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 700 };
  };

  return (
    <div>
      <h2 style={p.pageTitle}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffcd36" style={{marginRight:'8px'}}><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM12 17c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
        Lisans & Yonetici Yonetimi
      </h2>
      {msg && <div style={{color:'#4caf50',fontSize:'13px',marginBottom:'12px',padding:'10px 14px',background:'#1a3a0a',borderRadius:'6px'}}>{msg}</div>}
      {error && <div style={{color:'#ff4444',fontSize:'13px',marginBottom:'12px',padding:'10px 14px',background:'#3a1a0a',borderRadius:'6px'}}>{error}</div>}

      {/* Toggle between views */}
      <div style={{display:'flex',gap:'8px',marginBottom:'20px'}}>
        <button style={{...p.submitBtn, background: view === 'list' ? '#ffcd36' : '#333', color: view === 'list' ? '#0e1e0e' : '#aaa'}} onClick={() => setView('list')} data-testid="lic-view-list">Lisanslar ({licenses.length})</button>
        <button style={{...p.submitBtn, background: view === 'admins' ? '#ffcd36' : '#333', color: view === 'admins' ? '#0e1e0e' : '#aaa'}} onClick={() => setView('admins')} data-testid="lic-view-admins">Alt Yoneticiler ({subAdmins.length})</button>
        <button style={{...p.submitBtn, background: view === 'new-lic' ? '#ffcd36' : '#333', color: view === 'new-lic' ? '#0e1e0e' : '#aaa'}} onClick={() => setView('new-lic')} data-testid="lic-view-new">+ Yeni Lisans</button>
        <button style={{...p.submitBtn, background: view === 'new-sa' ? '#ffcd36' : '#333', color: view === 'new-sa' ? '#0e1e0e' : '#aaa'}} onClick={() => setView('new-sa')} data-testid="lic-view-new-sa">+ Yeni Yonetici</button>
      </div>

      {loading ? <p style={{color:'#888'}}>Yukleniyor...</p> :
        view === 'list' ? (
          /* LICENSES LIST */
          <div style={p.tableWrap}>
            <table style={p.table}>
              <thead><tr>
                <th style={p.th}>Lisans Adi</th><th style={p.th}>Anahtar</th><th style={p.th}>Durum</th><th style={p.th}>Site</th>
                <th style={p.th}>Sure</th><th style={p.th}>Bitis</th><th style={p.th}>Yoneticiler</th><th style={p.th}>Islem</th>
              </tr></thead>
              <tbody>
                {licenses.map(lic => (
                  <tr key={lic.id}>
                    <td style={p.td}>{lic.name}</td>
                    <td style={{...p.td,fontFamily:'monospace',fontSize:'11px',color:'#ffcd36'}}>{lic.license_key}</td>
                    <td style={p.td}><span style={statusBadge(lic.status)}>{lic.status === 'active' ? 'Aktif' : lic.status === 'suspended' ? 'Askida' : 'Dolmus'}</span></td>
                    <td style={p.td}>
                      <button onClick={() => toggleSite(lic.id, lic.site_enabled)} style={{background: lic.site_enabled ? '#1a3a0a' : '#3a1a0a', color: lic.site_enabled ? '#4caf50' : '#ff4444', border:'none', borderRadius:'4px', padding:'4px 10px', cursor:'pointer', fontSize:'11px', fontWeight:700}} data-testid={`site-toggle-${lic.id}`}>
                        {lic.site_enabled ? 'ACIK' : 'KAPALI'}
                      </button>
                    </td>
                    <td style={p.td}>{lic.duration_months} ay</td>
                    <td style={p.td}>{formatDate(lic.expires_at)}</td>
                    <td style={p.td}>{lic.sub_admin_count || 0}</td>
                    <td style={p.td}>
                      <div style={{display:'flex',gap:'4px'}}>
                        <button onClick={() => toggleLicense(lic.id, lic.status)} style={{background:'#333',color:'#ffcd36',border:'none',borderRadius:'4px',padding:'4px 8px',cursor:'pointer',fontSize:'10px'}} data-testid={`lic-toggle-${lic.id}`}>
                          {lic.status === 'active' ? 'Askiya Al' : 'Aktif Et'}
                        </button>
                        <button onClick={() => deleteLicense(lic.id)} style={{background:'#3a1a0a',color:'#ff4444',border:'none',borderRadius:'4px',padding:'4px 8px',cursor:'pointer',fontSize:'10px'}} data-testid={`lic-del-${lic.id}`}>Sil</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {licenses.length === 0 && <tr><td colSpan="8" style={{...p.td,textAlign:'center',color:'#555'}}>Henuz lisans yok</td></tr>}
              </tbody>
            </table>
          </div>
        ) : view === 'admins' ? (
          /* SUB-ADMINS LIST */
          <div style={p.tableWrap}>
            <table style={p.table}>
              <thead><tr>
                <th style={p.th}>Kullanici Adi</th><th style={p.th}>Lisans</th><th style={p.th}>Panel Yolu</th><th style={p.th}>Durum</th>
                <th style={p.th}>Izinler</th><th style={p.th}>Olusturma</th><th style={p.th}>Islem</th>
              </tr></thead>
              <tbody>
                {subAdmins.map(sa => (
                  <tr key={sa.id}>
                    <td style={{...p.td,fontWeight:700}}>{sa.username}</td>
                    <td style={p.td}>{sa.license_name}</td>
                    <td style={{...p.td,fontFamily:'monospace',fontSize:'11px',color:'#ffcd36'}}>/panel/{sa.panel_path}</td>
                    <td style={p.td}><span style={statusBadge(sa.status)}>{sa.status === 'active' ? 'Aktif' : 'Askida'}</span></td>
                    <td style={p.td}><span style={{fontSize:'10px',color:'#888'}}>{(sa.permissions || []).join(', ')}</span></td>
                    <td style={p.td}>{formatDate(sa.created_at)}</td>
                    <td style={p.td}>
                      <div style={{display:'flex',gap:'4px'}}>
                        <button onClick={() => toggleSubAdmin(sa.id, sa.status)} style={{background:'#333',color:'#ffcd36',border:'none',borderRadius:'4px',padding:'4px 8px',cursor:'pointer',fontSize:'10px'}} data-testid={`sa-toggle-${sa.id}`}>
                          {sa.status === 'active' ? 'Askiya Al' : 'Aktif Et'}
                        </button>
                        <button onClick={() => deleteSubAdmin(sa.id)} style={{background:'#3a1a0a',color:'#ff4444',border:'none',borderRadius:'4px',padding:'4px 8px',cursor:'pointer',fontSize:'10px'}} data-testid={`sa-del-${sa.id}`}>Sil</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {subAdmins.length === 0 && <tr><td colSpan="7" style={{...p.td,textAlign:'center',color:'#555'}}>Henuz alt yonetici yok</td></tr>}
              </tbody>
            </table>
          </div>
        ) : view === 'new-lic' ? (
          /* NEW LICENSE FORM */
          <div style={{background:'#0d1a06',borderRadius:'12px',padding:'28px',maxWidth:'480px',border:'1px solid rgba(255,255,255,0.06)'}}>
            <h3 style={{color:'#ffcd36',fontSize:'15px',marginBottom:'20px',fontWeight:700}}>Yeni Lisans Olustur</h3>
            <div style={{marginBottom:'14px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Lisans Adi</label>
              <input style={p.settingsInput} value={newName} onChange={e => setNewName(e.target.value)} placeholder="Site adi veya musteri adi" data-testid="lic-name" />
            </div>
            <div style={{display:'flex',gap:'12px',marginBottom:'14px'}}>
              <div style={{flex:1}}>
                <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Sure (Ay)</label>
                <select style={{...p.settingsInput,cursor:'pointer'}} value={newDuration} onChange={e => setNewDuration(Number(e.target.value))} data-testid="lic-duration">
                  <option value={1}>1 Ay</option><option value={3}>3 Ay</option><option value={6}>6 Ay</option><option value={12}>12 Ay</option>
                </select>
              </div>
              <div style={{flex:1}}>
                <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Maks. Kullanici</label>
                <input style={p.settingsInput} type="number" value={newMaxUsers} onChange={e => setNewMaxUsers(Number(e.target.value))} data-testid="lic-max-users" />
              </div>
            </div>
            <button style={p.submitBtn} onClick={createLicense} data-testid="lic-create-btn">Lisans Olustur</button>
          </div>
        ) : (
          /* NEW SUB-ADMIN FORM */
          <div style={{background:'#0d1a06',borderRadius:'12px',padding:'28px',maxWidth:'520px',border:'1px solid rgba(255,255,255,0.06)'}}>
            <h3 style={{color:'#ffcd36',fontSize:'15px',marginBottom:'20px',fontWeight:700}}>Yeni Alt Yonetici Olustur</h3>
            <div style={{marginBottom:'14px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Kullanici Adi</label>
              <input style={p.settingsInput} value={saUsername} onChange={e => setSaUsername(e.target.value)} placeholder="Alt yonetici kullanici adi" data-testid="sa-username" />
            </div>
            <div style={{marginBottom:'14px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Sifre</label>
              <input style={p.settingsInput} type="password" value={saPassword} onChange={e => setSaPassword(e.target.value)} data-testid="sa-password" />
            </div>
            <div style={{marginBottom:'14px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Lisans</label>
              <select style={{...p.settingsInput,cursor:'pointer'}} value={saLicense} onChange={e => setSaLicense(e.target.value)} data-testid="sa-license">
                <option value="">Lisans secin...</option>
                {licenses.filter(l => l.status === 'active').map(l => <option key={l.id} value={l.id}>{l.name} ({l.license_key})</option>)}
              </select>
            </div>
            <div style={{marginBottom:'14px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Panel Yolu (URL)</label>
              <div style={{display:'flex',alignItems:'center',gap:'4px'}}>
                <span style={{color:'#888',fontSize:'12px'}}>/panel/</span>
                <input style={{...p.settingsInput,flex:1}} value={saPanelPath} onChange={e => setSaPanelPath(e.target.value.replace(/[^a-zA-Z0-9-]/g, ''))} placeholder="ozel-panel" data-testid="sa-panel-path" />
              </div>
            </div>
            <div style={{marginBottom:'20px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'8px',fontWeight:600}}>Erisim Izinleri</label>
              <div style={{display:'flex',flexWrap:'wrap',gap:'8px'}}>
                {allPerms.map(perm => (
                  <label key={perm.id} style={{display:'flex',alignItems:'center',gap:'6px',cursor:'pointer',background: saPerms.includes(perm.id) ? '#1a3a0a' : '#1a1a1a', padding:'6px 12px',borderRadius:'6px',border:`1px solid ${saPerms.includes(perm.id) ? '#4caf50' : '#333'}`}}>
                    <input type="checkbox" checked={saPerms.includes(perm.id)} onChange={() => setSaPerms(prev => prev.includes(perm.id) ? prev.filter(p => p !== perm.id) : [...prev, perm.id])} style={{accentColor:'#ffcd36'}} />
                    <span style={{color:'#dad9e3',fontSize:'12px'}}>{perm.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <button style={p.submitBtn} onClick={createSubAdmin} data-testid="sa-create-btn">Alt Yonetici Olustur</button>
          </div>
        )
      }
    </div>
  );
}

// ======= SETTINGS TAB =======
function SettingsTab({ token }) {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  // Telegram
  const [tgToken, setTgToken] = useState('');
  const [tgChatId, setTgChatId] = useState('');
  const [tgEnabled, setTgEnabled] = useState(false);
  const [tgMsg, setTgMsg] = useState('');
  const [tgError, setTgError] = useState('');
  const [tgLoading, setTgLoading] = useState(true);

  useEffect(() => {
    const loadTg = async () => {
      try {
        const res = await fetch(`${API}/api/admin/settings/telegram`, { headers: { Authorization: `Bearer ${token}` } });
        if (res.ok) { const d = await res.json(); setTgToken(d.bot_token || ''); setTgChatId(d.chat_id || ''); setTgEnabled(d.enabled || false); }
      } catch {}
      setTgLoading(false);
    };
    loadTg();
  }, [token]);

  const changePw = async (e) => {
    e.preventDefault();
    setMsg(''); setError('');
    try {
      const res = await fetch(`${API}/api/admin/password`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ current_password: currentPw, new_password: newPw })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      setMsg('Sifre basariyla degistirildi!');
      setCurrentPw(''); setNewPw('');
    } catch (err) { setError(err.message); }
  };

  const saveTelegram = async () => {
    setTgMsg(''); setTgError('');
    try {
      const res = await fetch(`${API}/api/admin/settings/telegram`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ bot_token: tgToken, chat_id: tgChatId, enabled: tgEnabled })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      setTgMsg('Telegram ayarlari kaydedildi!');
    } catch (err) { setTgError(err.message); }
  };

  const testTelegram = async () => {
    setTgMsg(''); setTgError('');
    try {
      const res = await fetch(`${API}/api/admin/settings/telegram/test`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail);
      setTgMsg('Test mesaji gonderildi! Telegram\'i kontrol edin.');
    } catch (err) { setTgError(err.message); }
  };

  return (
    <div>
      <h2 style={p.pageTitle}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffcd36" style={{marginRight:'8px'}}><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58z"/></svg>
        Ayarlar
      </h2>
      {/* TELEGRAM SETTINGS */}
      <div style={{background:'#0d1a06',borderRadius:'12px',padding:'28px',maxWidth:'520px',border:'1px solid rgba(255,255,255,0.06)',marginBottom:'20px'}}>
        <h3 style={{color:'#ffcd36',fontSize:'15px',marginBottom:'4px',fontWeight:700,display:'flex',alignItems:'center',gap:'8px'}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#229ED9"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/></svg>
          Telegram Bildirim Ayarlari
        </h3>
        <p style={{color:'#888',fontSize:'12px',marginBottom:'16px'}}>Yeni yatirim talepleri ve dekontlar Telegram'a otomatik gonderilir.</p>
        {tgLoading ? <p style={{color:'#888'}}>Yukleniyor...</p> : (
          <>
            {tgMsg && <div style={{color:'#4caf50',fontSize:'13px',marginBottom:'12px',padding:'8px 12px',background:'#1a3a0a',borderRadius:'6px'}}>{tgMsg}</div>}
            {tgError && <div style={{color:'#ff4444',fontSize:'13px',marginBottom:'12px',padding:'8px 12px',background:'#3a1a0a',borderRadius:'6px'}}>{tgError}</div>}
            <div style={{marginBottom:'14px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Bot Token</label>
              <input style={p.settingsInput} type="text" value={tgToken} onChange={e => setTgToken(e.target.value)} placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11" data-testid="tg-bot-token" />
              <span style={{color:'#666',fontSize:'10px'}}>@BotFather'dan alinir</span>
            </div>
            <div style={{marginBottom:'14px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Chat ID</label>
              <input style={p.settingsInput} type="text" value={tgChatId} onChange={e => setTgChatId(e.target.value)} placeholder="-1001234567890" data-testid="tg-chat-id" />
              <span style={{color:'#666',fontSize:'10px'}}>Grup veya kanal ID'si</span>
            </div>
            <div style={{marginBottom:'20px',display:'flex',alignItems:'center',gap:'10px'}}>
              <label style={{color:'#dad9e3',fontSize:'12px',fontWeight:600,cursor:'pointer',display:'flex',alignItems:'center',gap:'8px'}}>
                <input type="checkbox" checked={tgEnabled} onChange={e => setTgEnabled(e.target.checked)} style={{width:18,height:18,accentColor:'#ffcd36'}} data-testid="tg-enabled" />
                Telegram bildirimlerini aktif et
              </label>
            </div>
            <div style={{display:'flex',gap:'10px'}}>
              <button style={{...p.submitBtn,flex:1}} onClick={saveTelegram} data-testid="tg-save-btn">Kaydet</button>
              <button style={{...p.submitBtn,flex:1,background:'#229ED9'}} onClick={testTelegram} data-testid="tg-test-btn">Test Gonder</button>
            </div>
          </>
        )}
      </div>
      {/* PASSWORD CHANGE */}
      <div style={{background:'#0d1a06',borderRadius:'12px',padding:'28px',maxWidth:'420px',border:'1px solid rgba(255,255,255,0.06)'}}>
        <h3 style={{color:'#ffcd36',fontSize:'15px',marginBottom:'20px',fontWeight:700}}>Admin Sifresini Degistir</h3>
        {msg && <div style={{color:'#4caf50',fontSize:'13px',marginBottom:'12px',padding:'8px 12px',background:'#1a3a0a',borderRadius:'6px'}}>{msg}</div>}
        {error && <div style={{color:'#ff4444',fontSize:'13px',marginBottom:'12px',padding:'8px 12px',background:'#3a1a0a',borderRadius:'6px'}}>{error}</div>}
        <form onSubmit={changePw}>
          <div style={{marginBottom:'14px'}}>
            <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Mevcut Sifre</label>
            <input style={p.settingsInput} type="password" value={currentPw} onChange={e => setCurrentPw(e.target.value)} data-testid="current-password" />
          </div>
          <div style={{marginBottom:'20px'}}>
            <label style={{color:'#dad9e3',fontSize:'12px',display:'block',marginBottom:'6px',fontWeight:600}}>Yeni Sifre</label>
            <input style={p.settingsInput} type="password" value={newPw} onChange={e => setNewPw(e.target.value)} data-testid="new-password" />
          </div>
          <button style={p.submitBtn} type="submit" data-testid="change-password-btn">Sifreyi Degistir</button>
        </form>
      </div>
    </div>
  );
}

// ======= STYLES =======
const p = {
  loginWrap: { minHeight:'100vh', background:'#0a0f04', backgroundImage:'radial-gradient(ellipse at 30% 20%, rgba(61,107,26,0.3), transparent 60%), radial-gradient(ellipse at 70% 80%, rgba(212,160,23,0.15), transparent 50%)' },
  loginOverlay: { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:'20px' },
  loginCard: { background:'rgba(13,26,6,0.95)', padding:'48px', borderRadius:'16px', width:'380px', maxWidth:'90vw', border:'1px solid rgba(255,205,54,0.15)', backdropFilter:'blur(10px)' },
  loginLogoArea: { textAlign:'center', marginBottom:'32px' },
  loginInput: { width:'100%', padding:'14px 14px 14px 44px', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'10px', color:'#fff', fontSize:'14px', outline:'none', boxSizing:'border-box' },
  loginBtn: { width:'100%', padding:'14px', background:'linear-gradient(135deg, #d4a017, #ffcd36)', color:'#0e1f04', border:'none', borderRadius:'10px', fontSize:'15px', fontWeight:800, cursor:'pointer', fontFamily:"'Fira Sans', sans-serif", letterSpacing:'1px' },
  wrap: { display:'flex', minHeight:'100vh', background:'#0a0f04', fontFamily:"'Fira Sans', sans-serif" },
  sidebar: { width:'230px', background:'#0d1a06', borderRight:'1px solid rgba(255,255,255,0.06)', display:'flex', flexDirection:'column', flexShrink:0 },
  logoArea: { padding:'20px', borderBottom:'1px solid rgba(255,255,255,0.06)', textAlign:'center' },
  navItem: { display:'flex', alignItems:'center', gap:'10px', width:'100%', textAlign:'left', padding:'14px 20px', color:'#999', fontSize:'13px', fontWeight:600, background:'none', border:'none', cursor:'pointer', fontFamily:"'Fira Sans', sans-serif", transition:'all 0.2s', position:'relative' },
  navActive: { background:'rgba(255,205,54,0.08)', color:'#ffcd36', borderLeft:'3px solid #ffcd36' },
  badge: { background:'#ff4444', color:'#fff', fontSize:'10px', fontWeight:700, borderRadius:'10px', padding:'2px 7px', minWidth:'18px', textAlign:'center', position:'absolute', right:'16px' },
  main: { flex:1, padding:'28px', overflow:'auto' },
  pageTitle: { color:'#fff', fontSize:'18px', fontWeight:700, marginBottom:'20px', display:'flex', alignItems:'center' },
  topBar: { display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'20px' },
  tableWrap: { overflow:'auto', borderRadius:'12px', border:'1px solid rgba(255,255,255,0.06)' },
  table: { width:'100%', borderCollapse:'collapse', fontSize:'13px' },
  th: { textAlign:'left', padding:'12px 14px', background:'#0d1a06', color:'#ffcd36', fontWeight:600, borderBottom:'1px solid rgba(255,255,255,0.06)', whiteSpace:'nowrap' },
  tr: { borderBottom:'1px solid rgba(255,255,255,0.04)' },
  td: { padding:'12px 14px', color:'#dad9e3', whiteSpace:'nowrap' },
  delBtn: { background:'rgba(255,68,68,0.15)', color:'#ff4444', border:'1px solid rgba(255,68,68,0.3)', borderRadius:'6px', padding:'5px 14px', fontSize:'11px', cursor:'pointer', fontWeight:600 },
  error: { color:'#ff4444', fontSize:'13px', textAlign:'center', marginBottom:'14px', padding:'8px', background:'rgba(255,68,68,0.1)', borderRadius:'8px' },
  settingsInput: { width:'100%', padding:'12px 14px', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'8px', color:'#fff', fontSize:'14px', outline:'none', boxSizing:'border-box' },
  submitBtn: { width:'100%', padding:'14px', background:'linear-gradient(135deg, #d4a017, #ffcd36)', color:'#0e1f04', border:'none', borderRadius:'10px', fontSize:'15px', fontWeight:800, cursor:'pointer', fontFamily:"'Fira Sans', sans-serif" },
};
