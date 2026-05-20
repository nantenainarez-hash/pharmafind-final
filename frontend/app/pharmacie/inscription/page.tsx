'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/hooks/useAuth';
import { auth, pharmacies as pharmaciesApi } from '@/lib/api';

export default function PharmacyRegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(1);
  
  // États séparés pour chaque champ
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Antananarivo');
  const [phone, setPhone] = useState('');
  const [openingHours, setOpeningHours] = useState('08:00-18:00');
  const [latitude, setLatitude] = useState('-18.8792');
  const [longitude, setLongitude] = useState('47.5079');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  // Mettre à jour les coordonnées quand la ville change
  useEffect(() => {
    const cityCoords: Record<string, { lat: string; lng: string }> = {
      'Antananarivo': { lat: '-18.8792', lng: '47.5079' },
      'Toamasina': { lat: '-18.1445', lng: '49.3958' },
      'Antsirabe': { lat: '-19.8659', lng: '47.0333' },
      'Fianarantsoa': { lat: '-21.4545', lng: '47.0875' },
      'Mahajanga': { lat: '-15.7167', lng: '46.3167' },
      'Toliara': { lat: '-23.3500', lng: '43.6667' },
      'Antsiranana': { lat: '-12.2784', lng: '49.2917' },
    };
    const coords = cityCoords[city];
    if (coords) {
      setLatitude(coords.lat);
      setLongitude(coords.lng);
    }
  }, [city]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleNext = () => {
    if (!name || !address || !phone) {
      setError('Nom, adresse et téléphone sont requis.');
      return;
    }
    setError('');
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('Identifiant et mot de passe requis.');
      return;
    }
    if (password !== password2) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    if (password.length < 8) {
      setError('Mot de passe : 8 caractères minimum.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await auth.register({
        username: username,
        email: email,
        first_name: firstName,
        last_name: lastName,
        password: password,
        password2: password2,
        role: 'pharmacy',
      });
      await pharmaciesApi.register({
        name: name,
        address: address,
        city: city,
        phone: phone,
        opening_hours: openingHours,
        latitude: parseFloat(latitude) || -18.8792,
        longitude: parseFloat(longitude) || 47.5079,
      });
      refresh();
      setSuccess(true);
      setTimeout(() => router.push('/pharmacie/tableau-de-bord'), 1800);
    } catch (err: any) {
      try {
        const msg = JSON.parse(err.message);
        const key = Object.keys(msg)[0];
        setError(`${key} : ${Array.isArray(msg[key]) ? msg[key][0] : msg[key]}`);
      } catch {
        setError("Erreur lors de l'inscription. Vérifiez les informations.");
      }
    } finally {
      setLoading(false);
    }
  };

  const getInputStyle = (fieldName: string) => ({
    width: '100%',
    padding: '13px 16px 13px 44px',
    borderRadius: 14,
    background: focused === fieldName ? '#fff' : '#f8fafc',
    border: focused === fieldName ? '2px solid #06b6d4' : '2px solid #e2e8f0',
    color: '#0f172a',
    fontSize: 14,
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box' as const,
    transition: 'all 0.2s',
    boxShadow: focused === fieldName ? '0 0 0 4px rgba(6,182,212,0.1)' : 'none',
  });

  if (!mounted) {
    return null;
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
        .pharma-register * { font-family: 'Plus Jakarta Sans', sans-serif; }
        .step-btn { transition: all 0.25s cubic-bezier(.4,0,.2,1) !important; }
        .step-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 12px 28px rgba(6,182,212,0.35) !important; }
        .step-btn:active:not(:disabled) { transform: translateY(0); }
        .back-btn:hover { background: #f1f5f9 !important; border-color: #cbd5e1 !important; }
        .card-left { background: linear-gradient(145deg, #0c4a6e 0%, #0e7490 40%, #06b6d4 100%); }
        .dot-pattern {
          background-image: radial-gradient(rgba(255,255,255,0.15) 1px, transparent 1px);
          background-size: 20px 20px;
        }
        @keyframes fadeSlide {
          from { opacity:0; transform:translateY(16px); }
          to   { opacity:1; transform:translateY(0); }
        }
        @keyframes float {
          0%,100% { transform: translateY(0px) rotate(0deg); }
          50%      { transform: translateY(-12px) rotate(3deg); }
        }
        .form-section { animation: fadeSlide 0.35s ease both; }
        .floating-icon { animation: float 4s ease-in-out infinite; }
        .progress-fill { transition: width 0.5s cubic-bezier(.4,0,.2,1); }
        .step-indicator { transition: all 0.3s ease; }
      `}</style>

      <div className="pharma-register" style={{
        minHeight: '100vh', background: '#f8fafc',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '90px 20px 40px', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'fixed', top: -200, right: -200, width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle,rgba(6,182,212,0.08),transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'fixed', bottom: -150, left: -150, width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle,rgba(14,116,144,0.07),transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ width: '100%', maxWidth: 900, display: 'flex', borderRadius: 28, overflow: 'hidden', boxShadow: '0 32px 80px rgba(0,0,0,0.12)', border: '1px solid #e2e8f0' }}>

          {/* LEFT PANEL */}
          <div className="card-left dot-pattern" style={{ width: 300, flexShrink: 0, padding: 40, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />
            <div style={{ position: 'absolute', bottom: -40, left: -40, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 40 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: '#fff' }}>
                  <i className="fa-solid fa-plus" />
                </div>
                <span style={{ color: '#fff', fontWeight: 800, fontSize: 17, letterSpacing: '-0.02em' }}>PharmaFind</span>
              </div>
              <h1 style={{ color: '#fff', fontSize: 26, fontWeight: 900, lineHeight: 1.25, marginBottom: 12, letterSpacing: '-0.03em' }}>
                Rejoignez le réseau
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13.5, lineHeight: 1.6, marginBottom: 36 }}>
                Inscrivez votre pharmacie et touchez des milliers de patients à Madagascar.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {[
                  { n: 1, label: 'Votre pharmacie', icon: 'fa-hospital' },
                  { n: 2, label: 'Votre compte', icon: 'fa-user-shield' },
                ].map(s => {
                  const done = step > s.n;
                  const active = step === s.n;
                  return (
                    <div key={s.n} className="step-indicator" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: 11, flexShrink: 0,
                        background: done ? '#fff' : active ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)',
                        border: active ? '2px solid rgba(255,255,255,0.8)' : '2px solid transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 13, color: done ? '#0e7490' : '#fff',
                        boxShadow: active ? '0 0 0 4px rgba(255,255,255,0.15)' : 'none',
                      }}>
                        {done ? <i className="fa-solid fa-check" /> : <i className={`fa-solid ${s.icon}`} />}
                      </div>
                      <div>
                        <div style={{ color: active ? '#fff' : 'rgba(255,255,255,0.55)', fontSize: 13, fontWeight: active ? 700 : 500 }}>
                          Étape {s.n}
                        </div>
                        <div style={{ color: active ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)', fontSize: 12 }}>
                          {s.label}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="floating-icon" style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 18, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, color: '#fff' }}>
                  <i className="fa-solid fa-shield-halved" />
                </div>
                <div>
                  <div style={{ color: '#fff', fontSize: 12, fontWeight: 700 }}>Réseau certifié</div>
                  <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>Madagascar · 2024</div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL */}
          <div style={{ flex: 1, background: '#fff', padding: '40px 44px', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <div style={{ marginBottom: 28 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <h2 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.025em' }}>
                  {step === 1 ? 'Informations de la pharmacie' : 'Compte administrateur'}
                </h2>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8', background: '#f1f5f9', padding: '4px 12px', borderRadius: 20 }}>
                  {step}/2
                </span>
              </div>
              <p style={{ color: '#94a3b8', fontSize: 13.5 }}>
                {step === 1 
                  ? 'Décrivez votre établissement pour apparaître sur la carte.' 
                  : 'Ces informations serviront à vous connecter au tableau de bord.'}
              </p>
              <div style={{ marginTop: 16, height: 4, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
                <div className="progress-fill" style={{ height: '100%', width: step === 1 ? '50%' : '100%', background: 'linear-gradient(90deg,#06b6d4,#0e7490)', borderRadius: 4 }} />
              </div>
            </div>

            {success && (
              <div style={{ background: 'linear-gradient(135deg,rgba(6,182,212,0.08),rgba(14,116,144,0.06))', border: '1.5px solid rgba(6,182,212,0.3)', color: '#0e7490', padding: '13px 16px', borderRadius: 14, marginBottom: 20, fontSize: 13, display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600 }}>
                <i className="fa-solid fa-circle-check" style={{ fontSize: 16 }} /> Pharmacie inscrite avec succès ! Redirection...
              </div>
            )}
            {error && (
              <div style={{ background: 'rgba(239,68,68,0.06)', border: '1.5px solid rgba(239,68,68,0.25)', color: '#dc2626', padding: '13px 16px', borderRadius: 14, marginBottom: 20, fontSize: 13, display: 'flex', alignItems: 'center', gap: 10 }}>
                <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 15 }} /> {error}
              </div>
            )}

            {step === 1 && (
              <div className="form-section" style={{ display: 'flex', flexDirection: 'column', gap: 15, flex: 1 }}>
                <div style={{ position: 'relative' }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Nom de la pharmacie *</label>
                  <div style={{ position: 'relative' }}>
                    <i className="fa-solid fa-hospital" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'name' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                    <input type="text" value={name} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="Pharmacie Centrale Analakely" style={getInputStyle('name')} onFocus={() => setFocused('name')} onBlur={() => setFocused(null)} />
                  </div>
                </div>

                <div style={{ position: 'relative' }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Adresse complète *</label>
                  <div style={{ position: 'relative' }}>
                    <i className="fa-solid fa-map-marker-alt" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'address' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                    <input type="text" value={address} onChange={(e) => { setAddress(e.target.value); setError(''); }} placeholder="67 Avenue de l'Indépendance, Analakely" style={getInputStyle('address')} onFocus={() => setFocused('address')} onBlur={() => setFocused(null)} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 13 }}>
                  <div style={{ position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Ville</label>
                    <div style={{ position: 'relative' }}>
                      <i className="fa-solid fa-city" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'city' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                      <select value={city} onChange={(e) => { setCity(e.target.value); setError(''); }} style={{ ...getInputStyle('city'), appearance: 'none', cursor: 'pointer', paddingRight: 40 }} onFocus={() => setFocused('city')} onBlur={() => setFocused(null)}>
                        {['Antananarivo', 'Toamasina', 'Antsirabe', 'Fianarantsoa', 'Mahajanga', 'Toliara', 'Antsiranana'].map(o => <option key={o}>{o}</option>)}
                      </select>
                      <i className="fa-solid fa-chevron-down" style={{ position: 'absolute', right: 15, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: 11, pointerEvents: 'none' }} />
                    </div>
                  </div>

                  <div style={{ position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Téléphone *</label>
                    <div style={{ position: 'relative' }}>
                      <i className="fa-solid fa-phone" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'phone' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                      <input type="text" value={phone} onChange={(e) => { setPhone(e.target.value); setError(''); }} placeholder="+261 20 22 XXX XX" style={getInputStyle('phone')} onFocus={() => setFocused('phone')} onBlur={() => setFocused(null)} />
                    </div>
                  </div>
                </div>

                <div style={{ position: 'relative' }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Horaires d'ouverture</label>
                  <div style={{ position: 'relative' }}>
                    <i className="fa-solid fa-clock" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'opening_hours' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                    <select value={openingHours} onChange={(e) => { setOpeningHours(e.target.value); setError(''); }} style={{ ...getInputStyle('opening_hours'), appearance: 'none', cursor: 'pointer', paddingRight: 40 }} onFocus={() => setFocused('opening_hours')} onBlur={() => setFocused(null)}>
                      {['07:00-19:00', '07:30-18:30', '08:00-20:00', '07:00-21:00', '08:00-18:00', '24h/24'].map(o => <option key={o}>{o}</option>)}
                    </select>
                    <i className="fa-solid fa-chevron-down" style={{ position: 'absolute', right: 15, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontSize: 11, pointerEvents: 'none' }} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 13 }}>
                  <div style={{ position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Latitude GPS</label>
                    <div style={{ position: 'relative' }}>
                      <i className="fa-solid fa-map-pin" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'latitude' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                      <input type="text" value={latitude} onChange={(e) => { setLatitude(e.target.value); setError(''); }} placeholder="-18.8792" style={getInputStyle('latitude')} onFocus={() => setFocused('latitude')} onBlur={() => setFocused(null)} />
                    </div>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Longitude GPS</label>
                    <div style={{ position: 'relative' }}>
                      <i className="fa-solid fa-map-pin" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'longitude' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                      <input type="text" value={longitude} onChange={(e) => { setLongitude(e.target.value); setError(''); }} placeholder="47.5079" style={getInputStyle('longitude')} onFocus={() => setFocused('longitude')} onBlur={() => setFocused(null)} />
                    </div>
                  </div>
                </div>

                <div style={{ background: 'linear-gradient(135deg,rgba(6,182,212,0.06),rgba(14,116,144,0.04))', border: '1.5px solid rgba(6,182,212,0.2)', borderRadius: 12, padding: '11px 14px', fontSize: 12, color: '#0e7490', display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                  <i className="fa-solid fa-circle-info" style={{ marginTop: 1, flexShrink: 0, fontSize: 13 }} />
                  <span>Clic droit sur <strong>Google Maps</strong> → &quot;C&apos;est ici&quot; pour copier vos coordonnées GPS.</span>
                </div>

                <div style={{ marginTop: 'auto', paddingTop: 8 }}>
                  <button type="button" className="step-btn" onClick={handleNext} style={{
                    width: '100%', padding: '14px', borderRadius: 14,
                    background: 'linear-gradient(135deg,#06b6d4,#0e7490)',
                    color: '#fff', border: 'none', cursor: 'pointer',
                    fontFamily: 'inherit', fontWeight: 700, fontSize: 15,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    boxShadow: '0 8px 20px rgba(6,182,212,0.3)',
                  }}>
                    Continuer <i className="fa-solid fa-arrow-right" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <form className="form-section" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 13 }}>
                  <div style={{ position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Prénom</label>
                    <div style={{ position: 'relative' }}>
                      <i className="fa-solid fa-user" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'first_name' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                      <input type="text" value={firstName} onChange={(e) => { setFirstName(e.target.value); setError(''); }} placeholder="Jean" style={getInputStyle('first_name')} onFocus={() => setFocused('first_name')} onBlur={() => setFocused(null)} />
                    </div>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Nom</label>
                    <div style={{ position: 'relative' }}>
                      <i className="fa-solid fa-user" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'last_name' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                      <input type="text" value={lastName} onChange={(e) => { setLastName(e.target.value); setError(''); }} placeholder="Rakoto" style={getInputStyle('last_name')} onFocus={() => setFocused('last_name')} onBlur={() => setFocused(null)} />
                    </div>
                  </div>
                </div>

                <div style={{ position: 'relative' }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Identifiant *</label>
                  <div style={{ position: 'relative' }}>
                    <i className="fa-solid fa-at" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'username' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                    <input type="text" value={username} onChange={(e) => { setUsername(e.target.value); setError(''); }} placeholder="pharmacie_centrale" style={getInputStyle('username')} onFocus={() => setFocused('username')} onBlur={() => setFocused(null)} />
                  </div>
                </div>

                <div style={{ position: 'relative' }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Email</label>
                  <div style={{ position: 'relative' }}>
                    <i className="fa-solid fa-envelope" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'email' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                    <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder="admin@mapharmacie.mg" style={getInputStyle('email')} onFocus={() => setFocused('email')} onBlur={() => setFocused(null)} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 13 }}>
                  <div style={{ position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Mot de passe *</label>
                    <div style={{ position: 'relative' }}>
                      <i className="fa-solid fa-key" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'password' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                      <input type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} placeholder="Min. 8 caractères" style={getInputStyle('password')} onFocus={() => setFocused('password')} onBlur={() => setFocused(null)} />
                    </div>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, marginBottom: 7, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Confirmer *</label>
                    <div style={{ position: 'relative' }}>
                      <i className="fa-solid fa-shield-halved" style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', color: focused === 'password2' ? '#06b6d4' : '#94a3b8', fontSize: 13, zIndex: 1 }} />
                      <input type="password" value={password2} onChange={(e) => { setPassword2(e.target.value); setError(''); }} placeholder="••••••••" style={getInputStyle('password2')} onFocus={() => setFocused('password2')} onBlur={() => setFocused(null)} />
                    </div>
                  </div>
                </div>

                <div style={{ background: 'linear-gradient(135deg,rgba(6,182,212,0.06),rgba(14,116,144,0.04))', border: '1.5px solid rgba(6,182,212,0.2)', borderRadius: 12, padding: '11px 14px', fontSize: 12, color: '#0e7490', display: 'flex', gap: 9, alignItems: 'flex-start' }}>
                  <i className="fa-solid fa-circle-info" style={{ marginTop: 1, flexShrink: 0, fontSize: 13 }} />
                  <span>Vos identifiants vous permettront de gérer votre pharmacie depuis le tableau de bord.</span>
                </div>

                <div style={{ display: 'flex', gap: 11, marginTop: 'auto', paddingTop: 6 }}>
                  <button type="button" className="back-btn" onClick={() => { setStep(1); setError(''); }} style={{
                    flex: 1, padding: '14px', borderRadius: 14, background: '#f8fafc',
                    border: '2px solid #e2e8f0', color: '#475569', cursor: 'pointer',
                    fontFamily: 'inherit', fontWeight: 600, fontSize: 14, transition: 'all 0.2s',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  }}>
                    <i className="fa-solid fa-arrow-left" /> Retour
                  </button>
                  <button type="submit" disabled={loading} className="step-btn" style={{
                    flex: 2, padding: '14px', borderRadius: 14,
                    background: loading ? '#94a3b8' : 'linear-gradient(135deg,#06b6d4,#0e7490)',
                    color: '#fff', border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit', fontWeight: 700, fontSize: 15,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    boxShadow: loading ? 'none' : '0 8px 20px rgba(6,182,212,0.3)',
                    transition: 'all 0.25s',
                  }}>
                    {loading
                      ? <><i className="fa-solid fa-spinner fa-spin" /> Inscription en cours...</>
                      : <><i className="fa-solid fa-house-medical" /> Inscrire ma pharmacie</>}
                  </button>
                </div>
              </form>
            )}

            <div style={{ textAlign: 'center', marginTop: 24, paddingTop: 20, borderTop: '1px solid #f1f5f9' }}>
              <p style={{ color: '#94a3b8', fontSize: 13 }}>
                Déjà inscrit ?{' '}
                <Link href="/connexion" style={{ color: '#06b6d4', fontWeight: 700, textDecoration: 'none' }}>
                  Se connecter
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}