import React from 'react';

const items = [
  { name: 'Canlı Destek', icon: '/assets/1670f240-canli-destek-copy-01-01.svg' },
  { name: 'Casino', icon: '/assets/7dc94fe5-casino.svg' },
  { name: '', icon: '/assets/43c50dad-money-sari.svg' },
  { name: 'Canlı Casino', icon: '/assets/05d3ecf7-hamburger-_crazytime.svg' },
  { name: '25.000.000', icon: '/assets/fced9832-blackjack-vip-1-ham-ico.svg' },
];

const barStyle = {
  display: 'none',
  position: 'fixed',
  bottom: 0,
  left: 0,
  right: 0,
  background: '#111',
  borderTop: '1px solid rgba(255,255,255,0.1)',
  zIndex: 200,
  padding: '6px 0 4px',
};

const itemStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  flex: 1,
  textDecoration: 'none',
  gap: '2px',
};

const iconStyle = {
  width: '28px',
  height: '28px',
  objectFit: 'contain',
  filter: 'brightness(1.2)',
};

const labelStyle = {
  color: '#dad9e3',
  fontSize: '9px',
  fontFamily: "'Fira Sans', sans-serif",
  textAlign: 'center',
  whiteSpace: 'nowrap',
};

export default function MobileBottomNav() {
  return (
    <div className="mobile-bottom-nav" style={barStyle} data-testid="mobile-bottom-nav">
      {items.map((item, i) => (
        <a key={i} href="#" style={itemStyle}>
          <img src={item.icon} alt={item.name} style={iconStyle} />
          <span style={labelStyle}>{item.name}</span>
        </a>
      ))}
    </div>
  );
}
