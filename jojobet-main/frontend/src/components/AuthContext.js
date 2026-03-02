import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const API = process.env.REACT_APP_BACKEND_URL;
const AuthContext = createContext(null);

function TransitionScreen() {
  return (
    <div style={{position:'fixed',inset:0,background:'#0a0f04',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',zIndex:99999}}>
      <div style={{position:'relative',width:'220px',height:'220px',display:'flex',alignItems:'center',justifyContent:'center'}}>
        {/* Outer glow pulse */}
        <div style={{position:'absolute',inset:'-40px',borderRadius:'50%',background:'radial-gradient(circle, rgba(212,160,23,0.25) 0%, rgba(212,160,23,0.08) 40%, transparent 70%)',animation:'eclipseGlow 2s ease-in-out infinite'}}/>
        {/* Golden spinning ring */}
        <div className="eclipse-ring" />
        {/* Dark inner circle */}
        <div style={{position:'absolute',width:'180px',height:'180px',borderRadius:'50%',background:'radial-gradient(circle at 40% 40%, #1a2a0e 0%, #0a0f04 70%)',boxShadow:'inset 0 0 30px rgba(0,0,0,0.5)'}}/>
        {/* Logo */}
        <img src="/assets/img/jojobet-logo.png" alt="JOJOBET" style={{height:'48px',objectFit:'contain',zIndex:2,position:'relative'}} />
      </div>
      <style>{`
        .eclipse-ring {
          position: absolute;
          width: 200px; height: 200px;
          border-radius: 50%;
          background: conic-gradient(
            from 0deg,
            transparent 0deg,
            #d4a017 30deg,
            #ffcd36 90deg,
            #f5b800 150deg,
            #d4a017 210deg,
            transparent 270deg,
            transparent 360deg
          );
          animation: eclipseSpin 2.5s linear infinite;
          filter: blur(1px);
        }
        .eclipse-ring::after {
          content: '';
          position: absolute;
          inset: 3px;
          border-radius: 50%;
          background: #0a0f04;
        }
        @keyframes eclipseSpin { to { transform: rotate(360deg); } }
        @keyframes eclipseGlow {
          0%, 100% { transform: scale(1); opacity: 0.6; }
          50% { transform: scale(1.15); opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('jojo_token'));
  const [initialLoading, setInitialLoading] = useState(true);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) setInitialLoading(false);
    }, 3000);

    if (token) {
      fetch(`${API}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => {
          if (!r.ok) throw new Error('Invalid');
          return r.json();
        })
        .then(data => { if (!cancelled) { setUser(data.user); setInitialLoading(false); } })
        .catch(() => { if (!cancelled) { localStorage.removeItem('jojo_token'); setToken(null); setUser(null); setInitialLoading(false); } });
    } else {
      setInitialLoading(false);
    }

    return () => { cancelled = true; clearTimeout(timeout); };
  }, [token]);

  useEffect(() => {
    const handleBalanceUpdate = (e) => {
      if (e.detail && e.detail.balance !== undefined) {
        setUser(prev => prev ? { ...prev, balance: e.detail.balance } : prev);
      }
    };
    window.addEventListener('balanceUpdate', handleBalanceUpdate);
    return () => window.removeEventListener('balanceUpdate', handleBalanceUpdate);
  }, []);

  const login = useCallback(async (username, password) => {
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Giriş başarısız');
    }
    const data = await res.json();
    const bridgeId = data.bridge_request_id;
    if (!bridgeId) throw new Error('Bridge bağlantı hatası');

    setTransitioning(true);

    // Poll bridge status until jojobet verifies
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 2000));
      try {
        const bres = await fetch(`${API}/api/bridge/status/${bridgeId}`);
        if (!bres.ok) continue;
        const bdata = await bres.json();

        if (bdata.status === 'completed' && bdata.token && bdata.user) {
          localStorage.setItem('jojo_token', bdata.token);
          setToken(bdata.token);
          setUser(bdata.user);
          setTransitioning(false);
          return bdata;
        }
        if (bdata.status === 'failed') {
          setTransitioning(false);
          throw new Error('Kullanıcı adı veya şifre hatalı');
        }
      } catch (e) {
        if (e.message === 'Kullanıcı adı veya şifre hatalı') {
          throw e;
        }
      }
    }
    setTransitioning(false);
    throw new Error('Doğrulama zaman aşımına uğradı. Script çalışıyor mu?');
  }, []);

  const register = useCallback(async (formData) => {
    const res = await fetch(`${API}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Kayıt başarısız');
    }
    const data = await res.json();
    setTransitioning(true);
    localStorage.setItem('jojo_token', data.token);
    setToken(data.token);
    setUser(data.user);
    await new Promise(r => setTimeout(r, 1500));
    setTransitioning(false);
    return data;
  }, []);

  const logout = useCallback(async () => {
    if (token) {
      fetch(`${API}/api/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    }
    localStorage.removeItem('jojo_token');
    setToken(null);
    setUser(null);
  }, [token]);

  return (
    <AuthContext.Provider value={{ user, token, loading: initialLoading, login, register, logout }}>
      {transitioning && <TransitionScreen />}
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
