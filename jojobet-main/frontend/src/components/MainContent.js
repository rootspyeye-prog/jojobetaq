import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import GameSections from './GameSections';
import SportsSection from './SportsSection';

const sportsNavItems = [
  { name: 'Futbol', count: 65, icon: '/sports_files/1.svg', live: true },
  { name: 'Tenis', count: 28, icon: '/sports_files/3.svg', live: true },
  { name: 'NBA2k', count: 11, icon: '/sports_files/106.svg', live: true },
  { name: 'Basketbol', count: 25, icon: '/sports_files/8.svg', live: true },
  { name: 'Masa Tenis', count: 20, icon: '/sports_files/63.svg', live: true },
  { name: 'FIFA', count: 11, icon: '/sports_files/121.svg', live: true },
  { name: 'Hentbol', count: 1, icon: '/sports_files/7.svg', live: true },
  { name: 'Avustralya Futbolu', count: 2, icon: '/sports_files/38.svg', live: true },
  { name: 'Badminton', count: 4, icon: '/sports_files/14.svg', live: true },
  { name: 'Beyzbol', count: 4, icon: '/sports_files/9.svg', live: true },
  { name: 'Voleybol', count: 9, icon: '/sports_files/2.svg', live: true },
  { name: 'Yüksek oran', count: 0, icon: '/sports_files/101.svg' },
  { name: 'Buz Hokeyi', count: 0, icon: '/sports_files/6.svg' },
  { name: 'Amerikan Futbolu', count: 0, icon: '/sports_files/5.svg' },
  { name: 'Bisiklet', count: 0, icon: '/sports_files/37.svg' },
  { name: 'Golf', count: 0, icon: '/sports_files/2.svg' },
];

export default function MainContent({ onAddBet, betSlip }) {
  const [bannerIndex, setBannerIndex] = useState(0);
  const banners = ['/sports_files/v2c4ca.png', '/sports_files/v1c4ca.png'];
  const [activeSport, setActiveSport] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setInterval(() => {
      setBannerIndex(prev => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [banners.length]);

  return (
    <section className="Content ScrollToElement" data-testid="main-content">
      {/* Banner Slider */}
      <div className="SportsBanner" data-testid="sports-banner" style={{position:'relative',overflow:'hidden'}}>
        <div className="BannerSlider" style={{position:'relative',width:'100%'}}>
          <div style={{display:'flex',transition:'transform 0.6s ease-in-out',transform:`translateX(-${bannerIndex * 100}%)`}}>
            {banners.map((src, i) => (
              <img key={i} src={src} alt={`Banner ${i+1}`} style={{width:'100%',flexShrink:0,display:'block',minHeight:'220px',objectFit:'cover'}} />
            ))}
          </div>
          <button className="BannerSlider__nav BannerSlider__nav--prev"
            onClick={() => setBannerIndex(bannerIndex === 0 ? banners.length - 1 : bannerIndex - 1)}>&#8249;</button>
          <button className="BannerSlider__nav BannerSlider__nav--next"
            onClick={() => setBannerIndex(bannerIndex === banners.length - 1 ? 0 : bannerIndex + 1)}>&#8250;</button>
          <div style={{position:'absolute',bottom:'12px',left:'50%',transform:'translateX(-50%)',display:'flex',gap:'8px',zIndex:3}}>
            {banners.map((_, i) => (
              <button key={i} onClick={() => setBannerIndex(i)} data-testid={`banner-dot-${i}`}
                style={{width:'10px',height:'10px',borderRadius:'50%',border:'none',cursor:'pointer',
                  background: i === bannerIndex ? '#ffcd36' : 'rgba(255,255,255,0.4)',transition:'background 0.3s'}} />
            ))}
          </div>
        </div>
      </div>

      {/* Sports Nav */}
      <div className="sports-nav-row" data-testid="sports-nav">
        <div className="sports-nav-scroll">
          {sportsNavItems.map((item, i) => (
            <a key={i} href="#" className={`sports-nav-item ${i === activeSport ? 'sports-nav-item--active' : ''}`}
               onClick={(e) => { e.preventDefault(); if (i === 0) { setActiveSport(0); } else { navigate('/cuzdan'); } }}
               data-testid={`sport-nav-${i}`}>
              <span className="sports-nav-count">{item.count}</span>
              <img src={item.icon} alt={item.name} className="sports-nav-icon" />
              <span className="sports-nav-name">{item.name}</span>
            </a>
          ))}
          <button className="sports-nav-arrow" data-testid="sports-nav-arrow">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#0e1f04"><circle cx="12" cy="12" r="12" fill="#ffcd36"/><path d="M10 7l5 5-5 5" stroke="#0e1f04" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </div>
      </div>

      {/* Live Sports Section with Real API Data */}
      <SportsSection onAddBet={onAddBet} betSlip={betSlip || []} />

      {/* Game Sections */}
      <GameSections />
    </section>
  );
}
