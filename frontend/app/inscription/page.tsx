'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { auth, pharmacies as pharmaciesApi } from '@/lib/api';

const CITIES: Record<string, { lat: string; lng: string }> = {
  'Antananarivo': { lat: '-18.9202', lng: '47.5203' },
  'Toamasina':    { lat: '-18.1445', lng: '49.3958' },
  'Antsirabe':    { lat: '-19.8659', lng: '47.0333' },
  'Fianarantsoa': { lat: '-21.4545', lng: '47.0875' },
  'Mahajanga':    { lat: '-15.7167', lng: '46.3167' },
  'Toliara':      { lat: '-23.3500', lng: '43.6667' },
  'Antsiranana':  { lat: '-12.2784', lng: '49.2917' },
};

const HOURS = ['07:00-19:00','07:30-18:30','08:00-20:00','07:00-21:00','08:00-18:00','24h/24'];

const STEPS = [
  { n: 1, label: 'Pharmacie',  icon: 'fa-hospital',        desc: 'Informations établissement' },
  { n: 2, label: 'Localisation', icon: 'fa-map-location-dot', desc: 'Adresse & coordonnées' },
  { n: 3, label: 'Compte',     icon: 'fa-user-shield',     desc: 'Identifiants accès' },
];

export default function PharmacyRegisterPage() {
  const router  = useRouter();
  const { refresh } = useAuth();
  const [step, setStep]     = useState(1);
  // background is photo-based, mousePos not needed

  // Step 1
  const [name,   setName]   = useState('');
  const [phone,  setPhone]  = useState('');
  const [hours,  setHours]  = useState('08:00-20:00');

  // Step 2
  const [city,   setCity]   = useState('Antananarivo');
  const [addr,   setAddr]   = useState('');
  const [lat,    setLat]    = useState('-18.9202');
  const [lng,    setLng]    = useState('47.5203');

  // Step 3
  const [firstName, setFirstName] = useState('');
  const [lastName,  setLastName]  = useState('');
  const [username,  setUsername]  = useState('');
  const [email,     setEmail]     = useState('');
  const [pwd,       setPwd]       = useState('');
  const [pwd2,      setPwd2]      = useState('');
  const [showPwd,   setShowPwd]   = useState(false);

  const [error,    setError]   = useState('');
  const [loading,  setLoading] = useState(false);
  const [success,  setSuccess] = useState(false);
  const [focused,  setFocused] = useState<string | null>(null);

  useEffect(() => {
    const c = CITIES[city];
    if (c) { setLat(c.lat); setLng(c.lng); }
  }, [city]);



  const pwdStrength = () => {
    let s = 0;
    if (pwd.length >= 8) s++;
    if (/[A-Z]/.test(pwd)) s++;
    if (/[0-9]/.test(pwd)) s++;
    if (/[^A-Za-z0-9]/.test(pwd)) s++;
    return s;
  };
  const strength = pwdStrength();
  const strengthColor = ['','#ef4444','#f59e0b','#10b981','#22b3c1'][strength] || '';
  const strengthLabel = ['','Faible','Moyen','Bon','Fort'][strength] || '';

  const next = () => {
    if (step === 1 && (!name.trim() || !phone.trim())) { setError('Nom et téléphone requis.'); return; }
    if (step === 2 && !addr.trim()) { setError('Adresse requise.'); return; }
    setError(''); setStep(s => s + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !pwd) { setError('Identifiant et mot de passe requis.'); return; }
    if (pwd !== pwd2) { setError('Les mots de passe ne correspondent pas.'); return; }
    if (pwd.length < 8) { setError('Mot de passe : 8 caractères minimum.'); return; }
    setLoading(true); setError('');
    try {
      await auth.register({ username, email, first_name: firstName, last_name: lastName, password: pwd, password2: pwd2, role: 'pharmacy' });
      await pharmaciesApi.register({ name, address: addr, city, phone, opening_hours: hours, latitude: parseFloat(lat) || -18.9202, longitude: parseFloat(lng) || 47.5203 });
      refresh(); setSuccess(true);
      setTimeout(() => router.push('/pharmacie/tableau-de-bord'), 2000);
    } catch (err: any) {
      try { const m = JSON.parse(err.message); const k = Object.keys(m)[0]; setError(`${k} : ${Array.isArray(m[k]) ? m[k][0] : m[k]}`); }
      catch { setError("Erreur lors de l'inscription. Vérifiez les informations."); }
    } finally { setLoading(false); }
  };

  const inp = (k: string): React.CSSProperties => ({
    width: '100%', padding: '13px 14px 13px 46px',
    borderRadius: 14, outline: 'none', fontFamily: 'Poppins,sans-serif', fontSize: 14.5,
    boxSizing: 'border-box' as const, color: '#0f172a', transition: 'all .2s',
    background: focused === k ? '#fff' : '#f8fafc',
    border: `1.5px solid ${focused === k ? '#22b3c1' : '#e2e8f0'}`,
    boxShadow: focused === k ? '0 0 0 4px rgba(34,179,193,.1)' : 'none',
  });

  const selInp = (k: string): React.CSSProperties => ({
    ...inp(k), appearance: 'none' as const, cursor: 'pointer', paddingRight: 44,
  });

  const Label = ({ children }: { children: React.ReactNode }) => (
    <label style={{ display: 'block', fontSize: 11, fontWeight: 800, color: '#475569', textTransform: 'uppercase' as const, letterSpacing: '.1em', marginBottom: 7 }}>
      {children}
    </label>
  );

  const Field = ({ k, label, icon, type = 'text', placeholder = '', children }: any) => (
    <div>
      <Label>{label}</Label>
      <div style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === k ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1, transition: 'all .2s' }}>
          <i className={`fa-solid ${icon}`} style={{ fontSize: 10, color: focused === k ? '#22b3c1' : '#94a3b8' }} />
        </div>
        {children || (
          <input type={type} placeholder={placeholder}
            onFocus={() => setFocused(k)} onBlur={() => setFocused(null)}
            onChange={e => { setError(''); }}
            style={inp(k)} />
        )}
      </div>
    </div>
  );

  const progress = ((step - 1) / (STEPS.length - 1)) * 100;

  return (
    <>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slideIn{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes pulse-ring{0%{transform:scale(1);opacity:.6}100%{transform:scale(2.2);opacity:0}}
        @keyframes success-pop{0%{opacity:0;transform:scale(.7)}60%{transform:scale(1.08)}100%{opacity:1;transform:scale(1)}}
        @keyframes float-badge{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes shimmer{0%{background-position:-200% center}100%{background-position:200% center}}
        .step-content{animation:slideIn .35s cubic-bezier(.16,1,.3,1) both}
        .submit-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 16px 40px rgba(34,179,193,.5)!important}
        .submit-btn{transition:all .25s}
        .back-btn{transition:all .2s}
        .back-btn:hover{background:#f1f5f9!important;border-color:#cbd5e1!important}
        .feature-item{transition:all .2s;cursor:default}
        .feature-item:hover{transform:translateX(4px)}
        select option{background:#fff;color:#0f172a}
        input::placeholder{color:#94a3b8}
      `}</style>

      <div style={{ minHeight: '100vh', display: 'flex', position: 'relative', overflow: 'hidden', background: `url('/Bienvenue.jpg') center/cover no-repeat fixed` }}>

        {/* Photo overlay for readability */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(145deg, rgba(6,20,40,.72) 0%, rgba(12,31,56,.65) 50%, rgba(9,18,32,.72) 100%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', inset: 0, backdropFilter: 'blur(1.5px)', pointerEvents: 'none' }} />
        {/* Color accent blobs */}
        <div style={{ position: 'absolute', width: 600, height: 600, borderRadius: '50%', background: 'rgba(245,158,11,.06)', top: -200, left: -150, filter: 'blur(80px)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'rgba(34,179,193,.07)', bottom: -80, right: -60, filter: 'blur(70px)', pointerEvents: 'none' }} />

        {/* ── LEFT PANEL ── */}
        <div style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '60px 60px 60px 72px', position: 'relative', zIndex: 1, minWidth: 0 }} className="left-panel">

          {/* Logo */}
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 11, textDecoration: 'none', marginBottom: 60 }}>
            <div style={{ width: 42, height: 42, borderRadius: 13, background: 'linear-gradient(135deg,#22b3c1,#1a8d99)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: '#fff', boxShadow: '0 4px 16px rgba(34,179,193,.45)' }}>
              <i className="fa-solid fa-plus" />
            </div>
            <div>
              <div style={{ fontSize: 19, fontWeight: 900, color: '#fff', letterSpacing: '-0.03em' }}>Pharma<span style={{ color: '#22b3c1' }}>Find</span></div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,.32)', fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase' }}>Espace Pharmacien</div>
            </div>
          </Link>

          <h2 style={{ fontSize: 'clamp(1.9rem,3vw,2.8rem)', fontWeight: 900, color: '#fff', letterSpacing: '-0.045em', lineHeight: 1.1, marginBottom: 16 }}>
            Rejoignez le réseau<br /><span style={{ color: '#22b3c1' }}>PharmaFind</span>
          </h2>
          <p style={{ color: 'rgba(255,255,255,.4)', fontSize: 15, lineHeight: 1.82, maxWidth: 380, marginBottom: 48 }}>
            Inscrivez votre pharmacie et touchez des milliers de patients à Madagascar — gratuitement.
          </p>

          {/* Features */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 52 }}>
            {[
              { icon: 'fa-chart-line',       title: 'Tableau de bord puissant', desc: 'Gérez votre stock en temps réel', c: '#22b3c1' },
              { icon: 'fa-bag-shopping',     title: 'Commandes en ligne',       desc: 'Recevez et traitez les commandes clients', c: '#10b981' },
              { icon: 'fa-map-location-dot', title: 'Visibilité maximale',      desc: 'Apparaissez sur la carte Antananarivo', c: '#f59e0b' },
              { icon: 'fa-file-prescription','title': 'Gestion ordonnances',     desc: 'Consultez les ordonnances uploadées', c: '#a78bfa' },
            ].map((f, i) => (
              <div key={i} className="feature-item" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 14, background: f.c + '18', border: `1px solid ${f.c}28`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: f.c, flexShrink: 0 }}>
                  <i className={`fa-solid ${f.icon}`} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,.82)' }}>{f.title}</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,.36)', marginTop: 2 }}>{f.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Trust badge */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 18, padding: '12px 18px', animation: 'float-badge 4s ease-in-out infinite' }}>
            <div style={{ width: 36, height: 36, borderRadius: 11, background: 'rgba(34,179,193,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, color: '#22b3c1' }}>
              <i className="fa-solid fa-shield-halved" />
            </div>
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: '#fff' }}>Réseau certifié</div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,.38)', marginTop: 1 }}>Madagascar · Pharmacies partenaires</div>
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div style={{ flex: '0 0 520px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 40px 40px 20px', position: 'relative', zIndex: 1 }}>
          <div style={{ width: '100%', maxWidth: 480 }}>

            {success ? (
              <div style={{ background: 'rgba(255,255,255,.97)', backdropFilter: 'blur(24px)', borderRadius: 28, padding: '56px 40px', textAlign: 'center', boxShadow: '0 40px 100px rgba(0,0,0,.4)' }}>
                <div style={{ width: 84, height: 84, borderRadius: 26, background: 'linear-gradient(135deg,#22b3c1,#1a9eb0)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', fontSize: 36, color: '#fff', boxShadow: '0 12px 36px rgba(34,179,193,.55)', animation: 'success-pop .6s cubic-bezier(.16,1,.3,1) both' }}>
                  <i className="fa-solid fa-house-medical" />
                </div>
                <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginBottom: 10, letterSpacing: '-0.04em' }}>Pharmacie inscrite !</h2>
                <p style={{ color: '#64748b', fontSize: 15, lineHeight: 1.7, marginBottom: 24 }}>
                  <strong style={{ color: '#22b3c1' }}>{name}</strong> est maintenant sur PharmaFind.<br />
                  Redirection vers votre tableau de bord...
                </p>
                <div style={{ width: '100%', height: 4, borderRadius: 2, background: '#f1f5f9', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: '100%', background: 'linear-gradient(90deg,#22b3c1,#10b981)', borderRadius: 2, animation: 'shimmer 1.8s ease infinite', backgroundSize: '200% 100%' }} />
                </div>
              </div>
            ) : (
              <div style={{ background: 'rgba(255,255,255,.97)', backdropFilter: 'blur(24px)', borderRadius: 28, overflow: 'hidden', boxShadow: '0 40px 100px rgba(0,0,0,.4), 0 0 0 1px rgba(255,255,255,.08)' }}>

                {/* ── Stepper header ── */}
                <div style={{ background: 'linear-gradient(135deg,#060d18,#0c1f38)', padding: '26px 32px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
                    <div>
                      <div style={{ fontSize: 14.5, fontWeight: 800, color: '#fff' }}>Inscription pharmacie</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,.36)', marginTop: 3 }}>Étape {step} sur {STEPS.length} — {STEPS[step-1].desc}</div>
                    </div>
                    <div style={{ background: 'rgba(34,179,193,.14)', border: '1px solid rgba(34,179,193,.28)', borderRadius: 50, padding: '5px 14px', fontSize: 11, fontWeight: 800, color: '#22b3c1' }}>
                      {step}/{STEPS.length}
                    </div>
                  </div>

                  {/* Progress */}
                  <div style={{ position: 'relative', marginBottom: 18 }}>
                    <div style={{ height: 3, background: 'rgba(255,255,255,.1)', borderRadius: 2 }}>
                      <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg,#22b3c1,#10b981)', borderRadius: 2, transition: 'width .5s cubic-bezier(.16,1,.3,1)' }} />
                    </div>
                  </div>

                  {/* Step dots */}
                  <div style={{ display: 'flex', gap: 0 }}>
                    {STEPS.map((s, i) => {
                      const done   = step > s.n;
                      const active = step === s.n;
                      return (
                        <div key={s.n} style={{ display: 'flex', alignItems: 'center', flex: i < STEPS.length - 1 ? 1 : 'none' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                            <div style={{ width: 34, height: 34, borderRadius: '50%', background: done ? '#22b3c1' : active ? 'rgba(34,179,193,.22)' : 'rgba(255,255,255,.08)', border: active ? '2px solid #22b3c1' : done ? 'none' : '1.5px solid rgba(255,255,255,.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: done ? '#fff' : active ? '#22b3c1' : 'rgba(255,255,255,.4)', flexShrink: 0, transition: 'all .3s', position: 'relative' }}>
                              {done ? <i className="fa-solid fa-check" /> : <i className={`fa-solid ${s.icon}`} />}
                              {active && <div style={{ position: 'absolute', inset: -3, borderRadius: '50%', border: '2px solid rgba(34,179,193,.35)', animation: 'pulse-ring 2s ease-out infinite' }} />}
                            </div>
                            <span style={{ fontSize: 10, fontWeight: active ? 700 : 500, color: active ? '#22b3c1' : done ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.28)', whiteSpace: 'nowrap' }}>{s.label}</span>
                          </div>
                          {i < STEPS.length - 1 && (
                            <div style={{ flex: 1, height: 1.5, background: done ? '#22b3c1' : 'rgba(255,255,255,.1)', margin: '0 8px', marginBottom: 22, transition: 'background .4s' }} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ── Form body ── */}
                <div style={{ padding: '28px 32px 32px' }}>

                  {error && (
                    <div style={{ background: '#fef2f2', border: '1.5px solid #fecaca', borderRadius: 13, padding: '12px 16px', marginBottom: 22, display: 'flex', alignItems: 'center', gap: 10 }}>
                      <i className="fa-solid fa-circle-xmark" style={{ color: '#ef4444', fontSize: 14, flexShrink: 0 }} />
                      <span style={{ fontSize: 13.5, color: '#dc2626' }}>{error}</span>
                    </div>
                  )}

                  {/* ── STEP 1 : Pharmacie ── */}
                  {step === 1 && (
                    <div className="step-content" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                      <p style={{ fontSize: 13.5, color: '#64748b', marginBottom: 4 }}>Renseignez les informations de votre établissement.</p>

                      <div>
                        <Label>Nom de la pharmacie *</Label>
                        <div style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === 'name' ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-hospital" style={{ fontSize: 10, color: focused === 'name' ? '#22b3c1' : '#94a3b8' }} />
                          </div>
                          <input type="text" value={name} placeholder="Pharmacie Centrale Analakely"
                            onChange={e => { setName(e.target.value); setError(''); }}
                            onFocus={() => setFocused('name')} onBlur={() => setFocused(null)}
                            style={inp('name')} />
                        </div>
                      </div>

                      <div>
                        <Label>Téléphone *</Label>
                        <div style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === 'phone' ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-phone" style={{ fontSize: 10, color: focused === 'phone' ? '#22b3c1' : '#94a3b8' }} />
                          </div>
                          <input type="tel" value={phone} placeholder="+261 20 22 XXX XX"
                            onChange={e => { setPhone(e.target.value); setError(''); }}
                            onFocus={() => setFocused('phone')} onBlur={() => setFocused(null)}
                            style={inp('phone')} />
                        </div>
                      </div>

                      <div>
                        <Label>Horaires d&apos;ouverture</Label>
                        <div style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === 'hours' ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
                            <i className="fa-solid fa-clock" style={{ fontSize: 10, color: focused === 'hours' ? '#22b3c1' : '#94a3b8' }} />
                          </div>
                          <select value={hours} onChange={e => setHours(e.target.value)}
                            onFocus={() => setFocused('hours')} onBlur={() => setFocused(null)}
                            style={selInp('hours')}>
                            {HOURS.map(h => <option key={h}>{h}</option>)}
                          </select>
                          <i className="fa-solid fa-chevron-down" style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: 11, pointerEvents: 'none' }} />
                        </div>
                      </div>

                      {/* Quick hours presets */}
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 9, textTransform: 'uppercase' as const, letterSpacing: '.08em' }}>Ou choisir un horaire rapide</div>
                        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' as const }}>
                          {[
                            { label: 'Journée', value: '08:00-18:00', icon: 'fa-sun' },
                            { label: 'Étendu', value: '07:00-21:00', icon: 'fa-clock' },
                            { label: '24h/24', value: '24h/24', icon: 'fa-moon' },
                          ].map(p => (
                            <button key={p.value} type="button" onClick={() => setHours(p.value)}
                              style={{ fontSize: 12, fontWeight: 700, padding: '7px 14px', borderRadius: 50, border: `1.5px solid ${hours === p.value ? '#22b3c1' : '#e2e8f0'}`, background: hours === p.value ? 'rgba(34,179,193,.1)' : '#fff', color: hours === p.value ? '#22b3c1' : '#64748b', cursor: 'pointer', fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', gap: 6, transition: 'all .2s' }}>
                              <i className={`fa-solid ${p.icon}`} style={{ fontSize: 10 }} /> {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── STEP 2 : Localisation ── */}
                  {step === 2 && (
                    <div className="step-content" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                      <p style={{ fontSize: 13.5, color: '#64748b', marginBottom: 4 }}>Précisez la localisation de votre pharmacie.</p>

                      <div>
                        <Label>Ville</Label>
                        <div style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === 'city' ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
                            <i className="fa-solid fa-city" style={{ fontSize: 10, color: focused === 'city' ? '#22b3c1' : '#94a3b8' }} />
                          </div>
                          <select value={city} onChange={e => setCity(e.target.value)}
                            onFocus={() => setFocused('city')} onBlur={() => setFocused(null)}
                            style={selInp('city')}>
                            {Object.keys(CITIES).map(c => <option key={c}>{c}</option>)}
                          </select>
                          <i className="fa-solid fa-chevron-down" style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: 11, pointerEvents: 'none' }} />
                        </div>
                      </div>

                      <div>
                        <Label>Adresse complète *</Label>
                        <div style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === 'addr' ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-map-marker-alt" style={{ fontSize: 10, color: focused === 'addr' ? '#22b3c1' : '#94a3b8' }} />
                          </div>
                          <input type="text" value={addr} placeholder="Rue, quartier, numéro..."
                            onChange={e => { setAddr(e.target.value); setError(''); }}
                            onFocus={() => setFocused('addr')} onBlur={() => setFocused(null)}
                            style={inp('addr')} />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                        {[
                          { k: 'lat', label: 'Latitude GPS', val: lat, set: setLat, ph: '-18.9202' },
                          { k: 'lng', label: 'Longitude GPS', val: lng, set: setLng, ph: '47.5203' },
                        ].map(f => (
                          <div key={f.k}>
                            <Label>{f.label}</Label>
                            <div style={{ position: 'relative' }}>
                              <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === f.k ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <i className="fa-solid fa-map-pin" style={{ fontSize: 10, color: focused === f.k ? '#22b3c1' : '#94a3b8' }} />
                              </div>
                              <input type="text" value={f.val} placeholder={f.ph}
                                onChange={e => { f.set(e.target.value); setError(''); }}
                                onFocus={() => setFocused(f.k)} onBlur={() => setFocused(null)}
                                style={inp(f.k)} />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Map preview */}
                      <div style={{ borderRadius: 18, overflow: 'hidden', border: '1.5px solid #e2e8f0', position: 'relative' }}>
                        <iframe
                          src={`https://www.openstreetmap.org/export/embed.html?bbox=${parseFloat(lng || '47.5203') - 0.04}%2C${parseFloat(lat || '-18.9202') - 0.03}%2C${parseFloat(lng || '47.5203') + 0.04}%2C${parseFloat(lat || '-18.9202') + 0.03}&layer=mapnik`}
                          style={{ width: '100%', height: 140, border: 'none', display: 'block', filter: 'saturate(.8)' }}
                          title="Aperçu carte" loading="lazy"
                        />
                        <div style={{ position: 'absolute', bottom: 8, right: 8, background: 'rgba(34,179,193,.9)', borderRadius: 9, padding: '5px 10px', fontSize: 10.5, fontWeight: 700, color: '#fff' }}>
                          <i className="fa-solid fa-location-dot" style={{ marginRight: 5 }} />Aperçu
                        </div>
                      </div>

                      <div style={{ background: '#f0f9ff', border: '1.5px solid rgba(34,179,193,.2)', borderRadius: 13, padding: '11px 14px', display: 'flex', gap: 10 }}>
                        <i className="fa-solid fa-info-circle" style={{ color: '#22b3c1', fontSize: 14, flexShrink: 0, marginTop: 1 }} />
                        <p style={{ fontSize: 12.5, color: '#0e7490', margin: 0, lineHeight: 1.6 }}>
                          Sur <strong>Google Maps</strong> : clic droit → &quot;C&apos;est ici&quot; pour copier vos coordonnées GPS.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* ── STEP 3 : Compte ── */}
                  {step === 3 && (
                    <form className="step-content" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <p style={{ fontSize: 13.5, color: '#64748b', marginBottom: 4 }}>Ces informations vous permettront de vous connecter.</p>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                        {[
                          { k: 'fn', label: 'Prénom', val: firstName, set: setFirstName, ph: 'Jean' },
                          { k: 'ln', label: 'Nom',    val: lastName,  set: setLastName,  ph: 'Rakoto' },
                        ].map(f => (
                          <div key={f.k}>
                            <Label>{f.label}</Label>
                            <div style={{ position: 'relative' }}>
                              <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === f.k ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <i className="fa-solid fa-user" style={{ fontSize: 9, color: focused === f.k ? '#22b3c1' : '#94a3b8' }} />
                              </div>
                              <input type="text" value={f.val} placeholder={f.ph}
                                onChange={e => { f.set(e.target.value); setError(''); }}
                                onFocus={() => setFocused(f.k)} onBlur={() => setFocused(null)}
                                style={inp(f.k)} />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div>
                        <Label>Identifiant *</Label>
                        <div style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === 'username' ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-at" style={{ fontSize: 10, color: focused === 'username' ? '#22b3c1' : '#94a3b8' }} />
                          </div>
                          <input type="text" value={username} placeholder="pharmacie_centrale"
                            onChange={e => { setUsername(e.target.value); setError(''); }}
                            onFocus={() => setFocused('username')} onBlur={() => setFocused(null)}
                            style={inp('username')} />
                        </div>
                      </div>

                      <div>
                        <Label>Email</Label>
                        <div style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === 'email' ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-envelope" style={{ fontSize: 10, color: focused === 'email' ? '#22b3c1' : '#94a3b8' }} />
                          </div>
                          <input type="email" value={email} placeholder="admin@mapharmacie.mg"
                            onChange={e => { setEmail(e.target.value); setError(''); }}
                            onFocus={() => setFocused('email')} onBlur={() => setFocused(null)}
                            style={inp('email')} />
                        </div>
                      </div>

                      <div>
                        <Label>Mot de passe *</Label>
                        <div style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === 'pwd' ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-key" style={{ fontSize: 10, color: focused === 'pwd' ? '#22b3c1' : '#94a3b8' }} />
                          </div>
                          <input type={showPwd ? 'text' : 'password'} value={pwd} placeholder="Min. 8 caractères"
                            onChange={e => { setPwd(e.target.value); setError(''); }}
                            onFocus={() => setFocused('pwd')} onBlur={() => setFocused(null)}
                            style={{ ...inp('pwd'), paddingRight: 46 }} />
                          <button type="button" onClick={() => setShowPwd(!showPwd)}
                            style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 15 }}>
                            <i className={`fa-regular ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`} />
                          </button>
                        </div>
                        {pwd && (
                          <div style={{ marginTop: 8 }}>
                            <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                              {[1,2,3,4].map(i => (
                                <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= strength ? strengthColor : '#e2e8f0', transition: 'all .3s' }} />
                              ))}
                            </div>
                            <span style={{ fontSize: 11, fontWeight: 700, color: strengthColor }}>{strengthLabel}</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <Label>Confirmer *</Label>
                        <div style={{ position: 'relative' }}>
                          <div style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', width: 22, height: 22, borderRadius: 7, background: focused === 'pwd2' ? 'rgba(34,179,193,.12)' : '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-shield-halved" style={{ fontSize: 10, color: pwd2 ? (pwd2 === pwd ? '#10b981' : '#ef4444') : (focused === 'pwd2' ? '#22b3c1' : '#94a3b8') }} />
                          </div>
                          <input type={showPwd ? 'text' : 'password'} value={pwd2} placeholder="••••••••"
                            onChange={e => { setPwd2(e.target.value); setError(''); }}
                            onFocus={() => setFocused('pwd2')} onBlur={() => setFocused(null)}
                            style={{ ...inp('pwd2'), borderColor: pwd2 ? (pwd2 === pwd ? '#10b981' : '#ef4444') : (focused === 'pwd2' ? '#22b3c1' : '#e2e8f0') }} />
                        </div>
                        {pwd2 && pwd2 !== pwd && <p style={{ fontSize: 11.5, color: '#ef4444', marginTop: 5 }}>Les mots de passe ne correspondent pas</p>}
                        {pwd2 && pwd2 === pwd && <p style={{ fontSize: 11.5, color: '#10b981', marginTop: 5 }}>✓ Mots de passe identiques</p>}
                      </div>
                    </form>
                  )}

                  {/* ── Navigation ── */}
                  <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
                    {step > 1 && (
                      <button type="button" className="back-btn" onClick={() => { setStep(s => s - 1); setError(''); }}
                        style={{ flex: 1, padding: '13px', borderRadius: 14, background: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#475569', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        <i className="fa-solid fa-arrow-left" style={{ fontSize: 11 }} /> Retour
                      </button>
                    )}
                    {step < 3 ? (
                      <button type="button" className="submit-btn" onClick={next}
                        style={{ flex: step === 1 ? 'none' : 1, width: step === 1 ? '100%' : undefined, padding: '13px 24px', borderRadius: 14, background: 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'Poppins,sans-serif', fontWeight: 800, fontSize: 14.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: '0 8px 24px rgba(34,179,193,.42)', letterSpacing: '-0.01em' }}>
                        Continuer <i className="fa-solid fa-arrow-right" style={{ fontSize: 11 }} />
                      </button>
                    ) : (
                      <button type="submit" className="submit-btn" onClick={handleSubmit} disabled={loading}
                        style={{ flex: 2, padding: '14px', borderRadius: 14, background: loading ? '#94a3b8' : 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color: '#fff', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'Poppins,sans-serif', fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: loading ? 'none' : '0 8px 24px rgba(34,179,193,.42)', letterSpacing: '-0.01em' }}>
                        {loading ? <><i className="fa-solid fa-spinner" style={{ animation: 'spin 1s linear infinite' }} /> Inscription...</> : <><i className="fa-solid fa-house-medical" /> Inscrire ma pharmacie</>}
                      </button>
                    )}
                  </div>

                  {/* Footer link */}
                  <div style={{ textAlign: 'center', marginTop: 20, paddingTop: 18, borderTop: '1px solid #f1f5f9' }}>
                    <p style={{ color: '#64748b', fontSize: 13.5 }}>
                      Déjà inscrit ?{' '}
                      <Link href="/connexion" style={{ color: '#22b3c1', fontWeight: 800, textDecoration: 'none' }}>Se connecter</Link>
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <style>{`@media(max-width:1000px){.left-panel{display:none!important}}`}</style>
    </>
  );
}
