import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import AuthModal from './AuthModal';

const navItems = [
  { name: 'Özel Oranlar', href: '#' },
  { name: 'Jojo Flyer', href: '#' },
  { name: 'Bahis', href: '#', active: true },
  { name: 'Canlı Oyunlar', href: '#', underline: true },
  { name: 'Canlı Casino', href: '#', underline: true },
  { name: 'Casino', href: '#', underline: true },
  { name: 'Canlı Loto', href: '#', underline: true },
  { name: 'Promosyonlar', href: '#', underline: true },
  { name: 'Discount Talep Et', href: '#', underline: true },
  { name: 'Turnuvalar', href: '#', underline: true },
];

const mobileSecondNav = [
  { name: 'Canlı', icon: 'play' },
  { name: 'Sporlar', icon: 'list' },
  { name: 'Ligler', icon: 'link' },
];

const HamburgerIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff">
    <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
  </svg>
);
const SearchIconMobile = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="#dad9e3">
    <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
  </svg>
);
const PlayIconMobile = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="#dad9e3">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>
  </svg>
);
const ListIconMobile = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="#dad9e3">
    <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/>
  </svg>
);
const LinkIconMobile = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="#dad9e3">
    <path d="M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z"/>
  </svg>
);
const BetIconMobile = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="#dad9e3">
    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14H5v-2h7v2zm7-4H5v-2h14v2zm0-4H5V7h14v2z"/>
  </svg>
);

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="#fff">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);
const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="#fff">
    <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/>
  </svg>
);
const AndroidIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff">
    <path d="M6 18c0 .55.45 1 1 1h1v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h2v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h1c.55 0 1-.45 1-1V8H6v10zM3.5 8C2.67 8 2 8.67 2 9.5v7c0 .83.67 1.5 1.5 1.5S5 17.33 5 16.5v-7C5 8.67 4.33 8 3.5 8zm17 0c-.83 0-1.5.67-1.5 1.5v7c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5v-7c0-.83-.67-1.5-1.5-1.5zm-4.97-5.84l1.3-1.3c.2-.2.2-.51 0-.71-.2-.2-.51-.2-.71 0l-1.48 1.48C13.85 1.23 12.95 1 12 1c-.96 0-1.86.23-2.66.63L7.85.15c-.2-.2-.51-.2-.71 0-.2.2-.2.51 0 .71l1.31 1.31C6.97 3.26 6 5.01 6 7h12c0-1.99-.97-3.75-2.47-4.84zM10 5H9V4h1v1zm5 0h-1V4h1v1z"/>
  </svg>
);
const AppleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
  </svg>
);

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAuth, setShowAuth] = useState(null);
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header style={{background:'#0e1f04',position:'sticky',top:0,zIndex:100}} data-testid="header">
      {/* Desktop Top row */}
      <div className="header-desktop-top" style={{display:'flex',alignItems:'center',padding:'8px 16px',minHeight:'48px'}}>
        <a href="/" style={{display:'flex',alignItems:'center',flexShrink:0,cursor:'pointer'}}>
          <img src="/assets/img/jojobet-logo.png" alt="JOJOBET" style={{height:'36px',maxWidth:'140px',objectFit:'contain'}} />
        </a>
        <div style={{display:'flex',alignItems:'center',gap:'8px',marginLeft:'auto',flexShrink:0}}>
          <a href="#" style={{display:'flex',alignItems:'center',justifyContent:'center',width:'36px',height:'36px',background:'#ffcd36',borderRadius:'4px'}} data-testid="whatsapp-btn"><WhatsAppIcon /></a>
          <a href="#" style={{display:'flex',alignItems:'center',justifyContent:'center',width:'36px',height:'36px',background:'#ffcd36',borderRadius:'4px'}} data-testid="phone-btn"><PhoneIcon /></a>
          {loading ? null : user ? (
            <>
              <a href="/cuzdan" style={{display:'inline-flex',alignItems:'center',justifyContent:'center',padding:'6px 14px',background:'#ffcd36',borderRadius:'6px',textDecoration:'none',gap:'6px',height:'36px',boxSizing:'border-box'}} data-testid="wallet-btn">
                <span style={{color:'#0e1f04',fontSize:'14px',fontWeight:600,fontFamily:"'Fira Sans', sans-serif",whiteSpace:'nowrap'}}>{Math.floor(user.balance||0)} &#8378;</span>
                <span style={{color:'#0e1f04',fontSize:'18px',fontWeight:600,lineHeight:1}}>+</span>
              </a>
              <a href="/profil" style={{display:'flex',alignItems:'center',justifyContent:'center',width:'36px',height:'36px',border:'1px solid #ffcd36',borderRadius:'6px',textDecoration:'none',flexShrink:0}} data-testid="profile-btn">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="#ffcd36"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
              </a>
            </>
          ) : (
            <>
              <a href="#" onClick={(e) => {e.preventDefault(); navigate('/kayit-ol');}} style={{background:'#ffcd36',color:'#0e1f04',borderRadius:'4px',padding:'8px 18px',fontSize:'13px',fontWeight:700,cursor:'pointer',textDecoration:'none',whiteSpace:'nowrap',fontFamily:"'Fira Sans', sans-serif"}} data-testid="register-btn">Kayıt Ol</a>
              <button onClick={() => setShowAuth('login')} style={{background:'transparent',color:'#ffcd36',border:'1px solid #ffcd36',borderRadius:'4px',padding:'7px 18px',fontSize:'13px',fontWeight:700,cursor:'pointer',whiteSpace:'nowrap',fontFamily:"'Fira Sans', sans-serif"}} type="button" data-testid="login-btn">Giriş</button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Top row */}
      <div className="header-mobile-top" style={{display:'none',alignItems:'center',padding:'6px 10px',minHeight:'44px'}}>
        <button onClick={() => setMenuOpen(!menuOpen)} style={{background:'none',border:'none',cursor:'pointer',padding:'4px',marginRight:'4px'}} data-testid="hamburger-btn">
          <HamburgerIcon />
        </button>
        <a href="/" style={{display:'flex',alignItems:'center',marginRight:'auto',cursor:'pointer'}}>
          <img src="/assets/img/jojobet-logo.png" alt="JOJOBET" style={{height:'28px',objectFit:'contain'}} />
        </a>
        <div style={{display:'flex',alignItems:'center',gap:'6px'}}>
          <a href="#" style={{display:'flex',alignItems:'center',justifyContent:'center',width:'32px',height:'32px',background:'#ffcd36',borderRadius:'6px'}}><AndroidIcon /></a>
          <a href="#" style={{display:'flex',alignItems:'center',justifyContent:'center',width:'32px',height:'32px',background:'#ffcd36',borderRadius:'6px'}}><AppleIcon /></a>
          {loading ? null : user ? (
            <>
              <a href="/cuzdan" style={{display:'inline-flex',alignItems:'center',justifyContent:'center',padding:'4px 10px',background:'#ffcd36',borderRadius:'6px',textDecoration:'none',gap:'4px',height:'32px',boxSizing:'border-box'}} data-testid="mobile-wallet-btn">
                <span style={{color:'#0e1f04',fontSize:'12px',fontWeight:600,fontFamily:"'Fira Sans', sans-serif",whiteSpace:'nowrap'}}>{Math.floor(user.balance||0)} &#8378;</span>
                <span style={{color:'#0e1f04',fontSize:'15px',fontWeight:600,lineHeight:1}}>+</span>
              </a>
              <a href="/profil" style={{display:'flex',alignItems:'center',justifyContent:'center',width:'32px',height:'32px',border:'1px solid #ffcd36',borderRadius:'6px',textDecoration:'none',flexShrink:0}} data-testid="mobile-profile-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffcd36"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
              </a>
            </>
          ) : (
            <>
              <button onClick={() => setShowAuth('login')} style={{background:'none',border:'none',color:'#fff',fontSize:'13px',fontWeight:700,fontFamily:"'Fira Sans', sans-serif",marginLeft:'4px',cursor:'pointer'}} data-testid="mobile-login-btn">GİRİŞ</button>
              <button onClick={() => navigate('/kayit-ol')} style={{background:'#ffcd36',color:'#0e1f04',borderRadius:'4px',padding:'6px 12px',fontSize:'12px',fontWeight:700,border:'none',cursor:'pointer',fontFamily:"'Fira Sans', sans-serif"}} data-testid="mobile-register-btn">KAYIT OL</button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Second Nav */}
      <div className="header-mobile-secondnav" style={{display:'none',alignItems:'center',padding:'6px 10px',background:'#1a1a1a',gap:'0',borderTop:'1px solid rgba(255,255,255,0.08)'}}>
        <a href="#" style={{display:'flex',alignItems:'center',gap:'4px',padding:'6px 12px',color:'#dad9e3',fontSize:'12px',textDecoration:'none',fontFamily:"'Fira Sans', sans-serif"}}>
          <SearchIconMobile /> <span>Arama</span>
        </a>
        <a href="#" style={{display:'flex',alignItems:'center',gap:'4px',padding:'6px 12px',color:'#dad9e3',fontSize:'12px',textDecoration:'none',fontFamily:"'Fira Sans', sans-serif"}}>
          <PlayIconMobile /> <span>Canlı</span>
        </a>
        <a href="#" style={{display:'flex',alignItems:'center',gap:'4px',padding:'6px 12px',color:'#dad9e3',fontSize:'12px',textDecoration:'none',fontFamily:"'Fira Sans', sans-serif"}}>
          <ListIconMobile /> <span>Sporlar</span>
        </a>
        <a href="#" style={{display:'flex',alignItems:'center',gap:'4px',padding:'6px 12px',color:'#dad9e3',fontSize:'12px',textDecoration:'none',fontFamily:"'Fira Sans', sans-serif"}}>
          <LinkIconMobile /> <span>Ligler</span>
        </a>
        <a href="#" style={{display:'flex',alignItems:'center',gap:'4px',padding:'6px 12px',color:'#dad9e3',fontSize:'12px',textDecoration:'none',marginLeft:'auto',fontFamily:"'Fira Sans', sans-serif"}}>
          <BetIconMobile /> <sup style={{color:'#ffcd36',fontSize:'9px',position:'relative',top:'-6px'}}>0</sup>
        </a>
      </div>

      {/* Desktop Bottom Nav */}
      <div className="header-desktop-nav" style={{display:'flex',alignItems:'center',padding:'0 16px',minHeight:'36px',borderTop:'1px solid rgba(255,255,255,0.08)'}}>
        <nav style={{display:'flex',alignItems:'center',gap:'0',flexWrap:'nowrap',overflow:'hidden'}} data-testid="header-nav">
          {navItems.map((item, i) => (
            <a key={i} href={item.href}
              style={{padding:'8px 12px',color: item.active ? '#ffcd36' : '#dad9e3',fontSize:'12px',fontFamily:"'Fira Sans', sans-serif",fontWeight: item.active ? 700 : 500,textDecoration:'none',whiteSpace:'nowrap',borderBottom: item.active || item.underline ? '2px solid #ffcd36' : '2px solid transparent',transition:'color 0.2s'}}
              data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
            >{item.name}</a>
          ))}
        </nav>
      </div>

      {/* Yellow separator line */}
      <div style={{height:'2px',background:'#ffcd36',width:'100%'}}></div>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div style={{position:'absolute',top:'100%',left:0,right:0,background:'#111',zIndex:200,borderTop:'1px solid rgba(255,255,255,0.1)',maxHeight:'60vh',overflow:'auto'}}>
          {navItems.map((item, i) => (
            <a key={i} href={item.href} style={{display:'block',padding:'12px 16px',color:'#dad9e3',fontSize:'14px',fontFamily:"'Fira Sans', sans-serif",textDecoration:'none',borderBottom:'1px solid rgba(255,255,255,0.06)'}} onClick={() => setMenuOpen(false)}>
              {item.name}
            </a>
          ))}
        </div>
      )}

      {/* Auth Modal */}
      {showAuth && <AuthModal onClose={() => setShowAuth(null)} initialTab={showAuth} />}
    </header>
  );
}
