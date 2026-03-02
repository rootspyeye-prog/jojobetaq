import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Footer from './Footer';

const API = process.env.REACT_APP_BACKEND_URL;

export default function WalletPage() {
  const { user, token, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'withdraw' ? 'withdraw' : 'deposit';
  const [tab, setTab] = useState(initialTab);
  const [methods, setMethods] = useState([]);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [methodDetail, setMethodDetail] = useState(null);
  const [balance, setBalance] = useState(0);
  const [view, setView] = useState('list');
  const [amount, setAmount] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [withdrawIban, setWithdrawIban] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [depositResult, setDepositResult] = useState(null);
  const [copied, setCopied] = useState('');
  const [showSplash, setShowSplash] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user || !token) { navigate('/'); return; }
    fetchData();
    checkNotifications();
    const iv = setInterval(checkNotifications, 5000);
    return () => clearInterval(iv);
  }, [user, token, authLoading]);

  const fetchData = async () => {
    const [mRes, bRes] = await Promise.all([
      fetch(`${API}/api/payment-methods`).then(r => r.json()),
      fetch(`${API}/api/wallet/balance`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
    ]);
    setMethods(mRes.methods || []);
    setBalance(bRes.balance || 0);
  };

  const checkNotifications = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API}/api/wallet/notifications`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.notifications?.length > 0) {
        const n = data.notifications[0];
        setShowNotif(n);
        // Play notification sound
        playNotifSound();
        // Mark as read
        await fetch(`${API}/api/wallet/notifications/mark-read`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
        fetchData();
        setTimeout(() => setShowNotif(null), 6000);
      }
    } catch (e) {}
  };

  const playNotifSound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      // Pleasant chime sound
      const playTone = (freq, start, dur) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.3, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + dur);
      };
      playTone(523, 0, 0.15);
      playTone(659, 0.12, 0.15);
      playTone(784, 0.24, 0.3);
    } catch (e) {}
  };

  const selectMethod = async (m) => {
    if (m.category === 'Kredi Karti') return;
    setShowSplash(true);
    setTimeout(async () => {
      setSelectedMethod(m);
      setView('form');
      setMsg(''); setError(''); setDepositResult(null); setAmount(''); setReceiptNote('');
      const res = await fetch(`${API}/api/payment-methods/${m.id}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setMethodDetail(data.method || m);
      setShowSplash(false);
    }, 1500);
  };

  const goBack = () => { setView('list'); setSelectedMethod(null); setMethodDetail(null); setMsg(''); setError(''); setDepositResult(null); };

  const handleDeposit = async () => {
    if (!amount || parseFloat(amount) <= 0) { setError('Lutfen tutar girin'); return; }
    setError(''); setMsg('');
    try {
      const data = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${API}/api/wallet/deposit`);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.onload = () => {
          const d = JSON.parse(xhr.responseText);
          if (xhr.status >= 400) reject(new Error(d.detail || 'Hata'));
          else resolve(d);
        };
        xhr.onerror = () => reject(new Error('Baglanti hatasi'));
        xhr.send(JSON.stringify({ amount: parseFloat(amount), method_id: selectedMethod.id, receipt_note: receiptNote }));
      });
      setDepositResult(data);
      setView('done');
    } catch (err) { setError(err.message); }
  };

  const handleWithdraw = async () => {
    if (!amount || parseFloat(amount) <= 0) { setError('Lutfen tutar girin'); return; }
    if (!selectedMethod) { setError('Lutfen bir cekim yontemi secin'); return; }
    if (!withdrawIban && selectedMethod.category !== 'Kripto') { setError('Lutfen IBAN girin'); return; }
    setError(''); setMsg('');
    try {
      const data = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${API}/api/wallet/withdraw`);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.onload = () => {
          const d = JSON.parse(xhr.responseText);
          if (xhr.status >= 400) reject(new Error(d.detail || 'Hata'));
          else resolve(d);
        };
        xhr.onerror = () => reject(new Error('Baglanti hatasi'));
        xhr.send(JSON.stringify({ amount: parseFloat(amount), method_id: selectedMethod.id, iban: withdrawIban, note: receiptNote }));
      });
      setMsg('Para cekme talebi olusturuldu!');
      setAmount(''); setWithdrawIban(''); setReceiptNote('');
      setView('list'); setSelectedMethod(null);
      fetchData();
    } catch (err) { setError(err.message); }
  };

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(''), 2000);
  };

  if (authLoading) return <div style={S.loadWrap}><div style={{ color: '#ffcd36', fontSize: '16px' }}>Yukleniyor...</div></div>;
  if (!user) return null;

  return (
    <div style={S.page}>
      {/* Notification toast */}
      {showNotif && (
        <div style={S.notifToast} data-testid="notif-toast">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: showNotif.status === 'approved' ? '#4caf50' : '#ff4444', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff"><path d={showNotif.status === 'approved' ? 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z' : 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'} /></svg>
            </div>
            <div>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: '14px' }}>
                {showNotif.status === 'approved' ? 'Isleminiz Onaylandi!' : 'Isleminiz Reddedildi'}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px' }}>
                {Math.abs(showNotif.amount).toFixed(2)} TL - {showNotif.method_name || showNotif.type}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading splash - spinning golden ring + logo */}
      {showSplash && (
        <div style={S.splash}>
          <style>{`
            @keyframes spinRing{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}
            @keyframes glowPulse{0%,100%{box-shadow:0 0 40px 10px rgba(255,205,54,0.3),0 0 80px 20px rgba(255,205,54,0.15),inset 0 0 30px 5px rgba(255,205,54,0.1)}50%{box-shadow:0 0 60px 15px rgba(255,205,54,0.5),0 0 120px 30px rgba(255,205,54,0.2),inset 0 0 40px 10px rgba(255,205,54,0.15)}}
          `}</style>
          <div style={{ position: 'relative', width: '160px', height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {/* Spinning ring */}
            <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '3px solid transparent', borderTopColor: '#ffcd36', borderRightColor: 'rgba(255,205,54,0.4)', animation: 'spinRing 1.2s linear infinite' }} />
            <div style={{ position: 'absolute', inset: '8px', borderRadius: '50%', border: '2px solid transparent', borderBottomColor: '#ffcd36', borderLeftColor: 'rgba(255,205,54,0.3)', animation: 'spinRing 1.8s linear infinite reverse' }} />
            {/* Glow circle */}
            <div style={{ width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, #0e1f04 40%, rgba(14,31,4,0.8) 70%, transparent 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'glowPulse 2s ease-in-out infinite' }}>
              <img src="/assets/img/jojobet-logo.png" alt="" style={{ height: '36px', objectFit: 'contain' }} />
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header style={S.header}>
        <a href="/" style={{ display: 'flex', alignItems: 'center' }}>
          <img src="/assets/img/jojobet-logo.png" alt="JOJOBET" style={{ height: '32px', objectFit: 'contain' }} />
        </a>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto' }}>
          <a href="/cuzdan" style={S.walletBtnH} data-testid="wallet-header-btn">
            <span style={S.walletTextH}>{Math.floor(balance)} &#8378;</span>
            <span style={S.walletPlusH}>+</span>
          </a>
          <a href="/profil" style={S.profileBtnH} data-testid="profile-header-btn">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#ffcd36"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
          </a>
        </div>
      </header>

      {/* Tabs */}
      <div style={S.tabBar}>
        <button onClick={() => { setTab('deposit'); goBack(); }} style={{...S.tabBtn, ...(tab === 'deposit' ? S.tabActive : {})}} data-testid="wallet-tab-deposit">Para Yatir</button>
        <button onClick={() => { setTab('withdraw'); goBack(); }} style={{...S.tabBtn, ...(tab === 'withdraw' ? S.tabActive : {})}} data-testid="wallet-tab-withdraw">Para Cekme</button>
      </div>

      {/* Content */}
      <div style={S.content}>
        {tab === 'deposit' ? (
          view === 'list' ? <MethodList methods={methods} onSelect={selectMethod} /> :
          view === 'form' && methodDetail ? <DepositForm method={methodDetail} amount={amount} setAmount={setAmount} receiptNote={receiptNote} setReceiptNote={setReceiptNote} error={error} onSubmit={handleDeposit} onBack={goBack} copyText={copyText} copied={copied} /> :
          view === 'done' && depositResult ? <DepositDone result={depositResult} method={methodDetail} onBack={goBack} onConfirm={() => setView('confirmed')} copyText={copyText} copied={copied} token={token} /> :
          view === 'confirmed' ? <ConfirmedPage onBack={goBack} /> : null
        ) : (
          view === 'list' ? <WithdrawMethodList methods={methods} onSelect={(m) => { setSelectedMethod(m); setView('form'); setMsg(''); setError(''); setAmount(''); setWithdrawIban(''); setReceiptNote(''); }} /> :
          <WithdrawForm method={selectedMethod} balance={balance} amount={amount} setAmount={setAmount} withdrawIban={withdrawIban} setWithdrawIban={setWithdrawIban} receiptNote={receiptNote} setReceiptNote={setReceiptNote} error={error} msg={msg} onSubmit={handleWithdraw} onBack={() => { setView('list'); setSelectedMethod(null); }} />
        )}
      </div>
      <Footer />
    </div>
  );
}

function MethodList({ methods, onSelect }) {
  return (
    <div style={{ padding: '16px' }}>
      <h2 style={S.sectionTitle}>ODEME YONTEMLERINI SECIN</h2>
      <div style={S.grid}>
        {methods.map(m => {
          const disabled = m.category === 'Kredi Karti';
          return (
            <div key={m.id} onClick={() => onSelect(m)} style={{...S.card, ...(disabled ? S.cardDisabled : {})}} data-testid={`method-${m.id}`}>
              {m.logo_url ? <img src={m.logo_url} alt="" style={S.cardLogo} /> : <div style={S.cardLogoFB}>{m.name[0]}</div>}
              <div style={{ display: 'flex', gap: '4px', marginBottom: '4px', flexWrap: 'wrap' }}>
                <span style={{...S.badge, background: disabled ? '#666' : badgeColor(m.category)}}>{m.category}</span>
                {disabled && <span style={{...S.badge, background: '#ff4444'}}>KAPALI</span>}
              </div>
              <div style={S.cardName}>{m.name}</div>
              <div style={S.cardType}>{m.method_type}</div>
              <div style={S.cardLimits}>Min: {m.min_amount?.toLocaleString('tr-TR')} / Maks: {m.max_amount?.toLocaleString('tr-TR')} TL</div>
              {!disabled && <div style={S.cardAction}>Aninda para yatirma</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WithdrawMethodList({ methods, onSelect }) {
  const withdrawMethods = methods.filter(m => m.category !== 'Kredi Karti');
  return (
    <div style={{ padding: '16px' }}>
      <h2 style={S.sectionTitle}>CEKIM YONTEMI SECIN</h2>
      <p style={{ color: '#888', fontSize: '12px', marginBottom: '16px' }}>Cekim yapmak istediginiz yontemi secin</p>
      <div style={S.grid}>
        {withdrawMethods.map(m => (
          <div key={m.id} onClick={() => onSelect(m)} style={S.card} data-testid={`withdraw-method-${m.id}`}>
            {m.logo_url ? <img src={m.logo_url} alt="" style={S.cardLogo} /> : <div style={S.cardLogoFB}>{m.name[0]}</div>}
            <span style={{...S.badge, background: badgeColor(m.category), marginBottom: '4px'}}>{m.category}</span>
            <div style={S.cardName}>{m.name}</div>
            <div style={S.cardType}>{m.method_type}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DepositForm({ method, amount, setAmount, receiptNote, setReceiptNote, error, onSubmit, onBack, copyText, copied }) {
  return (
    <div style={{ padding: '16px', maxWidth: '600px', margin: '0 auto' }}>
      <button onClick={onBack} style={S.backBtn} data-testid="back-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="#dad9e3"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        GERI DON
      </button>
      <div style={S.methodHeader}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {method.logo_url && <img src={method.logo_url} alt="" style={{ height: '36px', maxWidth: '120px', objectFit: 'contain' }} />}
          <div>
            <div style={{ fontWeight: 800, color: '#fff', fontSize: '18px' }}>{method.name}</div>
            <div style={{ color: '#ffcd36', fontSize: '12px' }}>Aninda para yatirma</div>
          </div>
        </div>
        <div style={{ color: '#aaa', fontSize: '11px', marginTop: '8px' }}>
          Min: {method.min_amount?.toLocaleString('tr-TR')} TL / Maks: {method.max_amount?.toLocaleString('tr-TR')} TL
        </div>
      </div>
      {method.description && (
        <div style={S.noticeBox}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="#555" style={{ flexShrink: 0 }}><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          <p style={{ color: '#555', fontSize: '13px', lineHeight: 1.5, margin: 0 }}>{method.description}</p>
        </div>
      )}
      <div style={{ marginBottom: '16px' }}>
        <label style={S.formLabel}>Yatirilacak Tutar (TL)</label>
        <input type="number" value={amount} onChange={e => setAmount(e.target.value)} style={S.formInput} placeholder="0.00" data-testid="deposit-amount" />
      </div>
      <button onClick={onSubmit} style={S.yellowBtn} data-testid="deposit-submit">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="#0e1f04" style={{ marginRight: '8px' }}><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
        PARA YATIR
      </button>
      {error && <div style={S.errorMsg}>{error}</div>}
    </div>
  );
}

function DepositDone({ result, method, onBack, onConfirm, copyText, copied, token }) {
  const [receiptFile, setReceiptFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const allowed = ['application/pdf', 'image/png', 'image/jpeg'];
    if (!allowed.includes(f.type)) { setUploadError('Sadece PDF, PNG ve JPEG dosyalari kabul edilir'); return; }
    if (f.size > 5 * 1024 * 1024) { setUploadError('Dosya boyutu 5MB\'dan buyuk olamaz'); return; }
    setUploadError('');
    setReceiptFile(f);
  };

  const handleConfirm = async () => {
    if (!receiptFile) { setUploadError('Lutfen dekont yukleyiniz! Dekontsuz odemeler siteye yansitilmaz.'); return; }
    setUploading(true); setUploadError('');
    try {
      // Upload file
      const formData = new FormData();
      formData.append('file', receiptFile);
      const uploadRes = await fetch(`${API}/api/wallet/upload-receipt`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: formData });
      if (!uploadRes.ok) { const d = await uploadRes.json(); throw new Error(d.detail || 'Dosya yuklenemedi'); }
      const uploadData = await uploadRes.json();
      // Update existing transaction with receipt info (no duplicate)
      const txId = result.transaction?.id;
      await fetch(`${API}/api/wallet/transactions/${txId}/receipt`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ receipt_file_id: uploadData.file_id, receipt_path: uploadData.storage_path, receipt_filename: uploadData.filename })
      });
      setUploadSuccess(true);
      setTimeout(() => onConfirm(), 1500);
    } catch (err) { setUploadError(err.message); }
    setUploading(false);
  };

  const isHavale = method && ['Havale', 'Papara', 'E-Cuzdan'].includes(method.category);
  const isKripto = method && method.category === 'Kripto';
  return (
    <div style={{ padding: '16px', maxWidth: '540px', margin: '0 auto' }}>
      <button onClick={onBack} style={S.backBtn} data-testid="done-back-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="#dad9e3"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        GERI DON
      </button>
      <div style={S.transferCard}>
        {/* Method logo + brand header */}
        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
          {method.logo_url && <img src={method.logo_url} alt="" style={{ height: '40px', maxWidth: '180px', objectFit: 'contain', marginBottom: '8px' }} />}
        </div>
        <div style={S.transferHeader}>
          {isHavale ? `${method.bank_name || method.name} - FAST ile Gonder` : `${method.name} - Transfer`}
        </div>
        {isHavale && (
          <>
            {method.account_name && (
              <div style={S.fieldBox}>
                <label style={S.fieldLabel}>Hesap Adi</label>
                <div style={S.fieldRow}>
                  <span style={S.fieldValue}>{method.account_name}</span>
                  <button onClick={() => copyText(method.account_name, 'account')} style={S.copyBtn} data-testid="copy-account">
                    {copied === 'account' ? <svg width="16" height="16" viewBox="0 0 24 24" fill="#4caf50"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg> :
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>}
                  </button>
                </div>
              </div>
            )}
            {method.iban && (
              <div style={S.fieldBox}>
                <label style={S.fieldLabel}>IBAN</label>
                <div style={S.fieldRow}>
                  <span style={{...S.fieldValue, fontFamily: 'monospace', letterSpacing: '0.5px', fontSize: '13px'}}>{method.iban}</span>
                  <button onClick={() => copyText(method.iban, 'iban')} style={S.copyBtn} data-testid="copy-iban">
                    {copied === 'iban' ? <svg width="16" height="16" viewBox="0 0 24 24" fill="#4caf50"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg> :
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>}
                  </button>
                </div>
              </div>
            )}
            <div style={S.fieldBox}>
              <label style={S.fieldLabel}>Havale/EFT Aciklama</label>
              <textarea style={S.textarea} readOnly value={`${result.transaction?.amount} TL - ${result.transaction?.id?.slice(0, 8)}`} />
            </div>
          </>
        )}
        {isKripto && method.wallet_address && (
          <div style={S.fieldBox}>
            <label style={S.fieldLabel}>Cuzdan Adresi</label>
            <div style={S.fieldRow}>
              <span style={{...S.fieldValue, fontFamily: 'monospace', fontSize: '11px', wordBreak: 'break-all'}}>{method.wallet_address}</span>
              <button onClick={() => copyText(method.wallet_address, 'wallet')} style={S.copyBtn} data-testid="copy-wallet">
                {copied === 'wallet' ? <svg width="16" height="16" viewBox="0 0 24 24" fill="#4caf50"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg> :
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>}
              </button>
            </div>
          </div>
        )}
        {/* DEKONT WARNING */}
        <div style={S.receiptWarning} data-testid="receipt-warning">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#ff9800" style={{flexShrink:0}}><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>
          <span>DEKONT YUKLENMEYEN ODEMELER SITEYE YANSITILMAYACAKTIR!</span>
        </div>
        {/* DEKONT UPLOAD */}
        <div style={S.fieldBox}>
          <label style={S.fieldLabel}>Dekont Yukle (Zorunlu) *</label>
          <div style={S.uploadArea} data-testid="receipt-upload-area">
            <input type="file" accept=".pdf,.png,.jpg,.jpeg,image/png,image/jpeg,application/pdf" onChange={handleFileChange} style={S.fileInput} id="receipt-file" data-testid="receipt-file-input" />
            <label htmlFor="receipt-file" style={S.uploadLabel}>
              {receiptFile ? (
                <div style={S.fileSelected}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#4caf50"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                  <span style={{color:'#4caf50',fontWeight:600}}>{receiptFile.name}</span>
                  <span style={{color:'#888',fontSize:'11px'}}>({(receiptFile.size / 1024).toFixed(0)} KB)</span>
                </div>
              ) : (
                <div style={S.uploadPlaceholder}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="#888"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
                  <span style={{color:'#888',fontSize:'13px'}}>PDF, PNG veya JPEG sec (max 5MB)</span>
                </div>
              )}
            </label>
          </div>
          {uploadError && <div style={{color:'#ff4444',fontSize:'12px',marginTop:'6px',fontWeight:600}}>{uploadError}</div>}
          {uploadSuccess && <div style={{color:'#4caf50',fontSize:'12px',marginTop:'6px',fontWeight:600}}>Dekont basariyla yuklendi!</div>}
        </div>
        <div style={S.warningBox}>Para transferi yapmadan <strong>ODEME YAPTIM</strong> butonuna tiklamayiniz !</div>
        <button style={{...S.purpleBtn, opacity: uploading ? 0.6 : 1}} data-testid="confirm-payment-btn" onClick={handleConfirm} disabled={uploading}>
          {uploading ? 'YUKLENIYOR...' : 'ODEME YAPTIM \u00BB'}
        </button>
        <div style={{ textAlign: 'center', color: '#999', fontSize: '11px', marginTop: '10px' }}>Islem ID: {result.transaction?.id?.slice(0, 8)}</div>
      </div>
    </div>
  );
}

function WithdrawForm({ method, balance, amount, setAmount, withdrawIban, setWithdrawIban, receiptNote, setReceiptNote, error, msg, onSubmit, onBack }) {
  const isKripto = method?.category === 'Kripto';
  return (
    <div style={{ padding: '16px', maxWidth: '500px', margin: '0 auto' }}>
      <button onClick={onBack} style={S.backBtn} data-testid="withdraw-back-btn">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="#dad9e3"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        GERI DON
      </button>
      <div style={S.methodHeader}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {method?.logo_url && <img src={method.logo_url} alt="" style={{ height: '36px', maxWidth: '120px', objectFit: 'contain' }} />}
          <div>
            <div style={{ fontWeight: 800, color: '#fff', fontSize: '18px' }}>{method?.name || 'Para Cekme'}</div>
            <div style={{ color: '#ffcd36', fontSize: '12px' }}>{method?.category}</div>
          </div>
        </div>
      </div>
      <div style={{ background: '#0d1a06', borderRadius: '12px', padding: '20px', border: '1px solid rgba(255,255,255,0.08)' }}>
        <p style={{ color: '#888', fontSize: '12px', marginBottom: '16px' }}>Bakiyeniz: <span style={{ color: '#ffcd36', fontWeight: 700 }}>{balance.toFixed(2)} TL</span></p>
        {msg && <div style={S.successMsg}>{msg}</div>}
        {error && <div style={S.errorMsg}>{error}</div>}
        <div style={{ marginBottom: '16px' }}>
          <label style={S.formLabel}>Cekilecek Tutar (TL)</label>
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)} style={S.formInput} placeholder="0.00" data-testid="withdraw-amount" />
        </div>
        <div style={{ marginBottom: '16px' }}>
          <label style={S.formLabel}>{isKripto ? 'Cuzdan Adresi' : 'IBAN'}</label>
          <input value={withdrawIban} onChange={e => setWithdrawIban(e.target.value)} style={S.formInput} placeholder={isKripto ? '0x...' : 'TR...'} data-testid="withdraw-iban" />
        </div>
        <div style={{ marginBottom: '16px' }}>
          <label style={S.formLabel}>Not (opsiyonel)</label>
          <input value={receiptNote} onChange={e => setReceiptNote(e.target.value)} style={S.formInput} placeholder="Aciklama..." data-testid="withdraw-note" />
        </div>
        <button onClick={onSubmit} style={S.yellowBtn} data-testid="withdraw-submit">PARA CEK</button>
      </div>
    </div>
  );
}

function ConfirmedPage({ onBack }) {
  return (
    <div style={{ padding: '24px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
      <style>{`
        @keyframes checkPop{0%{transform:scale(0);opacity:0}50%{transform:scale(1.2)}100%{transform:scale(1);opacity:1}}
        @keyframes fadeUp{from{transform:translateY(20px);opacity:0}to{transform:translateY(0);opacity:1}}
        @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
      `}</style>
      {/* Success icon */}
      <div style={{ width: '96px', height: '96px', borderRadius: '50%', background: 'linear-gradient(135deg, #1a3a0a, #2e5a1a)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid #ffcd36', animation: 'checkPop 0.5s ease-out', boxShadow: '0 0 40px rgba(255,205,54,0.2)' }}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="#ffcd36"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
      </div>
      {/* Text */}
      <div style={{ marginTop: '24px', textAlign: 'center', animation: 'fadeUp 0.5s ease-out 0.2s both' }}>
        <h2 style={{ color: '#ffcd36', fontSize: '22px', fontWeight: 800, marginBottom: '8px', fontFamily: "'Fira Sans', sans-serif" }}>Odeme Bildiriminiz Alindi!</h2>
        <p style={{ color: '#aaa', fontSize: '14px', lineHeight: 1.6, maxWidth: '380px', margin: '0 auto' }}>
          Odeme talebiniz basariyla olusturuldu. En kisa surede isleminiz kontrol edilecek ve hesabiniza yansitilacaktir.
        </p>
      </div>
      {/* Info card */}
      <div style={{ marginTop: '24px', background: '#0d1a06', border: '1px solid rgba(255,205,54,0.15)', borderRadius: '12px', padding: '16px 24px', maxWidth: '380px', width: '100%', animation: 'fadeUp 0.5s ease-out 0.4s both', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffcd36"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
          <span style={{ color: '#ffcd36', fontSize: '13px', fontWeight: 700 }}>Islem Durumu: Beklemede</span>
        </div>
        <p style={{ color: '#888', fontSize: '12px', lineHeight: 1.5, margin: 0 }}>
          Isleminiz admin tarafindan incelendikten sonra onaylanacak veya reddedilecektir. Sonuc bildirim olarak size iletilecektir.
        </p>
      </div>
      {/* Button */}
      <button onClick={onBack} style={{ marginTop: '28px', padding: '14px 48px', background: '#ffcd36', color: '#0e1f04', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: 800, cursor: 'pointer', fontFamily: "'Fira Sans', sans-serif", animation: 'fadeUp 0.5s ease-out 0.6s both' }} data-testid="confirmed-back-btn">
        CUZDAN SAYFASINA DON
      </button>
    </div>
  );
}

function badgeColor(c) {
  return { 'Kripto': '#e53935', 'Havale': '#43a047', 'Kredi Karti': '#1e88e5', 'E-Cuzdan': '#8e24aa', 'Papara': '#6a1b9a' }[c] || '#ff9800';
}

const S = {
  page: { minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#0a0f04', fontFamily: "'Fira Sans', sans-serif" },
  loadWrap: { minHeight: '100vh', background: '#0a0f04', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  header: { background: '#0e1f04', display: 'flex', alignItems: 'center', padding: '8px 16px', minHeight: '48px' },
  walletBtnH: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '6px 14px', background: '#ffcd36', borderRadius: '6px', textDecoration: 'none', gap: '6px', height: '36px', boxSizing: 'border-box' },
  walletTextH: { color: '#0e1f04', fontSize: '14px', fontWeight: 600, fontFamily: "'Fira Sans', sans-serif", whiteSpace: 'nowrap' },
  walletPlusH: { color: '#0e1f04', fontSize: '18px', fontWeight: 600, lineHeight: 1 },
  profileBtnH: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', border: '1px solid #ffcd36', borderRadius: '6px', textDecoration: 'none', flexShrink: 0 },
  tabBar: { display: 'flex', background: '#1a2e0a', borderBottom: '2px solid #ffcd36' },
  tabBtn: { flex: 1, padding: '14px', background: 'transparent', border: 'none', color: '#aaa', fontSize: '14px', fontWeight: 700, cursor: 'pointer', fontFamily: "'Fira Sans', sans-serif" },
  tabActive: { color: '#ffcd36', borderBottom: '3px solid #ffcd36', background: 'rgba(255,205,54,0.05)' },
  content: { flex: 1 },
  sectionTitle: { color: '#fff', fontSize: '15px', fontWeight: 700, marginBottom: '12px', letterSpacing: '0.5px' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '10px' },
  card: { background: '#0d1a06', borderRadius: '10px', padding: '14px', border: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer', transition: 'border-color 0.2s' },
  cardDisabled: { opacity: 0.5, cursor: 'not-allowed' },
  cardLogo: { height: '32px', maxWidth: '110px', objectFit: 'contain', marginBottom: '8px' },
  cardLogoFB: { width: '36px', height: '36px', borderRadius: '8px', background: '#ffcd36', color: '#0e1f04', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '16px', marginBottom: '8px' },
  badge: { color: '#fff', fontSize: '9px', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', display: 'inline-block' },
  cardName: { color: '#fff', fontSize: '13px', fontWeight: 700, marginBottom: '2px' },
  cardType: { color: '#aaa', fontSize: '11px', marginBottom: '4px' },
  cardLimits: { color: '#888', fontSize: '10px' },
  cardAction: { color: '#ffcd36', fontSize: '11px', fontWeight: 600, marginTop: '6px' },
  backBtn: { background: 'none', border: 'none', color: '#dad9e3', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', padding: '12px 0', fontFamily: "'Fira Sans', sans-serif" },
  methodHeader: { background: 'linear-gradient(135deg, #1a3a0a, #0d1a06)', borderRadius: '12px', padding: '18px', marginBottom: '16px', border: '1px solid rgba(255,205,54,0.15)' },
  noticeBox: { background: '#f5f5f5', borderRadius: '8px', padding: '14px', marginBottom: '16px', border: '1px solid #e0e0e0', display: 'flex', gap: '10px', alignItems: 'flex-start' },
  formLabel: { display: 'block', color: '#aaa', fontSize: '12px', marginBottom: '6px', fontWeight: 600 },
  formInput: { width: '100%', padding: '14px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', color: '#fff', fontSize: '16px', outline: 'none', boxSizing: 'border-box', fontFamily: "'Fira Sans', sans-serif" },
  yellowBtn: { width: '100%', padding: '16px', background: '#ffcd36', color: '#0e1f04', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 800, cursor: 'pointer', fontFamily: "'Fira Sans', sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: '8px' },
  successMsg: { color: '#4caf50', fontSize: '13px', padding: '10px', background: '#1a3a0a', borderRadius: '6px', marginBottom: '12px' },
  errorMsg: { color: '#ff4444', fontSize: '13px', padding: '10px', background: '#3a1a0a', borderRadius: '6px', marginTop: '12px' },
  transferCard: { background: '#fff', borderRadius: '12px', padding: '20px', marginTop: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.3)' },
  transferHeader: { background: '#f0f0f0', borderRadius: '8px', padding: '14px', textAlign: 'center', fontWeight: 800, color: '#333', fontSize: '15px', marginBottom: '16px' },
  fieldBox: { marginBottom: '14px' },
  fieldLabel: { display: 'block', color: '#888', fontSize: '11px', marginBottom: '4px', fontWeight: 600 },
  fieldRow: { display: 'flex', alignItems: 'center', border: '1px solid #ddd', borderRadius: '6px', padding: '12px', background: '#fff' },
  fieldValue: { flex: 1, color: '#333', fontSize: '14px' },
  copyBtn: { background: 'none', border: 'none', cursor: 'pointer', padding: '4px', flexShrink: 0 },
  textarea: { width: '100%', minHeight: '70px', padding: '12px', border: '1px solid #ddd', borderRadius: '6px', fontSize: '14px', color: '#333', resize: 'vertical', boxSizing: 'border-box', fontFamily: "'Fira Sans', sans-serif", outline: 'none' },
  warningBox: { background: '#2196f3', color: '#fff', borderRadius: '8px', padding: '14px', textAlign: 'center', fontSize: '13px', fontWeight: 600, marginBottom: '14px' },
  purpleBtn: { width: '100%', padding: '16px', background: '#6a1b9a', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 800, cursor: 'pointer', fontFamily: "'Fira Sans', sans-serif", textAlign: 'center' },
  notifToast: { position: 'fixed', top: '16px', right: '16px', background: 'linear-gradient(135deg, #1a3a0a, #0d1a06)', borderRadius: '12px', padding: '16px 20px', zIndex: 9999, border: '1px solid rgba(255,205,54,0.2)', boxShadow: '0 8px 32px rgba(0,0,0,0.5)', animation: 'slideInRight 0.3s ease', maxWidth: '340px' },
  splash: { position: 'fixed', inset: 0, background: '#0a0f04', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 9998 },
  receiptWarning: { display: 'flex', alignItems: 'center', gap: '10px', padding: '14px', background: '#fff3cd', border: '2px solid #ff9800', borderRadius: '8px', marginBottom: '14px', fontSize: '12px', fontWeight: 800, color: '#e65100', lineHeight: 1.4 },
  uploadArea: { position: 'relative', border: '2px dashed #ccc', borderRadius: '8px', overflow: 'hidden', transition: 'border-color 0.2s' },
  fileInput: { position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%', zIndex: 2 },
  uploadLabel: { display: 'block', cursor: 'pointer' },
  uploadPlaceholder: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '24px', textAlign: 'center' },
  fileSelected: { display: 'flex', alignItems: 'center', gap: '8px', padding: '14px 16px' },
};
