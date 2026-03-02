import React from 'react';

const BetslipIcon = () => (
  <svg viewBox="0 0 126 126"><path d="M106.2 74.8l-.1-.5.1.5zM17.8 31.6l2.4 13.6 5-.9c.9-.2 1.9.5 2 1.4l.1.7c.2.9-.5 1.9-1.4 2l-5 .9 1.2 6.7 6.8 38.5.1.8V28l-10 1.8c-.7.1-1.3.9-1.2 1.8zM19.8 54.2l.1.5-.1-.5zM89 18H71.8c0 4.8-3.9 8.8-8.8 8.8s-8.8-3.9-8.8-8.8H37c-1.1 0-2 .9-2 2v17.2h6.3c1.2 0 2.2 1 2.2 2.2v.8c0 1.2-1 2.2-2.2 2.2H35V106c0 1.1.9 2 2 2h17.2c0-4.8 3.9-8.8 8.8-8.8s8.8 3.9 8.8 8.8H89c1.1 0 2-.9 2-2V42.4h-6.3c-1.2 0-2.2-1-2.2-2.2v-.8c0-1.2 1-2.2 2.2-2.2H91V20c-.1-1.1-.9-2-2-2zM65.4 39.4c0-1.2 1-2.2 2.2-2.2h8c1.2 0 2.2 1 2.2 2.2v.8c0 1.2-1 2.2-2.2 2.2h-8c-1.2 0-2.2-1-2.2-2.2v-.8zm-17.1 0c0-1.2 1-2.2 2.2-2.2h8c1.2 0 2.2 1 2.2 2.2v.8c0 1.2-1 2.2-2.2 2.2h-8c-1.2 0-2.2-1-2.2-2.2v-.8zM46.1 54H80v7.2H46.1V54zm0 14.1H80v7.2H46.1v-7.2zm0 14.2H80v7.2H46.1v-7.2zM108.2 94.7l-2.4-13.6-5 .9c-.9.2-1.9-.5-2-1.4l-.1-.7c-.2-.9.5-1.9 1.4-2l5-.9-1.2-6.7-6.8-38.5-.2-.8v67.3l10-1.8c.8-.1 1.4-.9 1.3-1.8z"></path></svg>
);

const rightPromoGames = [
  { src: '/sports_files/candylandc4ca.gif', alt: 'Candyland' },
  { src: '/sports_files/crazytimec4ca.gif', alt: 'Crazy Time' },
  { src: '/sports_files/aviatorc4ca.gif', alt: 'Aviator' },
  { src: '/sports_files/sweetbonanza.gif', alt: 'Sweet Bonanza' },
  { src: '/sports_files/doghouse.gif', alt: 'Dog House' },
];

const rightBanners = [
  { src: '/sports_files/c37c36ad-saggif.webp', alt: 'Promo 1' },
  { src: '/sports_files/eeef8fc4-geldic4ca.png', alt: 'Promo 2' },
  { src: '/sports_files/cee79992-2-3c4ca.png', alt: 'Promo 3' },
  { src: '/sports_files/5e1cae9d-1-7.png', alt: 'Promo 4' },
  { src: '/sports_files/crazytime.jpg', alt: 'Crazy Time' },
  { src: '/sports_files/enyuksekoranlar.jpg', alt: 'En Yüksek Oranlar' },
  { src: '/sports_files/aviator.jpg', alt: 'Aviator' },
  { src: '/sports_files/kombine.jpg', alt: 'Kombine' },
];

const promotionalBanners = [
  { src: '/sports_files/0d767366-11382-300x180-1.webp', alt: 'Promo' },
  { src: '/sports_files/2814122e-30291-300x163-1.webp', alt: 'Promo' },
  { src: '/sports_files/72f83b7c-31103-300x150-1.webp', alt: 'Promo' },
  { src: '/sports_files/d3b3ba6d-30292-300x180-1.webp', alt: 'Promo' },
  { src: '/sports_files/e72318b1-tysonlogo-300x180-1.webp', alt: 'Promo' },
];

export default function RightSidebar() {
  return (
    <aside className="Sidebar Sidebar--Right" data-testid="right-sidebar">
      <div className="Sidebar__Wrapper">
        {/* Betting Area */}
        <div className="BettingArea" data-testid="betting-area">
          <div className="BettingArea__Header">
            <div className="BettingArea__HeaderSection">
              <span className="OM-Icon OM-Icon--Svg OM-Icon--general OM-Icon--betslip OM-Icon--Medium1 BettingArea__HeaderIcon">
                <BetslipIcon />
              </span>
              <span className="BettingArea__HeaderText">Bahis kuponu</span>
            </div>
            <a className="Anchor BettingArea__HeaderLink" href="#">Yardım</a>
          </div>
          <div className="BettingArea__BetslipContent">
            <div className="Betslip">
              <form className="Betslip__Form">
                <div className="Betslip__EmptyList">
                  <p>Bahis kuponu boş</p>
                  <p>Bahis yapabilmek için, <span className="Betslip__Register">kayıt ol</span> veya <span className="Betslip__Login">giriş</span> ve herhangi bir miktar seçin.</p>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Promo games grid */}
        <div className="CustomContent CustomContent--bottom_right_1">
          <div>
            <p>
              <img src="/sports_files/7556a3a9-r13146-300x40c4ca.webp" alt="" width="300" height="40" /><br/>
              {rightPromoGames.map((game, i) => (
                <React.Fragment key={i}>
                  <a href="#">
                    <img style={{width: '96px', height: '96px', display: 'inline-block'}} src={game.src} alt={game.alt} width="150" height="150" />
                  </a>
                  {i === 2 && <br/>}
                </React.Fragment>
              ))}
            </p>
          </div>
        </div>

        {/* Banner promos */}
        <div className="CustomContent CustomContent--bottom_right_2">
          <div>
            <p>
              {rightBanners.map((banner, i) => (
                <React.Fragment key={i}>
                  <a href="#"><img src={banner.src} alt={banner.alt} width="320" height="150" /></a><br/>
                </React.Fragment>
              ))}
            </p>
          </div>
        </div>

        {/* More promos */}
        <div className="CustomContent CustomContent--bottom_right_3">
          <div>
            <p>
              {promotionalBanners.map((banner, i) => (
                <React.Fragment key={i}>
                  <a href="#"><img src={banner.src} alt={banner.alt} width="300" height="180" /></a><br/>
                </React.Fragment>
              ))}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
