import React, { useState } from 'react';
import Header from './components/Header';
import LeftSidebar from './components/LeftSidebar';
import MainContent from './components/MainContent';
import RightSidebar from './components/RightSidebar';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import LiveSupport from './components/LiveSupport';
import BetSlip from './components/BetSlip';
import './App.css';

function App() {
  const [betSlip, setBetSlip] = useState([]);

  const handleAddBet = (bet) => {
    setBetSlip(prev => {
      const exists = prev.findIndex(b => b.fixtureId === bet.fixtureId && b.market === bet.market && b.value === bet.value);
      if (exists >= 0) {
        return prev.filter((_, i) => i !== exists);
      }
      const sameMarket = prev.findIndex(b => b.fixtureId === bet.fixtureId && b.market === bet.market);
      if (sameMarket >= 0) {
        const copy = [...prev];
        copy[sameMarket] = bet;
        return copy;
      }
      return [...prev, bet];
    });
  };

  return (
    <div id="MainContainer" data-testid="main-container">
      <Header />
      <div className="App App--isBrowser">
        <LeftSidebar />
        <MainContent onAddBet={handleAddBet} betSlip={betSlip} />
        <RightSidebar />
      </div>
      <Footer />
      <MobileBottomNav />
      <LiveSupport />
      <BetSlip bets={betSlip} onRemove={(i) => setBetSlip(prev => prev.filter((_, idx) => idx !== i))} onClear={() => setBetSlip([])} onBetPlaced={(newBalance) => {
        // Dispatch a custom event to update the header balance
        window.dispatchEvent(new CustomEvent('balanceUpdate', { detail: { balance: newBalance } }));
      }} />
    </div>
  );
}

export default App;
