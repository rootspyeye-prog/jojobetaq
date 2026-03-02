import React, { useState, useEffect, useCallback } from 'react';
import './SportsSection.css';

const API = process.env.REACT_APP_BACKEND_URL;

const TIME_FILTERS = [
  { id: 'live', label: 'Canli', dot: true },
  { id: 'today', label: 'Bugun' },
  { id: 'tomorrow', label: 'Yarin' },
];

const COUNTRY_FILTERS = [
  { id: 'all', label: 'Tumu' },
  { id: 'Turkey', label: 'Turkiye' },
  { id: 'England', label: 'Ingiltere' },
  { id: 'Spain', label: 'Ispanya' },
  { id: 'Italy', label: 'Italya' },
  { id: 'Germany', label: 'Almanya' },
  { id: 'France', label: 'Fransa' },
];

export default function SportsSection({ onAddBet, betSlip = [] }) {
  const [timeFilter, setTimeFilter] = useState('live');
  const [countryFilter, setCountryFilter] = useState('all');
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMatches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let url;
      if (timeFilter === 'live') url = `${API}/api/football/live`;
      else if (timeFilter === 'today') url = `${API}/api/football/fixtures?date=${new Date().toISOString().split('T')[0]}`;
      else if (timeFilter === 'tomorrow') url = `${API}/api/football/fixtures?date=${new Date(Date.now()+86400000).toISOString().split('T')[0]}`;
      else url = `${API}/api/football/fixtures`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        let filtered = data.leagues || [];
        if (countryFilter !== 'all') filtered = filtered.filter(l => l.country === countryFilter);
        setLeagues(filtered);
      } else {
        setError('Maclar yuklenemedi. Lutfen tekrar deneyin.');
      }
    } catch {
      setError('Baglanti hatasi. Lutfen tekrar deneyin.');
    }
    setLoading(false);
  }, [timeFilter, countryFilter]);

  useEffect(() => { fetchMatches(); }, [fetchMatches]);
  useEffect(() => {
    if (timeFilter !== 'live') return;
    const iv = setInterval(fetchMatches, 120000);
    return () => clearInterval(iv);
  }, [timeFilter, fetchMatches]);

  const isInSlip = (fid, market, value) => betSlip.some(b => b.fixtureId === fid && b.market === market && b.value === value);
  const handleOddClick = (m, league, market, value, odd) => {
    if (!odd || !onAddBet) return;
    onAddBet({ fixtureId: m.fixture_id, homeTeam: m.home_team, awayTeam: m.away_team, league: league.league_name, market, value, odd: parseFloat(odd) });
  };

  const fmtTime = (m) => {
    const s = m.status;
    if (s === 'HT') return 'Devre Arasi';
    if (s === '1H' || s === '2H' || s === 'ET') return `${m.elapsed || ''}'`;
    if (s === 'FT') return 'Bitti';
    if (s === 'NS' && m.date) return new Date(m.date).toLocaleTimeString('tr-TR', {hour:'2-digit',minute:'2-digit'});
    return m.elapsed ? `${m.elapsed}'` : m.state_name || s || '';
  };

  const OddBtn = ({ fid, m, league, market, value, odd, label }) => {
    const sel = isInSlip(fid, market, value);
    return (
      <button onClick={() => handleOddClick(m, league, market, value, odd)} data-testid={`odd-${market}-${value}-${fid}`}
        className={`ss-odd-btn ${sel ? 'ss-odd-sel' : ''}`}>
        <span className="ss-odd-lbl">{label}</span>
        <span className="ss-odd-val">{odd || '-'}</span>
      </button>
    );
  };

  return (
    <div data-testid="sports-section">
      <div className="ss-country-bar" data-testid="country-filters">
        {COUNTRY_FILTERS.map(c => (
          <button key={c.id} onClick={() => setCountryFilter(c.id)} data-testid={`country-${c.id}`}
            className={`ss-country-btn ${countryFilter === c.id ? 'active' : ''}`}>{c.label}</button>
        ))}
      </div>

      <div className="ss-time-bar">
        {TIME_FILTERS.map(f => (
          <button key={f.id} onClick={() => setTimeFilter(f.id)} data-testid={`time-${f.id}`}
            className={`ss-time-btn ${timeFilter === f.id ? 'active' : ''}`}>
            {f.dot && <span className="ss-live-dot" />}{f.label}
          </button>
        ))}
      </div>

      <div className="ss-col-hdr">
        <div className="ss-col-spacer" />
        <div className="ss-col-grp ss-grp-1x2"><span>Ev Sahibi</span><span>Berabere</span><span>Deplasman</span></div>
        <div className="ss-col-grp ss-grp-ou"><span>UST</span><span className="ss-gold">2.5</span><span>ALT</span></div>
        <div className="ss-col-grp ss-grp-btts"><span>Evet</span><span>Hayir</span></div>
      </div>

      {loading ? (
        <div className="ss-msg">Maclar yukleniyor...</div>
      ) : error ? (
        <div className="ss-msg ss-error" data-testid="sports-error">{error} <button className="ss-retry-btn" onClick={fetchMatches}>Tekrar Dene</button></div>
      ) : leagues.length === 0 ? (
        <div className="ss-msg">Bu filtrede mac bulunamadi.</div>
      ) : leagues.map(league => (
        <div key={league.league_id} data-testid={`league-${league.league_id}`}>
          <div className="ss-league-hdr">
            <span className="ss-star">&#9734;</span>
            {league.logo && <img src={league.logo} alt="" className="ss-league-logo" />}
            <span className="ss-league-name">{league.country} - {league.league_name}</span>
            <span className="ss-league-count">{league.matches.length}</span>
          </div>

          {league.matches.map(m => {
            const o = m.odds || {};
            const x = o.odds_1x2 || {};
            const ou = o["ou_2.5"] || {};
            const bt = o.btts || {};
            const isLive = ['1H','2H','HT','ET'].includes(m.status);

            return (
              <div key={m.fixture_id} className="ss-match" data-testid={`match-${m.fixture_id}`}>
                <div className="ss-match-left">
                  <div className="ss-time-col">
                    {isLive && <span className="ss-live-tag">CANLI</span>}
                    <span className="ss-elapsed">{fmtTime(m)}</span>
                    {m.home_goals != null && <span className="ss-score-inline">{m.home_goals} - {m.away_goals}</span>}
                  </div>
                  <div className="ss-teams-col">
                    <div className="ss-team-line">
                      {m.home_logo && <img src={m.home_logo} alt="" className="ss-team-logo" />}
                      <span className={m.home_goals != null && m.home_goals > (m.away_goals||0) ? 'ss-team-bold' : 'ss-team-name'}>{m.home_team}</span>
                    </div>
                    <div className="ss-team-line">
                      {m.away_logo && <img src={m.away_logo} alt="" className="ss-team-logo" />}
                      <span className={m.home_goals != null && (m.away_goals||0) > m.home_goals ? 'ss-team-bold' : 'ss-team-name'}>{m.away_team}</span>
                    </div>
                  </div>
                </div>
                <div className="ss-odds-row">
                  <div className="ss-odds-grp ss-grp-1x2">
                    <OddBtn fid={m.fixture_id} m={m} league={league} market="1X2" value="1" odd={x.home} label="1" />
                    <OddBtn fid={m.fixture_id} m={m} league={league} market="1X2" value="X" odd={x.draw} label="X" />
                    <OddBtn fid={m.fixture_id} m={m} league={league} market="1X2" value="2" odd={x.away} label="2" />
                  </div>
                  <div className="ss-odds-grp ss-grp-ou">
                    <OddBtn fid={m.fixture_id} m={m} league={league} market="OU" value="UST" odd={ou.over} label="U" />
                    <OddBtn fid={m.fixture_id} m={m} league={league} market="OU" value="ALT" odd={ou.under} label="A" />
                  </div>
                  <div className="ss-odds-grp ss-grp-btts">
                    <OddBtn fid={m.fixture_id} m={m} league={league} market="BTTS" value="Evet" odd={bt.yes} label="E" />
                    <OddBtn fid={m.fixture_id} m={m} league={league} market="BTTS" value="Hayir" odd={bt.no} label="H" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
