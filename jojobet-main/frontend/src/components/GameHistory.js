import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Header from './Header';
import Footer from './Footer';

const API = process.env.REACT_APP_BACKEND_URL;

export default function GameHistory() {
  const { user, token, loading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('bets');
  const [perPage, setPerPage] = useState(10);
  const [gameHistory, setGameHistory] = useState([]);
  const [bets, setBets] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!token) return;
    setDataLoading(true);
    try {
      const [jojobetRes, betsRes] = await Promise.all([
        fetch(`${API}/api/user/jojobet-data`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/api/bets/history`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (jojobetRes.ok) {
        const d = await jojobetRes.json();
        const raw = d.game_history || [];
        setGameHistory(raw.filter(r => !isGarbageData(r)));
      }
      if (betsRes.ok) {
        const d = await betsRes.json();
        setBets(d.bets || []);
      }
    } catch { /* handled by empty states */ }
    setDataLoading(false);
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (!loading && !user) navigate('/'); }, [user, loading, navigate]);

  const marketLabel = (s) => {
    if (s.market === '1X2') return s.value === '1' ? 'Ms 1' : s.value === 'X' ? 'Ms X' : 'Ms 2';
    if (s.market === 'OU') return s.value === 'UST' ? 'Ust 2.5' : 'Alt 2.5';
    if (s.market === 'BTTS') return s.value === 'Evet' ? 'KG Var' : 'KG Yok';
    return s.value;
  };

  const statusColor = (s) => s === 'won' ? '#4caf50' : s === 'lost' ? '#ff4444' : '#ffcd36';
  const statusText = (s) => s === 'won' ? 'Kazandi' : s === 'lost' ? 'Kaybetti' : 'Bekliyor';

  const formatDate = (d) => {
    try { return new Date(d).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return d; }
  };

  return (
    <div style={{ background: '#0e1e0e', minHeight: '100vh' }} data-testid="game-history-page">
      <Header />
      <div style={S.wrapper}>
        <div style={S.titleBar}>
          <h2 style={S.pageTitle}>Oyun Gecmisi</h2>
        </div>

        <div style={S.contentArea}>
          {/* Tab Bar */}
          <div style={S.tabBar} data-testid="history-tabs">
            <button style={activeTab === 'bets' ? S.tabActive : S.tab} onClick={() => setActiveTab('bets')} data-testid="tab-bets">
              Bahis Kuponlarim ({bets.length})
            </button>
            <button style={activeTab === 'jojobet' ? S.tabActive : S.tab} onClick={() => setActiveTab('jojobet')} data-testid="tab-jojobet">
              Jojobet Gecmisi ({gameHistory.length})
            </button>
          </div>

          <div style={S.showRow}>
            <span style={S.showLabel}>Goster:</span>
            {[10, 25, 50].map(n => (
              <button key={n} style={perPage === n ? S.perPageActive : S.perPage} onClick={() => setPerPage(n)} data-testid={`perpage-${n}`}>{n}</button>
            ))}
          </div>

          {dataLoading ? (
            <div style={S.infoBox}><span style={S.infoIcon}>i</span><span>Veriler yukleniyor...</span></div>
          ) : activeTab === 'bets' ? (
            /* ===== BETS TAB ===== */
            bets.length > 0 ? (
              <div>
                {bets.slice(0, perPage).map((bet, idx) => (
                  <div key={bet.id || idx} style={S.betCard} data-testid={`bet-card-${idx}`}>
                    <div style={S.betHeader}>
                      <span style={{ ...S.betStatus, color: statusColor(bet.status) }}>{statusText(bet.status)}</span>
                      <span style={S.betDate}>{formatDate(bet.created_at)}</span>
                    </div>
                    <div style={S.betSelections}>
                      {(bet.selections || []).map((s, si) => (
                        <div key={si} style={S.selRow}>
                          <span style={S.selMatch}>{s.homeTeam} - {s.awayTeam}</span>
                          <div style={S.selDetails}>
                            <span style={S.selPick}>{marketLabel(s)}</span>
                            <span style={S.selOdd}>{Number(s.odd).toFixed(2)}</span>
                          </div>
                          <span style={S.selLeague}>{s.league}</span>
                        </div>
                      ))}
                    </div>
                    <div style={S.betFooter}>
                      <div style={S.betFootItem}><span style={S.betFootLabel}>Tutar</span><span style={S.betFootVal}>{bet.stake} TL</span></div>
                      <div style={S.betFootItem}><span style={S.betFootLabel}>Toplam Oran</span><span style={S.betFootVal}>{Number(bet.total_odd).toFixed(2)}</span></div>
                      <div style={S.betFootItem}><span style={S.betFootLabel}>Olasi Kazanc</span><span style={{ ...S.betFootVal, color: '#4caf50' }}>{Number(bet.potential_win).toFixed(2)} TL</span></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={S.infoBox} data-testid="empty-bets"><span style={S.infoIcon}>i</span><span>Henuz bahis kuponu bulunmamaktadir.</span></div>
            )
          ) : (
            /* ===== JOJOBET TAB ===== */
            gameHistory.length > 0 ? (
              <div style={S.tableWrap}>
                <table style={S.table}>
                  <thead>
                    <tr>
                      {gameHistory[0] && Array.isArray(gameHistory[0])
                        ? gameHistory[0].map((_, i) => <th key={i} style={S.th}>Kolon {i+1}</th>)
                        : typeof gameHistory[0] === 'object'
                        ? Object.keys(gameHistory[0]).map(k => <th key={k} style={S.th}>{k}</th>)
                        : <th style={S.th}>Veri</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    {gameHistory.slice(0, perPage).map((row, i) => (
                      <tr key={i} style={i % 2 === 0 ? S.trEven : S.trOdd}>
                        {Array.isArray(row) ? row.map((cell, j) => <td key={j} style={S.td}>{cell}</td>) :
                          typeof row === 'object' ? Object.values(row).map((v, j) => <td key={j} style={S.td}>{v}</td>) :
                          <td style={S.td}>{String(row)}</td>
                        }
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={S.infoBox} data-testid="empty-game"><span style={S.infoIcon}>i</span><span>Jojobet oyun gecmisi bulunmamaktadir.</span></div>
            )
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}

function isGarbageData(row) {
  if (!row) return true;
  if (typeof row === 'object' && row.raw) {
    const t = row.raw.toLowerCase();
    if (t.includes('jojobet.com') || t.includes('genel kurallar') || t.includes('sayfa bulunamad') || t.includes('casino lobisi') || t.length > 2000) return true;
  }
  if (Array.isArray(row) && row.length === 1 && typeof row[0] === 'string') {
    const t = row[0].toLowerCase();
    if (t.includes('jojobet.com') || t.includes('genel kurallar') || t.includes('sayfa bulunamad')) return true;
  }
  return false;
}

const S = {
  wrapper: { maxWidth: 960, margin: '0 auto', padding: '0 16px 40px' },
  titleBar: { background: '#ffcd36', padding: '14px 20px', marginTop: 16 },
  pageTitle: { fontSize: 22, fontWeight: 700, color: '#1a1a1a', margin: 0, fontFamily: "'Fira Sans', sans-serif" },
  contentArea: { background: '#f5f5f5', padding: '24px 20px', minHeight: 400 },
  // Tabs
  tabBar: { display: 'flex', gap: 0, marginBottom: 16, borderRadius: 6, overflow: 'hidden', border: '1px solid #ddd' },
  tab: { flex: 1, padding: '12px 16px', background: '#fff', color: '#666', border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: "'Fira Sans', sans-serif" },
  tabActive: { flex: 1, padding: '12px 16px', background: '#2d5a2d', color: '#fff', border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: "'Fira Sans', sans-serif" },
  // Show per page
  showRow: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 },
  showLabel: { fontSize: 12, color: '#666', fontFamily: "'Fira Sans', sans-serif" },
  perPage: { padding: '6px 14px', background: '#fff', color: '#666', border: '1px solid #ccc', borderRadius: 4, cursor: 'pointer', fontSize: 12 },
  perPageActive: { padding: '6px 14px', background: '#ffcd36', color: '#1a1a1a', border: '1px solid #ffcd36', borderRadius: 4, cursor: 'pointer', fontSize: 12, fontWeight: 700 },
  // Bet Cards
  betCard: { background: '#fff', borderRadius: 8, marginBottom: 12, border: '1px solid #e0e0e0', overflow: 'hidden' },
  betHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', borderBottom: '1px solid #f0f0f0' },
  betStatus: { fontWeight: 700, fontSize: 13, fontFamily: "'Fira Sans', sans-serif" },
  betDate: { fontSize: 12, color: '#888', fontFamily: "'Fira Sans', sans-serif" },
  betSelections: { padding: '8px 16px' },
  selRow: { padding: '8px 0', borderBottom: '1px solid #f5f5f5' },
  selMatch: { fontSize: 13, color: '#333', fontWeight: 600, fontFamily: "'Fira Sans', sans-serif", display: 'block' },
  selDetails: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 },
  selPick: { background: '#2d5a2d', color: '#ffcd36', padding: '2px 8px', borderRadius: 3, fontSize: 11, fontWeight: 700, fontFamily: "'Fira Sans', sans-serif" },
  selOdd: { color: '#4caf50', fontWeight: 700, fontSize: 13, fontFamily: "'Fira Sans', sans-serif" },
  selLeague: { fontSize: 11, color: '#999', fontFamily: "'Fira Sans', sans-serif", display: 'block', marginTop: 2 },
  betFooter: { display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: '#f9f9f9', borderTop: '1px solid #eee' },
  betFootItem: { display: 'flex', flexDirection: 'column', alignItems: 'center' },
  betFootLabel: { fontSize: 10, color: '#888', fontFamily: "'Fira Sans', sans-serif" },
  betFootVal: { fontSize: 14, fontWeight: 700, color: '#333', fontFamily: "'Fira Sans', sans-serif" },
  // Common
  infoBox: { display: 'flex', alignItems: 'center', gap: 12, padding: '18px 20px', background: '#fff', border: '1px solid #e0e0e0', borderRadius: 6, color: '#555', fontSize: 14, fontFamily: "'Fira Sans', sans-serif" },
  infoIcon: { width: 28, height: 28, borderRadius: '50%', background: '#ffcd36', color: '#1a1a1a', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', background: '#fff' },
  th: { padding: '12px 14px', background: '#2d5a2d', color: '#fff', fontSize: 12, fontWeight: 600, textAlign: 'left', fontFamily: "'Fira Sans', sans-serif" },
  td: { padding: '10px 14px', color: '#333', fontSize: 13, borderBottom: '1px solid #eee', fontFamily: "'Fira Sans', sans-serif" },
  trEven: { background: '#fff' },
  trOdd: { background: '#f9f9f9' },
};
