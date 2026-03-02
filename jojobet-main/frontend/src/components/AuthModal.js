import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function AuthModal({ onClose }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!username) { setError('Bu alanı doldurmak zorunludur.'); return; }
    if (!password) { setError('Bu alanı doldurmak zorunludur.'); return; }
    setLoading(true);
    try {
      await login(username, password);
      onClose();
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <div style={s.overlay} onClick={(e) => e.target === e.currentTarget && onClose()} data-testid="auth-modal">
      <div style={s.modal}>
        {/* Header */}
        <div style={s.header}>
          <div style={{ textAlign:'center', flex:1 }}>
            <div style={s.title}>Hoş Geldiniz</div>
            <div style={s.subtitle}>
              Henüz hesabınız yok mu?{' '}
              <a href="/kayit-ol" onClick={(e) => { e.preventDefault(); onClose(); navigate('/kayit-ol'); }} style={s.registerLink}>Şimdi Kayıt Olun</a>
            </div>
          </div>
          <button style={s.closeBtn} onClick={onClose} data-testid="auth-close">&times;</button>
        </div>

        {/* Body */}
        <div style={s.body}>
          <form onSubmit={handleLogin}>
            <div style={s.fieldGroup}>
              <label style={s.label}>*Kullanıcı adınız veya Email Adresiniz</label>
              <input style={s.input} value={username} onChange={e => setUsername(e.target.value)}
                placeholder="Lütfen Kullanıcı Adınızı veya Email Adresinizi girin" data-testid="login-username" />
              {error && !username && <span style={s.fieldError}>Bu alanı doldurmak zorunludur.</span>}
            </div>

            <div style={s.fieldGroup}>
              <label style={s.label}>*Şifre</label>
              <div style={{ position:'relative' }}>
                <input style={s.input} type={showPw ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} placeholder="Lütfen şifrenizi girin." data-testid="login-password" />
                <button type="button" onClick={() => setShowPw(!showPw)} style={s.eyeBtn}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2">
                    {showPw ? (<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>) : (<><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>)}
                  </svg>
                </button>
              </div>
              {error && !password && <span style={s.fieldError}>Bu alanı doldurmak zorunludur.</span>}
            </div>

            {error && username && password && <div style={s.errorMsg} data-testid="auth-error">{error}</div>}

            {/* Info text */}
            <div style={s.infoBlock}>
              <p style={s.infoText}>
                Güncel adresimiz <strong>www.jojobet1142.com</strong>'dur. Bir sonraki güncellemede adresimiz <strong>www.jojobet1143.com</strong> olacaktır.
                Her zaman güncel adres için: <a href="#" style={s.infoLink}>https://dub.run/jojoguncel</a> yazıp giriş yapabilirsiniz!
              </p>
              <div style={{ display:'flex', gap:'8px', marginTop:'8px' }}>
                <a href="#" style={s.socialIcon}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </a>
                <a href="#" style={{...s.socialIcon, background:'#0088cc'}}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/></svg>
                </a>
              </div>
            </div>

            <a href="#" style={s.forgotLink}>Şifremi Unuttum</a>

            <button style={s.loginBtn} type="submit" disabled={loading} data-testid="login-submit">
              {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const s = {
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:9999 },
  modal: { background:'#fff', borderRadius:'12px', width:'460px', maxWidth:'92vw', maxHeight:'90vh', overflow:'auto' },
  header: { background:'#0e1f04', padding:'20px 24px', borderRadius:'12px 12px 0 0', display:'flex', alignItems:'flex-start' },
  title: { color:'#fff', fontSize:'22px', fontWeight:800, fontFamily:"'Fira Sans', sans-serif" },
  subtitle: { color:'#dad9e3', fontSize:'13px', marginTop:'4px', fontFamily:"'Fira Sans', sans-serif" },
  registerLink: { color:'#ffcd36', fontWeight:700, textDecoration:'underline', cursor:'pointer' },
  closeBtn: { background:'rgba(255,255,255,0.1)', border:'none', color:'#fff', fontSize:'24px', cursor:'pointer', width:'36px', height:'36px', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  body: { padding:'24px' },
  fieldGroup: { marginBottom:'20px' },
  label: { display:'block', fontSize:'14px', color:'#333', marginBottom:'8px', fontFamily:"'Fira Sans', sans-serif", fontWeight:600 },
  input: { width:'100%', padding:'14px 16px', border:'2px solid #ddd', borderRadius:'6px', fontSize:'14px', fontFamily:"'Fira Sans', sans-serif", outline:'none', boxSizing:'border-box', background:'#fff', color:'#333' },
  eyeBtn: { position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', padding:'4px' },
  fieldError: { color:'#d32f2f', fontSize:'12px', marginTop:'4px', display:'block', fontFamily:"'Fira Sans', sans-serif" },
  errorMsg: { color:'#d32f2f', fontSize:'13px', marginBottom:'12px', padding:'10px', background:'#ffeaea', borderRadius:'6px', textAlign:'center' },
  infoBlock: { marginBottom:'16px', padding:'16px', background:'#f9f9f9', borderRadius:'8px' },
  infoText: { fontSize:'13px', color:'#333', lineHeight:1.6, margin:0, fontFamily:"'Fira Sans', sans-serif" },
  infoLink: { color:'#0066cc', textDecoration:'underline' },
  socialIcon: { width:'36px', height:'36px', borderRadius:'50%', background:'#000', display:'flex', alignItems:'center', justifyContent:'center' },
  forgotLink: { display:'block', color:'#d32f2f', fontSize:'14px', fontWeight:700, textAlign:'center', marginBottom:'16px', textDecoration:'none', fontFamily:"'Fira Sans', sans-serif" },
  loginBtn: { width:'100%', padding:'16px', background:'#ffcd36', color:'#0e1f04', border:'none', borderRadius:'6px', fontSize:'18px', fontWeight:800, cursor:'pointer', fontFamily:"'Fira Sans', sans-serif" },
};
