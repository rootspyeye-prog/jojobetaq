import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Footer from './Footer';

const menuItems = [
  { icon: 'M12 2C6.48 2 2 6.48 2 12v8h4v-2c0-1.1.9-2 2-2h8c1.1 0 2 .9 2 2v2h4v-8c0-5.52-4.48-10-10-10z', label: 'PARA YATIR', link: '/cuzdan' },
  { icon: 'M19 14V6c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zm-9-1c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm13-6v11c0 1.1-.9 2-2 2H4v-2h17V7h2z', label: 'PARA CEK', link: '/cuzdan?tab=withdraw' },
  { icon: 'M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2z', label: 'AKTIF BONUSLAR' },
  { icon: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 10h2v7H7zm4-3h2v10h-2zm4 6h2v4h-2z', label: 'GECMIS BONUSLARIM' },
  { icon: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z', label: 'SPOR GECMISIM', link: '/spor-gecmisi' },
  { icon: 'M21 3H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H3V5h18v14zM5 15h14v3H5z', label: 'OYUN GECMISIM', link: '/oyun-gecmisi' },
  { icon: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z', label: 'HESAP OZETIM', link: '/hesap-ozeti' },
  { icon: 'M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z', label: 'BAHIS KURALLARI' },
];

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    navigate('/');
    return null;
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', background:'#f5f5f5' }}>
      {/* Header */}
      <header style={{ background:'#0e1f04' }}>
        <div style={{ display:'flex', alignItems:'center', padding:'10px 24px', minHeight:'48px' }}>
          <a href="/" style={{ display:'flex', alignItems:'center' }}>
            <img src="/assets/img/jojobet-logo.png" alt="JOJOBET" style={{ height:'36px', objectFit:'contain' }} />
          </a>
          <div style={{ display:'flex', alignItems:'center', gap:'12px', marginLeft:'auto' }}>
            <a href="/" style={{ color:'#ffcd36', fontSize:'13px', fontWeight:600, textDecoration:'none', fontFamily:"'Fira Sans', sans-serif" }}>Ana Sayfa</a>
          </div>
        </div>
      </header>

      <div style={{ flex:1, maxWidth:'600px', width:'100%', margin:'0 auto', padding:'0' }}>
        {/* User info */}
        <div style={{ background:'#0e1f04', padding:'20px 24px', display:'flex', alignItems:'center', gap:'16px' }}>
          <div style={{ width:'48px', height:'48px', borderRadius:'8px', background:'#ffcd36', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#0e1f04"><path d="M18 8A6 6 0 106 8a6 6 0 0012 0zM2 20c0-3.31 4.03-6 10-6s10 2.69 10 6v1H2v-1z"/></svg>
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:'20px', fontWeight:700, color:'#fff', fontFamily:"'Fira Sans', sans-serif" }}>{user.username}</div>
            <div style={{ fontSize:'12px', color:'#aaa', fontFamily:"'Fira Sans', sans-serif" }}>Hesap Güvenliği</div>
          </div>
          <div style={{ background:'#444', borderRadius:'20px', padding:'6px 14px', display:'flex', alignItems:'center', gap:'6px' }}>
            <span style={{ fontSize:'12px', color:'#fff', fontWeight:600 }}>KAPALI</span>
          </div>
        </div>

        {/* Balance */}
        <div style={{ background:'#1a3a0a', display:'flex', padding:'16px 0' }}>
          {[['Bakiyeniz', (user.balance||0).toFixed(2).replace('.',',')],['Bonus Bakiyeniz',(user.bonus_balance||0).toFixed(2).replace('.',',')],['Toplam Bakiyeniz',((user.balance||0)+(user.bonus_balance||0)).toFixed(2).replace('.',',')]].map(([label, val], i) => (
            <div key={i} style={{ flex:1, textAlign:'center', borderRight: i < 2 ? '1px solid rgba(255,255,255,0.1)' : 'none' }}>
              <div style={{ fontSize:'11px', color:'#ffcd36', fontWeight:600, fontFamily:"'Fira Sans', sans-serif" }}>{label}</div>
              <div style={{ fontSize:'18px', color:'#ffcd36', fontWeight:700, fontFamily:"'Fira Sans', sans-serif" }}>{val} &#8378;</div>
            </div>
          ))}
        </div>

        {/* Menu grid */}
        <div style={{ background:'#fff', padding:'24px 16px' }}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'16px' }}>
            {menuItems.map((item, i) => (
              <button key={i} onClick={() => item.link && navigate(item.link)} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'8px', background:'none', border:'none', cursor: item.link ? 'pointer' : 'default', padding:'8px' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="1.5"><path d={item.icon}/></svg>
                <span style={{ fontSize:'9px', color:'#333', fontWeight:700, fontFamily:"'Fira Sans', sans-serif", textAlign:'center', lineHeight:1.2 }}>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Promo banner */}
        <div style={{ background:'#fff', margin:'8px 0', padding:'12px 16px', display:'flex', alignItems:'center', gap:'12px' }}>
          <img src="/assets/img/turnuva-promo.png" alt="" style={{ width:'60px', height:'48px', borderRadius:'6px', objectFit:'cover' }} />
          <div style={{ flex:1 }}>
            <div style={{ fontSize:'12px', color:'#d4a017', fontWeight:700, fontFamily:"'Fira Sans', sans-serif" }}>Jojobet 25.000.000₺ Ödüllü</div>
            <div style={{ fontSize:'11px', color:'#666', fontFamily:"'Fira Sans', sans-serif" }}>Haftalık Slot Turnuvası</div>
          </div>
        </div>

        {/* Logout */}
        <div style={{ padding:'20px 16px', textAlign:'center' }}>
          <button onClick={() => { logout(); navigate('/'); }} style={{ padding:'12px 48px', background:'transparent', color:'#0e1f04', border:'2px solid #0e1f04', borderRadius:'4px', fontSize:'14px', fontWeight:700, cursor:'pointer', fontFamily:"'Fira Sans', sans-serif" }} data-testid="profile-logout">ÇIKIŞ YAP</button>
        </div>
      </div>

      <Footer />
    </div>
  );
}
