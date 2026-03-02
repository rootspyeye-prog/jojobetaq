import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Footer from './Footer';

const API = process.env.REACT_APP_BACKEND_URL;

const securityQuestions = [
  'İlk evcil hayvanınızın adı nedir?',
  'Annenizin kızlık soyadı nedir?',
  'İlk okulunuzun adı nedir?',
  'En sevdiğiniz film nedir?',
  'Doğduğunuz şehir neresidir?',
];

const countries = ['Turkey','Germany','United Kingdom','France','Netherlands','Belgium','Austria','Switzerland','Sweden','Norway','Denmark','Italy','Spain','USA','Canada'];

const formatPhone = (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 10);
  let formatted = '';
  if (digits.length > 0) formatted += digits.slice(0, 3);
  if (digits.length > 3) formatted += ' ' + digits.slice(3, 6);
  if (digits.length > 6) formatted += ' ' + digits.slice(6, 8);
  if (digits.length > 8) formatted += ' ' + digits.slice(8, 10);
  return formatted;
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);

  const [form, setForm] = useState({
    email: '', username: '', password: '', password2: '', birth_date: '',
    first_name: '', last_name: '', street_address: '', city: '', country: 'Turkey',
    phone: '', security_question: '', security_answer: ''
  });

  const set = (key, val) => setForm(p => ({ ...p, [key]: val }));

  const next = () => {
    setError('');
    if (step === 1) {
      if (!form.email || !form.username || !form.password || !form.password2 || !form.birth_date) { setError('Lütfen tüm alanları doldurun'); return; }
      if (form.password !== form.password2) { setError('Şifreler eşleşmiyor'); return; }
      if (form.password.length < 4) { setError('Şifre en az 4 karakter olmalı'); return; }
      setStep(2);
    } else if (step === 2) {
      if (!form.first_name || !form.last_name || !form.street_address || !form.city) { setError('Lütfen tüm alanları doldurun'); return; }
      setStep(3);
    }
  };

  const handleSubmit = async () => {
    setError('');
    const rawPhone = form.phone.replace(/\D/g, '');
    if (rawPhone.length !== 10) { setError('Telefon numarası 10 haneli olmalıdır'); return; }
    if (!form.security_question || !form.security_answer) { setError('Lütfen tüm alanları doldurun'); return; }
    setLoading(true);
    try {
      const { password2, first_name, last_name, country, ...rest } = form;
      const data = {
        ...rest,
        full_name: `${first_name} ${last_name}`,
        phone: `+90${rawPhone}`,
        street_address: `${form.street_address}`,
        city: `${form.city}, ${country}`,
      };
      await register(data);
      navigate('/');
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  const EyeIcon = ({ show, onClick }) => (
    <button type="button" onClick={onClick} style={{ position:'absolute', right:'12px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', padding:'4px' }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2">
        {show ? (<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>) : (<><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>)}
      </svg>
    </button>
  );

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', background:'#f5f5f5' }}>
      {/* Header */}
      <header style={{ background:'#0e1f04' }}>
        <div style={{ display:'flex', alignItems:'center', padding:'10px 24px', minHeight:'48px' }}>
          <a href="/" style={{ display:'flex', alignItems:'center' }}>
            <img src="/assets/img/jojobet-logo.png" alt="JOJOBET" style={{ height:'36px', objectFit:'contain' }} />
          </a>
          <div style={{ display:'flex', alignItems:'center', gap:'8px', marginLeft:'auto' }}>
            <span style={{ background:'#ffcd36', color:'#0e1f04', borderRadius:'4px', padding:'8px 18px', fontSize:'13px', fontWeight:700, fontFamily:"'Fira Sans', sans-serif" }}>KAYIT OL</span>
            <button onClick={() => navigate('/')} style={{ background:'transparent', color:'#ffcd36', border:'1px solid #ffcd36', borderRadius:'4px', padding:'7px 18px', fontSize:'13px', fontWeight:700, cursor:'pointer', fontFamily:"'Fira Sans', sans-serif" }}>GİRİŞ</button>
          </div>
        </div>
        <nav style={{ display:'flex', alignItems:'center', padding:'0 24px', minHeight:'36px', borderTop:'1px solid rgba(255,255,255,0.08)', overflow:'hidden' }}>
          {['Özel Oranlar','Aviator','Bahis','Canlı Bahis','Canlı Oyunlar','Canlı Casino','Casino','Canlı Loto','Promosyonlar','Discount Talep Et','Turnuvalar'].map((item, i) => (
            <a key={i} href="#" style={{ padding:'8px 12px', color: i===2 ? '#ffcd36' : '#dad9e3', fontSize:'12px', fontFamily:"'Fira Sans', sans-serif", fontWeight: i===2 ? 700 : 500, textDecoration:'none', whiteSpace:'nowrap', borderBottom: '2px solid ' + (i===2 ? '#ffcd36' : 'transparent') }}>{item}</a>
          ))}
        </nav>
      </header>

      {/* Main */}
      <div style={{ flex:1, display:'flex', justifyContent:'center', padding:'40px 20px' }}>
        <div style={{ background:'#fff', borderRadius:'12px', maxWidth:'960px', width:'100%', display:'flex', overflow:'hidden', boxShadow:'0 2px 20px rgba(0,0,0,0.08)' }}>
          {/* Left - Form */}
          <div style={{ flex:1, padding:'40px 48px', minWidth:0 }}>
            {/* Step indicator */}
            <div style={{ display:'flex', alignItems:'center', justifyContent:'center', marginBottom:'32px' }}>
              {[1,2,3].map(s => (
                <React.Fragment key={s}>
                  <div style={{ width:'32px', height:'32px', borderRadius:'4px', display:'flex', alignItems:'center', justifyContent:'center',
                    background: step === s ? '#0e1f04' : step > s ? '#4caf50' : '#fff',
                    color: step === s ? '#fff' : step > s ? '#fff' : '#888',
                    border: step < s ? '1px solid #ccc' : 'none',
                    fontSize:'14px', fontWeight:700, fontFamily:"'Fira Sans', sans-serif", cursor: step > s ? 'pointer' : 'default'
                  }} onClick={() => step > s && setStep(s)} data-testid={`step-${s}`}>{s}</div>
                  {s < 3 && <div style={{ width:'40px', height:'2px', background: step > s ? '#4caf50' : '#ccc' }} />}
                </React.Fragment>
              ))}
            </div>

            {error && <div style={{ color:'#d32f2f', fontSize:'13px', marginBottom:'12px', padding:'8px 12px', background:'#ffeaea', borderRadius:'6px' }} data-testid="reg-error">{error}</div>}

            {/* Step 1 - Hesap Detayları */}
            {step === 1 && (
              <div>
                <h2 style={titleStyle}>Hesap Detayları</h2>
                <Field label="*Eposta:" value={form.email} onChange={v => set('email', v)} type="email" testId="reg-email" />
                <Field label="*Kullanıcı Adı" value={form.username} onChange={v => set('username', v)} testId="reg-username" />
                <div style={{ marginBottom:'18px' }}>
                  <label style={labelStyle}>*Şifre</label>
                  <div style={{ position:'relative' }}>
                    <input style={inputStyle} type={showPw ? 'text' : 'password'} value={form.password} onChange={e => set('password', e.target.value)} data-testid="reg-password" />
                    <EyeIcon show={showPw} onClick={() => setShowPw(!showPw)} />
                  </div>
                </div>
                <div style={{ marginBottom:'18px' }}>
                  <label style={labelStyle}>*Şifrenizi tekrar girin</label>
                  <div style={{ position:'relative' }}>
                    <input style={inputStyle} type={showPw2 ? 'text' : 'password'} value={form.password2} onChange={e => set('password2', e.target.value)} data-testid="reg-password2" />
                    <EyeIcon show={showPw2} onClick={() => setShowPw2(!showPw2)} />
                  </div>
                </div>
                <Field label="*Doğum Tarihi:" value={form.birth_date} onChange={v => set('birth_date', v)} type="date" testId="reg-birthdate" />
                <button style={nextBtnStyle} onClick={next} data-testid="step1-next">Sonraki*</button>
                <p style={{ fontSize:'12px', color:'#888', marginTop:'16px', lineHeight:1.5 }}>Kayıt ol butonuna basıldığında <a href="#" style={{ color:'#d4a017' }}>Kurallar &amp; Şartlar</a> tarafınızdan kabul edilmiş sayılacaktır</p>
              </div>
            )}

            {/* Step 2 - Kullanıcı Detayları */}
            {step === 2 && (
              <div>
                <h2 style={titleStyle}>Kullanıcı Detayları</h2>
                <div style={{ display:'flex', gap:'16px', marginBottom:'18px' }}>
                  <div style={{ flex:1 }}>
                    <label style={labelStyle}>*İsim</label>
                    <input style={inputStyle} value={form.first_name} onChange={e => set('first_name', e.target.value)} data-testid="reg-firstname" />
                  </div>
                  <div style={{ flex:1 }}>
                    <label style={labelStyle}>*Soyad</label>
                    <input style={inputStyle} value={form.last_name} onChange={e => set('last_name', e.target.value)} data-testid="reg-lastname" />
                  </div>
                </div>
                <Field label="*Sokak ve apartman numarası" value={form.street_address} onChange={v => set('street_address', v)} testId="reg-street" />
                <Field label="*Şehir" value={form.city} onChange={v => set('city', v)} testId="reg-city" />
                <div style={{ marginBottom:'18px' }}>
                  <label style={labelStyle}>*Ülke</label>
                  <select style={{ ...inputStyle, cursor:'pointer', appearance:'auto' }} value={form.country} onChange={e => set('country', e.target.value)} data-testid="reg-country">
                    {countries.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div style={{ display:'flex', gap:'12px' }}>
                  <button style={{ ...nextBtnStyle, background:'transparent', color:'#0e1f04', border:'2px solid #ddd' }} onClick={() => { setError(''); setStep(1); }}>Geri</button>
                  <button style={nextBtnStyle} onClick={next} data-testid="step2-next">Sonraki*</button>
                </div>
                <p style={{ fontSize:'12px', color:'#888', marginTop:'16px', lineHeight:1.5 }}>Kayıt ol butonuna basıldığında <a href="#" style={{ color:'#d4a017' }}>Kurallar &amp; Şartlar</a> tarafınızdan kabul edilmiş sayılacaktır</p>
              </div>
            )}

            {/* Step 3 - İletişim ve Güvenlik */}
            {step === 3 && (
              <div>
                <h2 style={titleStyle}>İletişim ve Güvenlik</h2>
                <div style={{ marginBottom:'18px' }}>
                  <label style={labelStyle}>*Telefon Numarası</label>
                  <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                    <div style={{ padding:'12px 14px', border:'1px solid #ccc', borderRadius:'4px', background:'#f9f9f9', fontSize:'14px', fontFamily:"'Fira Sans', sans-serif", color:'#333', whiteSpace:'nowrap', flexShrink:0 }}>+90</div>
                    <input style={{ ...inputStyle, flex:1 }} value={form.phone} onChange={e => set('phone', formatPhone(e.target.value))} placeholder="555 555 55 55" data-testid="reg-phone" maxLength={13} />
                  </div>
                </div>
                <div style={{ marginBottom:'18px' }}>
                  <label style={labelStyle}>*Güvenlik Sorusu</label>
                  <select style={{ ...inputStyle, cursor:'pointer', appearance:'auto' }} value={form.security_question} onChange={e => set('security_question', e.target.value)} data-testid="reg-secq">
                    <option value="">Bir güvenlik sorusu seçin</option>
                    {securityQuestions.map((q, i) => <option key={i} value={q}>{q}</option>)}
                  </select>
                </div>
                <Field label="*Güvenlik Cevabı" value={form.security_answer} onChange={v => set('security_answer', v)} testId="reg-seca" />
                <div style={{ display:'flex', gap:'12px' }}>
                  <button style={{ ...nextBtnStyle, background:'transparent', color:'#0e1f04', border:'2px solid #ddd' }} onClick={() => { setError(''); setStep(2); }}>Geri</button>
                  <button style={nextBtnStyle} onClick={handleSubmit} disabled={loading} data-testid="reg-submit">{loading ? 'Kayıt olunuyor...' : 'Kayıt Ol'}</button>
                </div>
              </div>
            )}
          </div>

          {/* Right - Image */}
          <div style={{ width:'400px', flexShrink:0, background:'#0e1f04', display:'flex', alignItems:'center', justifyContent:'center' }} className="register-image-side">
            <img src="/assets/img/mike-tyson-register.webp" alt="JOJOBET" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', testId, placeholder }) {
  return (
    <div style={{ marginBottom:'18px' }}>
      <label style={labelStyle}>{label}</label>
      <input style={inputStyle} type={type} value={value} onChange={e => onChange(e.target.value)} data-testid={testId} placeholder={placeholder || ''} />
    </div>
  );
}

const titleStyle = { fontSize:'20px', fontWeight:700, color:'#0e1f04', marginBottom:'24px', fontFamily:"'Fira Sans', sans-serif" };
const labelStyle = { display:'block', fontSize:'13px', color:'#333', marginBottom:'6px', fontFamily:"'Fira Sans', sans-serif", fontWeight:500 };
const inputStyle = { width:'100%', padding:'12px 14px', border:'1px solid #ccc', borderRadius:'4px', fontSize:'14px', fontFamily:"'Fira Sans', sans-serif", outline:'none', boxSizing:'border-box', background:'#fff', color:'#333' };
const nextBtnStyle = { width:'100%', padding:'14px', background:'#d4a017', color:'#0e1f04', border:'none', borderRadius:'4px', fontSize:'16px', fontWeight:700, cursor:'pointer', fontFamily:"'Fira Sans', sans-serif", flex:1 };
