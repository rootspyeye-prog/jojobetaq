import React, { useState } from 'react';
import './BetSlip.css';

const API = process.env.REACT_APP_BACKEND_URL;

export default function BetSlip({ bets, onRemove, onClear, onBetPlaced }) {
  const [stake, setStake] = useState('');
  const [isOpen, setIsOpen] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [message, setMessage] = useState(null);
  const [successData, setSuccessData] = useState(null);

  if (!successData && bets.length === 0) return null;

  const totalOdds = bets.reduce((acc, b) => acc * b.odd, 1);
  const potentialWin = stake ? (parseFloat(stake) * totalOdds).toFixed(2) : '0.00';

  const marketLabel = (b) => {
    if (b.market === '1X2') return b.value === '1' ? 'Ms 1' : b.value === 'X' ? 'Ms X' : 'Ms 2';
    if (b.market === 'OU') return b.value === 'UST' ? 'Ust 2.5' : 'Alt 2.5';
    if (b.market === 'BTTS') return b.value === 'Evet' ? 'KG Var' : 'KG Yok';
    return b.value;
  };

  const handlePlaceBet = async () => {
    const token = localStorage.getItem('jojo_token');
    if (!token) {
      setMessage({ type: 'error', text: 'Bahis yapmak icin giris yapiniz' });
      return;
    }
    const stakeNum = parseFloat(stake);
    if (!stakeNum || stakeNum <= 0) {
      setMessage({ type: 'error', text: 'Gecerli bir bahis tutari giriniz' });
      return;
    }

    setPlacing(true);
    setMessage(null);
    try {
      const res = await fetch(`${API}/api/bets/place`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ selections: bets, stake: stakeNum })
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessData({ win: data.potential_win, odds: totalOdds.toFixed(2), count: bets.length });
        setStake('');
        if (onBetPlaced) onBetPlaced(data.new_balance);
        setTimeout(() => {
          setSuccessData(null);
          onClear();
        }, 3500);
      } else {
        setMessage({ type: 'error', text: data.detail || 'Bahis yapilamadi' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Baglanti hatasi' });
    }
    setPlacing(false);
  };

  return (
    <div data-testid="bet-slip">
      {/* Success Overlay */}
      {successData && (
        <div className="bs-success-overlay" data-testid="bet-success-overlay">
          <div className="bs-success-card">
            <div className="bs-success-check">
              <svg className="bs-check-svg" viewBox="0 0 52 52">
                <circle className="bs-check-circle" cx="26" cy="26" r="24" fill="none" />
                <path className="bs-check-path" fill="none" d="M14 27l7.8 7.8L38 17" />
              </svg>
            </div>
            <h3 className="bs-success-title">Kuponunuz Olusturuldu!</h3>
            <div className="bs-success-details">
              <div className="bs-success-row">
                <span>Maclar</span>
                <span className="bs-success-val">{successData.count} Mac</span>
              </div>
              <div className="bs-success-row">
                <span>Toplam Oran</span>
                <span className="bs-success-val gold">{successData.odds}</span>
              </div>
              <div className="bs-success-row">
                <span>Olasi Kazanc</span>
                <span className="bs-success-val green">{successData.win} TL</span>
              </div>
            </div>
            <p className="bs-success-sub">Iyi sanslar!</p>
          </div>
        </div>
      )}
      <div className="bs-wrap">
        <div className="bs-header" onClick={() => setIsOpen(!isOpen)} data-testid="betslip-toggle">
          <div className="bs-header-left">
            <span className="bs-icon">&#9776;</span>
            <span className="bs-title">Kupon</span>
            <span className="bs-count">{bets.length}</span>
          </div>
          <span className="bs-chevron">{isOpen ? '\u25BC' : '\u25B2'}</span>
        </div>

        {isOpen && (
          <div className="bs-body">
            {bets.map((b, i) => (
              <div key={i} className="bs-item" data-testid={`slip-item-${i}`}>
                <div className="bs-item-top">
                  <span className="bs-pick">{marketLabel(b)}</span>
                  <span className="bs-odd">{b.odd.toFixed(2)}</span>
                  <button className="bs-remove" onClick={() => onRemove(i)} data-testid={`slip-remove-${i}`}>&times;</button>
                </div>
                <div className="bs-match-text">{b.homeTeam} - {b.awayTeam}</div>
                <div className="bs-league-text">{b.league}</div>
              </div>
            ))}

            <div className="bs-footer">
              <div className="bs-row">
                <span>Toplam Oran:</span>
                <span className="bs-total-odds">{totalOdds.toFixed(2)}</span>
              </div>
              <div className="bs-stake-wrap">
                <label className="bs-stake-lbl">Bahis Tutari (TL)</label>
                <input type="number" min="0" className="bs-stake-input" value={stake} onChange={e => { const v = e.target.value; if (v === '' || parseFloat(v) >= 0) setStake(v); }} placeholder="0.00" data-testid="stake-input" />
              </div>
              <div className="bs-row">
                <span>Olasi Kazanc:</span>
                <span className="bs-win">{potentialWin} TL</span>
              </div>
              {message && (
                <div className={`bs-message ${message.type}`} data-testid="bet-message">
                  {message.text}
                </div>
              )}
              <button className="bs-place" onClick={handlePlaceBet} disabled={placing} data-testid="place-bet-btn">
                {placing ? 'Isleniyor...' : 'Bahis Yap'}
              </button>
              <button className="bs-clear" onClick={onClear} data-testid="clear-slip-btn">Kuponu Temizle</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
