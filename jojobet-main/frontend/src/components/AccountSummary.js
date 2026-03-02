import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Header from './Header';
import Footer from './Footer';

const API = process.env.REACT_APP_BACKEND_URL;

export default function AccountSummary() {
  const { user, token, loading } = useAuth();
  const navigate = useNavigate();
  const [activeSubTab, setActiveSubTab] = useState('odeme');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [perPage, setPerPage] = useState(10);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API}/api/user/jojobet-data`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const d = await res.json();
        const raw = d.payment_history || [];
        setPaymentHistory(raw.filter(r => !isGarbageData(r)));
      }
    } catch {}
    setDataLoading(false);
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (!loading && !user) navigate('/'); }, [user, loading, navigate]);

  return (
    <div style={{ background: '#0e1e0e', minHeight: '100vh' }} data-testid="account-summary-page">
      <Header />
      <div style={S.wrapper}>
        {/* Page Title */}
        <div style={S.titleBar}>
          <h2 style={S.pageTitle}>Odeme Gecmisi</h2>
        </div>

        {/* Content Area */}
        <div style={S.contentArea}>
          {/* Sub tabs */}
          <div style={S.subTabRow}>
            <button style={activeSubTab === 'odeme' ? S.subTabActive : S.subTab} onClick={() => setActiveSubTab('odeme')} data-testid="subtab-odeme">
              Odeme Gecmisi
            </button>
            <button style={activeSubTab === 'cekim' ? S.subTabActive : S.subTab} onClick={() => setActiveSubTab('cekim')} data-testid="subtab-cekim">
              Cekim Gecmisi
            </button>
          </div>

          <p style={S.infoText}>
            Bu tablodaki bilgiler gecici olarak 15 dakikaya kadar gecikmeli yansiyor olabilir, bilginize.
          </p>

          {/* Filter Row */}
          <div style={S.filterRow}>
            <div style={S.filterGroup}>
              <label style={S.filterLabel}>*Baslangic Tarihi</label>
              <input type="date" style={S.dateInput} value={startDate} onChange={e => setStartDate(e.target.value)} data-testid="filter-start-date" />
            </div>
            <div style={S.filterGroup}>
              <label style={S.filterLabel}>*Bitis Tarihi</label>
              <input type="date" style={S.dateInput} value={endDate} onChange={e => setEndDate(e.target.value)} data-testid="filter-end-date" />
            </div>
            <button style={S.filterBtn} data-testid="filter-btn">Filtre</button>
            <div style={S.showGroup}>
              <span style={S.showLabel}>Goster:</span>
              {[10, 25, 50].map(n => (
                <button key={n} style={perPage === n ? S.perPageActive : S.perPage} onClick={() => setPerPage(n)} data-testid={`perpage-${n}`}>{n}</button>
              ))}
            </div>
          </div>

          {/* Content */}
          {dataLoading ? (
            <div style={S.infoBox}><span style={S.infoIcon}>i</span><span>Veriler yukleniyor...</span></div>
          ) : paymentHistory.length > 0 ? (
            <div style={S.tableWrap}>
              <table style={S.table}>
                <thead>
                  <tr>
                    {paymentHistory[0] && Array.isArray(paymentHistory[0])
                      ? paymentHistory[0].map((_, i) => <th key={i} style={S.th}>Kolon {i+1}</th>)
                      : typeof paymentHistory[0] === 'object'
                      ? Object.keys(paymentHistory[0]).map(k => <th key={k} style={S.th}>{k}</th>)
                      : <th style={S.th}>Veri</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  {paymentHistory.slice(0, perPage).map((row, i) => (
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
            <div style={S.infoBox} data-testid="empty-payment"><span style={S.infoIcon}>i</span><span>Hesabin islem gecmisi bulunmamaktadir.</span></div>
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
  subTabRow: { display: 'flex', gap: 0, marginBottom: 16 },
  subTab: { padding: '10px 24px', background: '#e0e0e0', color: '#666', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, fontFamily: "'Fira Sans', sans-serif" },
  subTabActive: { padding: '10px 24px', background: '#ffcd36', color: '#1a1a1a', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, fontFamily: "'Fira Sans', sans-serif" },
  infoText: { fontSize: 12, color: '#888', margin: '0 0 20px', fontFamily: "'Fira Sans', sans-serif" },
  filterRow: { display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 24, padding: '16px', background: '#fff', borderRadius: 6, border: '1px solid #e0e0e0' },
  filterGroup: { display: 'flex', flexDirection: 'column', gap: 4 },
  filterLabel: { fontSize: 11, color: '#666', fontWeight: 600, fontFamily: "'Fira Sans', sans-serif" },
  dateInput: { padding: '9px 12px', background: '#fff', border: '1px solid #ccc', borderRadius: 4, color: '#333', fontSize: 13, outline: 'none', minWidth: 150 },
  filterBtn: { padding: '9px 32px', background: '#ffcd36', color: '#1a1a1a', border: 'none', borderRadius: 4, fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: "'Fira Sans', sans-serif" },
  showGroup: { display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' },
  showLabel: { fontSize: 12, color: '#666', fontFamily: "'Fira Sans', sans-serif" },
  perPage: { padding: '6px 14px', background: '#fff', color: '#666', border: '1px solid #ccc', borderRadius: 4, cursor: 'pointer', fontSize: 12 },
  perPageActive: { padding: '6px 14px', background: '#ffcd36', color: '#1a1a1a', border: '1px solid #ffcd36', borderRadius: 4, cursor: 'pointer', fontSize: 12, fontWeight: 700 },
  infoBox: { display: 'flex', alignItems: 'center', gap: 12, padding: '18px 20px', background: '#fff', border: '1px solid #e0e0e0', borderRadius: 6, color: '#555', fontSize: 14, fontFamily: "'Fira Sans', sans-serif" },
  infoIcon: { width: 28, height: 28, borderRadius: '50%', background: '#ffcd36', color: '#1a1a1a', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', background: '#fff' },
  th: { padding: '12px 14px', background: '#2d5a2d', color: '#fff', fontSize: 12, fontWeight: 600, textAlign: 'left', fontFamily: "'Fira Sans', sans-serif" },
  td: { padding: '10px 14px', color: '#333', fontSize: 13, borderBottom: '1px solid #eee', fontFamily: "'Fira Sans', sans-serif" },
  trEven: { background: '#fff' },
  trOdd: { background: '#f9f9f9' },
};
