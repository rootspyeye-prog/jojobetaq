import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Header from './Header';
import Footer from './Footer';

const API = process.env.REACT_APP_BACKEND_URL;

export default function SportsHistory() {
  const { user, token, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('canli');
  const [filter, setFilter] = useState('tumu');
  const [data, setData] = useState({ sports_history: [] });
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API}/api/user/jojobet-data`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const d = await res.json();
        const raw = d.sports_history || [];
        d.sports_history = raw.filter(r => {
          if (!r) return false;
          if (typeof r === 'object' && r.raw) {
            const t = r.raw.toLowerCase();
            if (t.includes('jojobet.com') || t.includes('genel kurallar') || t.includes('sayfa bulunamad') || t.includes('casino lobisi') || t.length > 2000) return false;
          }
          if (Array.isArray(r) && r.length === 1 && typeof r[0] === 'string') {
            const t = r[0].toLowerCase();
            if (t.includes('jojobet.com') || t.includes('genel kurallar') || t.includes('sayfa bulunamad')) return false;
          }
          return true;
        });
        setData(d);
      }
    } catch {}
    setLoading(false);
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (!authLoading && !user) navigate('/'); }, [user, authLoading, navigate]);

  const history = data.sports_history || [];

  const tabs = [
    { id: 'canli', label: 'Canli bahisler', count: 0 },
    { id: 'acik', label: 'Acik bahisler', count: 0 },
    { id: 'sonuclanmis', label: 'Sonuclanmis bahisler', count: history.length },
  ];

  return (
    <div style={{ background: '#0e1e0e', minHeight: '100vh' }} data-testid="sports-history-page">
      <style>{`
        .sh-wrapper { max-width: 960px; margin: 0 auto; padding: 0 16px 40px; }
        .sh-tab-section { background: #1a3a1a; border-radius: 8px 8px 0 0; margin-top: 16px; padding: 16px 20px; }
        .sh-tab-bar { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
        .sh-tab, .sh-tab-active {
          display: flex; align-items: center; gap: 8px;
          padding: 10px 16px; border-radius: 6px; cursor: pointer;
          font-size: 13px; font-family: 'Fira Sans', sans-serif;
          border: 1px solid #2a5a2a; white-space: nowrap;
        }
        .sh-tab { background: #0e2a0e; color: #8faf8f; font-weight: 500; }
        .sh-tab-active { background: #2a5a2a; color: #fff; font-weight: 700; border-color: #3a7a3a; }
        .sh-badge { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px; border-radius: 11px; font-size: 11px; font-weight: 600; padding: 0 6px; background: #0e2a0e; color: #8faf8f; }
        .sh-badge-active { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px; border-radius: 11px; font-size: 11px; font-weight: 700; padding: 0 6px; background: #ffcd36; color: #1a1a1a; }
        .sh-filter-row { display: flex; gap: 8px; flex-wrap: wrap; }
        .sh-filter, .sh-filter-active {
          padding: 8px 24px; border-radius: 6px; cursor: pointer;
          font-size: 13px; font-family: 'Fira Sans', sans-serif;
          border: 1px solid #2a5a2a;
        }
        .sh-filter { background: #0e2a0e; color: #8faf8f; font-weight: 500; }
        .sh-filter-active { background: #2a5a2a; color: #fff; font-weight: 700; border-color: #3a7a3a; }
        .sh-content { background: #f5f5f5; padding: 20px; min-height: 200px; }
        .sh-empty { display: flex; align-items: center; gap: 12px; padding: 18px 20px; background: #fff; border: 1px solid #e0e0e0; border-radius: 6px; color: #555; font-size: 14px; font-family: 'Fira Sans', sans-serif; }
        .sh-empty-icon { width: 28px; height: 28px; border-radius: 50%; background: #ffcd36; color: #1a1a1a; display: inline-flex; align-items: center; justify-content: center; font-weight: 700; font-size: 14px; flex-shrink: 0; }
        .sh-table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .sh-table { width: 100%; border-collapse: collapse; background: #fff; }
        .sh-table th { padding: 12px 14px; background: #2d5a2d; color: #fff; font-size: 12px; font-weight: 600; text-align: left; font-family: 'Fira Sans', sans-serif; white-space: nowrap; }
        .sh-table td { padding: 10px 14px; color: #333; font-size: 13px; border-bottom: 1px solid #eee; font-family: 'Fira Sans', sans-serif; }
        .sh-table tr:nth-child(even) { background: #f9f9f9; }

        @media (max-width: 640px) {
          .sh-wrapper { padding: 0 8px 24px; }
          .sh-tab-section { padding: 12px; border-radius: 6px 6px 0 0; }
          .sh-tab-bar { gap: 6px; margin-bottom: 12px; }
          .sh-tab, .sh-tab-active { padding: 8px 10px; font-size: 11px; gap: 5px; border-radius: 5px; }
          .sh-badge, .sh-badge-active { min-width: 18px; height: 18px; border-radius: 9px; font-size: 10px; padding: 0 4px; }
          .sh-filter, .sh-filter-active { padding: 7px 16px; font-size: 12px; }
          .sh-content { padding: 12px; }
          .sh-empty { padding: 14px; font-size: 13px; gap: 10px; }
          .sh-empty-icon { width: 24px; height: 24px; font-size: 12px; }
          .sh-table th { padding: 8px 10px; font-size: 11px; }
          .sh-table td { padding: 8px 10px; font-size: 12px; }
        }
      `}</style>
      <Header />
      <div className="sh-wrapper">
        <div className="sh-tab-section">
          <div className="sh-tab-bar" data-testid="sports-tabs">
            {tabs.map(t => (
              <button
                key={t.id}
                className={activeTab === t.id ? 'sh-tab-active' : 'sh-tab'}
                onClick={() => setActiveTab(t.id)}
                data-testid={`tab-${t.id}`}
              >
                <span>{t.label}</span>
                <span className={activeTab === t.id ? 'sh-badge-active' : 'sh-badge'}>{t.count}</span>
              </button>
            ))}
          </div>
          <div className="sh-filter-row">
            <button className={filter === 'tumu' ? 'sh-filter-active' : 'sh-filter'} onClick={() => setFilter('tumu')} data-testid="filter-tumu">Tumu</button>
            <button className={filter === 'bozdur' ? 'sh-filter-active' : 'sh-filter'} onClick={() => setFilter('bozdur')} data-testid="filter-bozdur">Bozdur</button>
          </div>
        </div>

        <div className="sh-content">
          {loading ? (
            <div className="sh-empty"><span className="sh-empty-icon">i</span><span>Veriler yukleniyor...</span></div>
          ) : history.length > 0 && activeTab === 'sonuclanmis' ? (
            <div className="sh-table-wrap">
              <table className="sh-table">
                <thead>
                  <tr>
                    {history[0] && Array.isArray(history[0])
                      ? history[0].map((_, i) => <th key={i}>Kolon {i+1}</th>)
                      : typeof history[0] === 'object' && !history[0].raw
                      ? Object.keys(history[0]).map(k => <th key={k}>{k}</th>)
                      : <th>Veri</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  {history.map((row, i) => (
                    <tr key={i}>
                      {Array.isArray(row) ? row.map((cell, j) => <td key={j}>{cell}</td>) :
                        typeof row === 'object' && row.raw ? <td colSpan="99">{row.raw}</td> :
                        typeof row === 'object' ? Object.values(row).map((v, j) => <td key={j}>{v}</td>) :
                        <td>{String(row)}</td>
                      }
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="sh-empty" data-testid="empty-sports"><span className="sh-empty-icon">i</span><span>Bu kategoride bahsiniz bulunmamaktadir.</span></div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
