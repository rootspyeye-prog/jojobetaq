import React from 'react';

const s = {
  footer: { background: '#0a0a0a', color: '#dad9e3', fontFamily: "'Fira Sans', sans-serif", fontSize: '13px', lineHeight: 1.6, padding: '0 0 20px' },
  topBar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', background: '#111', borderBottom: '1px solid rgba(255,255,255,0.08)' },
  topBarLeft: { display: 'flex', alignItems: 'center', gap: '16px' },
  topBarLink: { color: '#ffcd36', fontSize: '12px', fontWeight: 600, textDecoration: 'none', textTransform: 'uppercase' },
  logo: { height: '28px' },
  socialIcons: { display: 'flex', gap: '8px' },
  socialBtn: { width: '32px', height: '32px', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' },
  partnerRow: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '20px', padding: '16px', borderBottom: '1px solid rgba(255,255,255,0.06)' },
  partnerLabel: { color: '#888', fontSize: '11px', textTransform: 'uppercase' },
  partnerLogo: { color: '#fff', fontSize: '16px', fontWeight: 700 },
  emails: { display: 'flex', flexWrap: 'wrap', gap: '12px', marginLeft: 'auto', fontSize: '12px', color: '#888' },
  emailItem: { display: 'flex', gap: '4px' },
  emailLabel: { color: '#888' },
  emailAddr: { color: '#ffcd36', textDecoration: 'none' },
  textSection: { padding: '20px 16px', color: '#666', fontSize: '12px', lineHeight: 1.8, borderBottom: '1px solid rgba(255,255,255,0.06)' },
  copyright: { textAlign: 'center', padding: '12px 16px', color: '#666', fontSize: '11px' },
  badges: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '24px', padding: '16px', flexWrap: 'wrap' },
  badge: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '80px', height: '60px', background: '#1a1a1a', borderRadius: '6px', textAlign: 'center', fontSize: '10px', color: '#888', padding: '4px' },
  badge18: { width: '44px', height: '44px', borderRadius: '50%', background: '#ffcd36', color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '18px' },
  scrollTop: { width: '36px', height: '36px', borderRadius: '50%', background: '#333', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', marginLeft: 'auto' },
};

export default function Footer() {
  return (
    <footer style={s.footer} data-testid="footer">
      {/* Top bar */}
      <div style={s.topBar}>
        <div style={s.topBarLeft}>
          <a href="#" style={s.topBarLink}>Genel Kurallar ve Şartlar</a>
          <img src="/assets/img/jojobet-logo.png" alt="JOJOBET" style={s.logo} />
        </div>
        <div style={s.socialIcons}>
          <a href="#" style={{...s.socialBtn, background: '#0088cc'}} data-testid="footer-telegram">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.479.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
          </a>
          <a href="#" style={{...s.socialBtn, background: '#333'}} data-testid="footer-x">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          </a>
        </div>
      </div>

      {/* Partner row */}
      <div style={s.partnerRow}>
        <div>
          <div style={s.partnerLabel}>İş Ortağımız</div>
          <div style={s.partnerLogo}>
            <span style={{color:'#4caf50'}}>Ultima</span>{' '}
            <span style={{color:'#fff'}}>jojobet</span>{' '}
            <span style={{color:'#ffcd36',fontSize:'11px',textTransform:'uppercase'}}>Partners</span>
          </div>
        </div>
        <div style={s.emails}>
          <span style={s.emailItem}><span style={s.emailLabel}>Destek</span> <a href="mailto:support@jojobet.com" style={s.emailAddr}>support@jojobet.com</a></span>
          <span>|</span>
          <span style={s.emailItem}><span style={s.emailLabel}>Partnerler</span> <a href="mailto:partners@jojobet.com" style={s.emailAddr}>partners@jojobet.com</a></span>
          <span>|</span>
          <span style={s.emailItem}><span style={s.emailLabel}>Reklam</span> <a href="mailto:press@jojobet.com" style={s.emailAddr}>press@jojobet.com</a></span>
          <span>|</span>
          <span style={s.emailItem}><span style={s.emailLabel}>Şikayet</span> <a href="mailto:sikayet@jojobet.com" style={s.emailAddr}>sikayet@jojobet.com</a></span>
        </div>
      </div>

      {/* Text section */}
      <div style={s.textSection}>
        <p style={{marginBottom:'12px'}}>
          Jojobet, bahis sektöründe ilkleri hedefleyen, kullanıcı memnuniyetini ve yüksek hizmet kalitesini merkeze alan yenilikçi bir bahis ve şans oyunları platformudur. Tüm dünyadaki spor dallarında, 125'ten fazla branşta ve her ay 40.000'in üzerinde canlı bahis seçeneğiyle, oyuncularına zengin içerikli ve yüksek oran avantajıyla, benzersiz bir oyun deneyimi sunar. Sadece oran avantajıyla değil, sunduğu benzersiz bahis seçenekleriyle de eğlenceyi ve heyecanı bir araya getirir.
        </p>
        <p style={{marginBottom:'12px'}}>
          Jojobet, geniş kapsamlı canlı casino bölümünde; blackjack, rulet, baccarat gibi klasik masa oyunlarının yanı sıra piyasanın en yüksek ödüllerini dağıtan slot oyunları ile oyuncularına gerçek bir kumarhane atmosferi yaşatır. Şansınızı en sevilen oyunlarda deneyin, büyük kazançlara siz de ortak olun. Sürekli güncellenen promosyonlarımızla, üyelerimizin keyifli ve kazançlı bir ortamda oyun oynamasını hedeflerken, 7 gün 24 saat kesintisiz çalışan destek ekibimizle daima yanınızdayız. Tüm para yatırma ve çekme işlemleri hızlı, güvenli ve sorunsuz bir şekilde gerçekleşir.
        </p>
        <p style={{marginBottom:'12px'}}>
          Jojobet, 0000125 kayıt numarasıyla Ultima Entertainment Ltd tarafından işletilmektedir. Şirketin kayıtlı adresi: Trust Company Complex, Ajeltake Road, Ajeltake Islands, Majuro, Marshall Islands, MH96960. Ultima Entertainment Ltd, Gaming Act kapsamında Tobique Gaming Commission tarafından lisanslanmakta ve denetlenmektedir.
        </p>
      </div>

      {/* Copyright */}
      <div style={s.copyright}>
        &copy; Jojobet 2026 – Tüm hakları saklıdır. &nbsp;&nbsp; 1.0.1070
      </div>

      {/* Badges */}
      <div style={s.badges}>
        <div style={s.badge18} data-testid="age-badge">18+</div>
        <div style={{...s.badge, flexDirection:'column', gap:'2px'}}>
          <div style={{color:'#ff4444',fontSize:'10px',fontWeight:700}}>★★★★★</div>
          <div style={{fontSize:'9px',fontWeight:600,color:'#fff'}}>CUSTOMER SUPPORT</div>
          <div style={{fontSize:'8px',fontWeight:600,color:'#fff'}}>CHAMPION</div>
          <div style={{fontSize:'7px',color:'#888'}}>12.Mar.2017</div>
        </div>
        <div style={{...s.badge, background:'#1a5c1a',flexDirection:'column'}}>
          <div style={{fontSize:'9px',fontWeight:700,color:'#fff'}}>PROTECTED BY</div>
          <div style={{fontSize:'14px',fontWeight:900,color:'#fff'}}>DMCA</div>
        </div>
        <div style={{...s.badge, background:'#1a1a1a',width:'60px',height:'60px',borderRadius:'50%',flexDirection:'column'}}>
          <div style={{fontSize:'8px',fontWeight:600,color:'#fff',textAlign:'center',lineHeight:1.2}}>NEQOTSUK MALISEET NATION</div>
        </div>
        <button style={s.scrollTop} onClick={() => window.scrollTo({top:0,behavior:'smooth'})} data-testid="scroll-top-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z"/></svg>
        </button>
      </div>
    </footer>
  );
}
