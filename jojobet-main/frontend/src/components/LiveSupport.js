import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';

const API = process.env.REACT_APP_BACKEND_URL;
const WS_URL = API.replace('https://', 'wss://').replace('http://', 'ws://');

const agents = [
  { name: 'Begüm', avatar: '/assets/img/jojobet-logo.png' },
  { name: 'Ahmet', avatar: '/assets/img/jojobet-logo.png' },
];

const quickLinks = [
  { name: 'Discount Talep Et', href: '#' },
  { name: 'Güncel Giriş', href: '#' },
  { name: 'Turnuvalar', href: '#' },
  { name: 'Telegram Kanalımız', href: '#' },
];

export default function LiveSupport() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('home'); // 'home' | 'preChat' | 'chat'
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [connected, setConnected] = useState(false);
  const [preChatForm, setPreChatForm] = useState({ name: '', username: '', reason: '' });
  const [assignedAgent, setAssignedAgent] = useState(null);
  const wsRef = useRef(null);
  const messagesEndRef = useRef(null);
  const seenIds = useRef(new Set());

  const reconnectTimer = useRef(null);
  const reconnectAttempts = useRef(0);

  useEffect(() => {
    if (user) {
      setPreChatForm(p => ({ ...p, name: user.full_name || '', username: user.username || '' }));
    }
  }, [user]);

  const connectWs = () => {
    if (!user) return;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;
    if (wsRef.current) { try { wsRef.current.close(); } catch(e) {} }

    const ws = new WebSocket(`${WS_URL}/api/ws/chat/${user.id}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      reconnectAttempts.current = 0;
    };

    ws.onclose = () => {
      setConnected(false);
      // Auto-reconnect if chat view is active
      if (view === 'chat' || reconnectAttempts.current < 5) {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 10000);
        reconnectAttempts.current++;
        reconnectTimer.current = setTimeout(connectWs, delay);
      }
    };

    ws.onerror = () => {
      // Will trigger onclose
    };

    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id && !seenIds.current.has(msg.id)) {
        seenIds.current.add(msg.id);
        setMessages(prev => [...prev, msg]);
      }
    };
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = () => {
    if (!input.trim() || !wsRef.current || wsRef.current.readyState !== 1) return;
    wsRef.current.send(JSON.stringify({ content: input.trim() }));
    setInput('');
  };

  const startChat = () => {
    if (!preChatForm.name || !preChatForm.username || !preChatForm.reason) return;
    const agent = agents[Math.floor(Math.random() * agents.length)];
    setAssignedAgent(agent);
    connectWs();
    setView('chat');
    // Send initial reason as first message
    setTimeout(() => {
      if (wsRef.current && wsRef.current.readyState === 1) {
        wsRef.current.send(JSON.stringify({ content: `[Konu: ${preChatForm.reason}] Merhaba, yardım rica ediyorum.` }));
      }
    }, 1000);
  };

  const closeChat = () => {
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    reconnectAttempts.current = 0;
    if (wsRef.current) wsRef.current.close();
    setView('home');
    setMessages([]);
    seenIds.current.clear();
    setConnected(false);
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={s.fab} data-testid="live-support-btn">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="#0e1f04"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/><path d="M7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"/></svg>
      </button>
    );
  }

  return (
    <div style={s.chatBox} data-testid="live-support-chat">
      {/* Header */}
      <div style={s.header}>
        <span style={s.headerTitle}>Jojobet 7/24 Canlı Destek</span>
        <button style={s.closeBtn} onClick={() => { closeChat(); setOpen(false); }} data-testid="chat-close">&times;</button>
      </div>

      {/* HOME VIEW */}
      {view === 'home' && (
        <div style={s.homeBody}>
          {/* Agent card */}
          <div style={s.agentCard}>
            <div style={s.agentInfo}>
              <img src="/assets/img/jojobet-logo.png" alt="" style={s.agentAvatar} />
              <div>
                <div style={s.agentName}>Begüm</div>
                <div style={s.agentMsg}>Telegram kanalımızı takip ederek adres değişikliklerinden anında haberdar olabileceğinizi biliyor...</div>
              </div>
            </div>
            <button style={s.startChatBtn} onClick={() => user ? setView('preChat') : alert('Lütfen önce giriş yapın')} data-testid="start-chat-btn">
              Hadi sohbet edelim <span style={{marginLeft:'4px'}}>&#9654;</span>
            </button>
          </div>

          {/* Quick links */}
          {quickLinks.map((link, i) => (
            <a key={i} href={link.href} style={s.quickLink}>
              <span>{link.name}</span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#888"><circle cx="12" cy="12" r="10" fill="#ddd"/><path d="M10 8l4 4-4 4" stroke="#666" strokeWidth="2" fill="none"/></svg>
            </a>
          ))}

          {/* Bottom nav */}
          <div style={s.bottomNav}>
            <button style={s.bottomNavItem} onClick={() => setView('home')}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#333"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
              <span>Ana Sayfa</span>
            </button>
            <button style={s.bottomNavItem} onClick={() => user ? setView('preChat') : alert('Lütfen önce giriş yapın')}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#333"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/></svg>
              <span>Sohbet</span>
            </button>
          </div>
        </div>
      )}

      {/* PRE-CHAT FORM */}
      {view === 'preChat' && (
        <div style={s.preChatBody}>
          <h3 style={s.preChatTitle}>Sohbete Başla</h3>
          <p style={s.preChatDesc}>Lütfen bilgilerinizi girin</p>
          <div style={s.formGroup}>
            <label style={s.formLabel}>Ad Soyad</label>
            <input style={s.formInput} value={preChatForm.name} onChange={e => setPreChatForm(p => ({...p, name: e.target.value}))} data-testid="prechat-name" />
          </div>
          <div style={s.formGroup}>
            <label style={s.formLabel}>Kullanıcı Adı</label>
            <input style={s.formInput} value={preChatForm.username} onChange={e => setPreChatForm(p => ({...p, username: e.target.value}))} data-testid="prechat-username" />
          </div>
          <div style={s.formGroup}>
            <label style={s.formLabel}>Konu / Neden</label>
            <select style={s.formInput} value={preChatForm.reason} onChange={e => setPreChatForm(p => ({...p, reason: e.target.value}))} data-testid="prechat-reason">
              <option value="">Seçiniz...</option>
              <option value="Para Yatırma">Para Yatırma</option>
              <option value="Para Çekme">Para Çekme</option>
              <option value="Bonus">Bonus</option>
              <option value="Hesap Sorunu">Hesap Sorunu</option>
              <option value="Teknik Destek">Teknik Destek</option>
              <option value="Diğer">Diğer</option>
            </select>
          </div>
          <button style={s.startChatBtn} onClick={startChat} data-testid="prechat-start">Sohbete Başla &#9654;</button>
          <button style={s.backBtn} onClick={() => setView('home')}>Geri</button>
        </div>
      )}

      {/* CHAT VIEW */}
      {view === 'chat' && (
        <>
          {/* Agent header */}
          <div style={s.chatAgent}>
            <img src={assignedAgent?.avatar} alt="" style={{ width:'32px', height:'32px', borderRadius:'50%', objectFit:'contain', background:'#0e1f04', padding:'2px' }} />
            <div>
              <div style={{ fontSize:'13px', fontWeight:700, color:'#333' }}>{assignedAgent?.name}</div>
              <div style={{ fontSize:'11px', color: connected ? '#4caf50' : '#999' }}>{connected ? 'Çevrimiçi' : 'Bağlanıyor...'}</div>
            </div>
          </div>
          <div style={s.chatMessages}>
            {messages.length === 0 && <div style={s.emptyMsg}>Merhaba! Size nasıl yardımcı olabiliriz?</div>}
            {messages.map((msg, i) => (
              <div key={msg.id || i} style={{ display:'flex', flexDirection: msg.sender === 'user' ? 'row-reverse' : 'row', alignItems:'flex-end', gap:'6px', marginBottom:'8px' }}>
                {msg.sender !== 'user' && <img src={assignedAgent?.avatar} alt="" style={{ width:'28px', height:'28px', borderRadius:'50%', objectFit:'contain', background:'#0e1f04', padding:'2px', flexShrink:0 }} />}
                <div style={{
                  maxWidth:'75%', padding:'10px 14px', borderRadius: msg.sender === 'user' ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                  background: msg.sender === 'user' ? '#0e1f04' : '#f0f0f0',
                  color: msg.sender === 'user' ? '#fff' : '#333',
                }}>
                  <div style={{ fontSize:'13px', lineHeight:1.4, wordBreak:'break-word' }}>{msg.content}</div>
                  <div style={{ fontSize:'10px', color: msg.sender === 'user' ? 'rgba(255,255,255,0.5)' : '#999', textAlign:'right', marginTop:'2px' }}>
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('tr-TR', {hour:'2-digit',minute:'2-digit'}) : ''}
                  </div>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div style={s.chatInputRow}>
            <input style={s.chatInput} value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder="Mesajınızı yazın..." data-testid="chat-input" />
            <button style={s.sendBtn} onClick={send} data-testid="chat-send">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#0e1f04"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const s = {
  fab: { position:'fixed', bottom:'80px', right:'20px', width:'56px', height:'56px', borderRadius:'50%', background:'#ffcd36', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 4px 16px rgba(0,0,0,0.3)', zIndex:9990 },
  chatBox: { position:'fixed', bottom:'80px', right:'20px', width:'380px', maxWidth:'calc(100vw - 32px)', height:'560px', maxHeight:'calc(100vh - 120px)', background:'#faf8f0', borderRadius:'16px', display:'flex', flexDirection:'column', zIndex:9990, boxShadow:'0 8px 40px rgba(0,0,0,0.25)', overflow:'hidden' },
  header: { background:'linear-gradient(135deg, #d4a017, #f5c842)', padding:'16px 20px', display:'flex', alignItems:'center', justifyContent:'space-between' },
  headerTitle: { color:'#0e1f04', fontWeight:800, fontSize:'17px', fontFamily:"'Fira Sans', sans-serif" },
  closeBtn: { background:'none', border:'none', color:'#0e1f04', fontSize:'24px', cursor:'pointer', fontWeight:700, padding:0 },
  homeBody: { flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:'8px' },
  agentCard: { background:'#fff', borderRadius:'12px', padding:'16px', boxShadow:'0 1px 4px rgba(0,0,0,0.08)' },
  agentInfo: { display:'flex', gap:'12px', alignItems:'flex-start', marginBottom:'12px' },
  agentAvatar: { width:'40px', height:'40px', borderRadius:'50%', objectFit:'contain', background:'#0e1f04', padding:'4px', flexShrink:0 },
  agentName: { fontSize:'14px', fontWeight:700, color:'#333', fontFamily:"'Fira Sans', sans-serif" },
  agentMsg: { fontSize:'12px', color:'#666', lineHeight:1.4, marginTop:'4px' },
  startChatBtn: { width:'100%', padding:'12px', background:'#ffcd36', color:'#0e1f04', border:'none', borderRadius:'8px', fontSize:'15px', fontWeight:700, cursor:'pointer', fontFamily:"'Fira Sans', sans-serif", textAlign:'center' },
  quickLink: { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 16px', background:'#fff', borderRadius:'10px', textDecoration:'none', color:'#333', fontSize:'14px', fontWeight:500, fontFamily:"'Fira Sans', sans-serif" },
  bottomNav: { display:'flex', borderTop:'1px solid #e0e0e0', background:'#f5f0e0', marginTop:'auto', flexShrink:0 },
  bottomNavItem: { flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:'4px', padding:'10px', background:'none', border:'none', cursor:'pointer', fontSize:'12px', color:'#333', fontFamily:"'Fira Sans', sans-serif" },
  preChatBody: { flex:1, overflow:'auto', padding:'24px' },
  preChatTitle: { fontSize:'18px', fontWeight:700, color:'#0e1f04', fontFamily:"'Fira Sans', sans-serif", marginBottom:'4px' },
  preChatDesc: { fontSize:'13px', color:'#666', marginBottom:'20px' },
  formGroup: { marginBottom:'14px' },
  formLabel: { display:'block', fontSize:'12px', color:'#555', marginBottom:'4px', fontWeight:600, fontFamily:"'Fira Sans', sans-serif" },
  formInput: { width:'100%', padding:'10px 12px', border:'1px solid #ddd', borderRadius:'8px', fontSize:'14px', outline:'none', boxSizing:'border-box', fontFamily:"'Fira Sans', sans-serif", background:'#fff', color:'#333' },
  backBtn: { width:'100%', padding:'10px', background:'transparent', color:'#888', border:'1px solid #ddd', borderRadius:'8px', fontSize:'13px', cursor:'pointer', fontFamily:"'Fira Sans', sans-serif", marginTop:'8px', textAlign:'center' },
  chatAgent: { display:'flex', alignItems:'center', gap:'10px', padding:'10px 16px', borderBottom:'1px solid #e8e8e8', background:'#fff' },
  chatMessages: { flex:1, overflow:'auto', padding:'12px 16px', display:'flex', flexDirection:'column' },
  emptyMsg: { color:'#999', fontSize:'13px', textAlign:'center', padding:'30px 10px' },
  chatInputRow: { display:'flex', padding:'10px 12px', gap:'8px', borderTop:'1px solid #e8e8e8', background:'#fff' },
  chatInput: { flex:1, padding:'10px 14px', background:'#f5f5f5', border:'1px solid #e0e0e0', borderRadius:'20px', color:'#333', fontSize:'13px', outline:'none', fontFamily:"'Fira Sans', sans-serif" },
  sendBtn: { width:'40px', height:'40px', borderRadius:'50%', background:'#ffcd36', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
};
