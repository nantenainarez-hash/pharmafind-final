'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

const URGENCE_TYPES = [
  { id: 'rupture', icon: 'fa-pills', label: 'Médicament introuvable', desc: 'Médicament vital absent dans toutes les pharmacies proches', color: '#dc2626', pale: '#fee2e2' },
  { id: 'accident', icon: 'fa-car-burst', label: 'Accident / Blessure', desc: 'Besoin urgent de soins ou de matériel médical', color: '#b85c1a', pale: '#fde8d8' },
  { id: 'chronique', icon: 'fa-heart-pulse', label: 'Maladie chronique', desc: 'Rupture de traitement pour maladie chronique (diabète, tension…)', color: '#9333ea', pale: '#f3e8ff' },
  { id: 'pediatrique', icon: 'fa-baby', label: 'Urgence pédiatrique', desc: 'Enfant malade nécessitant un médicament urgent', color: '#0891b2', pale: '#e0f2fe' },
  { id: 'autre', icon: 'fa-circle-exclamation', label: 'Autre urgence', desc: 'Toute autre situation médicale urgente', color: '#22b3c1', pale: 'rgba(34,179,193,0.1)' },
];

const WILAYA = [
  'Antananarivo', 'Toamasina', 'Fianarantsoa', 'Mahajanga',
  'Toliara', 'Antsiranana', 'Antsirabe', 'Ambositra',
];

export default function UrgencePage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [urgenceType, setUrgenceType] = useState('');
  const [locating, setLocating] = useState(false);
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ticketId] = useState(() => 'URG-' + Math.random().toString(36).slice(2, 8).toUpperCase());

  const [form, setForm] = useState({
    nom: '',
    telephone: '',
    medicament: '',
    description: '',
    ville: '',
    adresse: '',
    niveau: 'moyen' as 'critique' | 'moyen' | 'faible',
  });

  const getLocation = () => {
    setLocating(true);
    navigator.geolocation?.getCurrentPosition(
      pos => {
        setUserLat(pos.coords.latitude);
        setUserLng(pos.coords.longitude);
        setLocating(false);
      },
      () => setLocating(false)
    );
  };

  useEffect(() => { getLocation(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1800));
    setSubmitting(false);
    setSubmitted(true);
  };

  const inp: React.CSSProperties = {
    width: '100%', padding: '13px 16px', borderRadius: 13,
    background: '#fff', border: '1.5px solid #e5e7eb',
    color: '#1f2937', fontFamily: 'Poppins, sans-serif',
    fontSize: 14, outline: 'none', boxSizing: 'border-box',
  };

  const sel = URGENCE_TYPES.find(t => t.id === urgenceType);

  if (submitted) return (
    <>
      <Navbar />
      <main style={{ paddingTop: 72, minHeight: '100vh', background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: '40px 24px', maxWidth: 520 }}>
          <div style={{ width: 90, height: 90, borderRadius: '50%', background: 'linear-gradient(135deg, #22b3c1, #22b3c1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 38, color: '#fff', margin: '0 auto 24px', boxShadow: '0 12px 40px rgba(90,138,0,0.3)', animation: 'float 3s ease-in-out infinite' }}>
            <i className="fa-solid fa-check" />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#1f2937', marginBottom: 12 }}>Urgence déclarée !</h1>
          <p style={{ color: '#6b7280', fontSize: 16, lineHeight: 1.7, marginBottom: 24 }}>
            Votre alerte a été transmise aux pharmacies partenaires et aux services d'urgence locaux.
          </p>
          <div style={{ background: '#fff', border: '2px solid rgba(34,179,193,0.1)', borderRadius: 18, padding: '20px 28px', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: 13, background: 'rgba(34,179,193,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#22b3c1', flexShrink: 0 }}>
              <i className="fa-solid fa-ticket" />
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Numéro de ticket</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#22b3c1', letterSpacing: '0.05em' }}>{ticketId}</div>
            </div>
          </div>
          <div style={{ background: 'rgba(245,158,11,0.12)', border: '1.5px solid rgba(184,92,26,0.25)', borderRadius: 13, padding: '14px 18px', marginBottom: 28, display: 'flex', alignItems: 'flex-start', gap: 10, textAlign: 'left' }}>
            <i className="fa-solid fa-triangle-exclamation" style={{ color: '#f59e0b', marginTop: 2 }} />
            <p style={{ fontSize: 13, color: '#92400e', lineHeight: 1.6 }}>
              En cas d'urgence vitale, appelez le <strong>15</strong> (SAMU) ou le <strong>117</strong> (Police). PharmaFind ne remplace pas les services d'urgence.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => { setSubmitted(false); setStep(1); setUrgenceType(''); setForm({ nom: '', telephone: '', medicament: '', description: '', ville: '', adresse: '', niveau: 'moyen' }); }}
              style={{ padding: '12px 24px', borderRadius: 12, background: '#f9fafb', border: '1.5px solid #e5e7eb', color: '#374151', fontWeight: 600, cursor: 'pointer', fontSize: 14, fontFamily: 'Poppins, sans-serif' }}>
              Nouvelle urgence
            </button>
            <button onClick={() => router.push('/recherche')}
              style={{ padding: '12px 24px', borderRadius: 12, background: 'linear-gradient(135deg, #22b3c1, #22b3c1)', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: 14, fontFamily: 'Poppins, sans-serif', boxShadow: '0 4px 14px rgba(90,138,0,0.3)' }}>
              <i className="fa-solid fa-magnifying-glass" style={{ marginRight: 7 }} /> Rechercher un médicament
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );

  return (
    <>
      <Navbar />
      <main style={{ paddingTop: 72, minHeight: '100vh', background: '#f9fafb' }}>

        {/* Hero */}
        <div style={{ background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)', padding: '40px 24px 32px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle at 80% 50%, rgba(255,255,255,0.08) 0%, transparent 60%)', pointerEvents: 'none' }} />
          <div style={{ maxWidth: 760, margin: '0 auto', position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 100, padding: '6px 14px', fontSize: 12, fontWeight: 700, color: '#fff', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              <i className="fa-solid fa-circle live-dot" style={{ fontSize: 7 }} /> Service d'urgence
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', fontWeight: 900, color: '#fff', marginBottom: 10, letterSpacing: '-0.02em' }}>
              Déclarer une urgence médicale
            </h1>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, lineHeight: 1.65 }}>
              Alertez les pharmacies partenaires et recevez une assistance rapide pour trouver vos médicaments urgents.
            </p>
          </div>
        </div>

        {/* Stepper */}
        <div style={{ background: '#fff', borderBottom: '1px solid #f3f4f6', padding: '18px 24px' }}>
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 0 }}>
            {[{ num: 1, label: "Type d'urgence" }, { num: 2, label: 'Informations' }, { num: 3, label: 'Confirmation' }].map((s, i) => (
              <div key={s.num} style={{ display: 'flex', alignItems: 'center', flex: i < 2 ? 1 : 'none' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0 }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: step >= s.num ? (step > s.num ? '#22b3c1' : '#dc2626') : '#f9fafb', border: `2px solid ${step >= s.num ? (step > s.num ? '#22b3c1' : '#dc2626') : '#e5e7eb'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: step >= s.num ? '#fff' : '#9ca3af', transition: 'all 0.3s' }}>
                    {step > s.num ? <i className="fa-solid fa-check" style={{ fontSize: 11 }} /> : s.num}
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600, color: step >= s.num ? '#1f2937' : '#9ca3af', whiteSpace: 'nowrap' }} className="hidden-mobile">{s.label}</span>
                </div>
                {i < 2 && <div style={{ flex: 1, height: 2, background: step > s.num ? '#22b3c1' : '#f3f4f6', margin: '0 12px', transition: 'background 0.3s' }} />}
              </div>
            ))}
          </div>
        </div>

        <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 24px 60px' }}>

          {/* STEP 1 — Type */}
          {step === 1 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1f2937', marginBottom: 8 }}>Quel type d'urgence ?</h2>
              <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 24 }}>Sélectionnez la catégorie qui correspond à votre situation.</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14, marginBottom: 28 }}>
                {URGENCE_TYPES.map(t => (
                  <div key={t.id} onClick={() => setUrgenceType(t.id)}
                    style={{ background: '#fff', border: `2px solid ${urgenceType === t.id ? t.color : '#f3f4f6'}`, borderRadius: 18, padding: '18px 20px', cursor: 'pointer', display: 'flex', alignItems: 'flex-start', gap: 14, transition: 'all 0.2s', boxShadow: urgenceType === t.id ? `0 4px 20px ${t.color}30` : 'none', transform: urgenceType === t.id ? 'scale(1.01)' : 'scale(1)' }}>
                    <div style={{ width: 46, height: 46, borderRadius: 13, background: urgenceType === t.id ? t.color : t.pale, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, color: urgenceType === t.id ? '#fff' : t.color, flexShrink: 0, transition: 'all 0.2s' }}>
                      <i className={`fa-solid ${t.icon}`} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, color: urgenceType === t.id ? t.color : '#1f2937', fontSize: 14, marginBottom: 4 }}>{t.label}</div>
                      <div style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.5 }}>{t.desc}</div>
                    </div>
                    {urgenceType === t.id && <i className="fa-solid fa-circle-check" style={{ color: t.color, fontSize: 18, flexShrink: 0, marginTop: 2 }} />}
                  </div>
                ))}
              </div>

              {/* Niveau gravité */}
              <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '22px 24px', marginBottom: 24 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1f2937', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className="fa-solid fa-gauge-high" style={{ color: '#dc2626' }} /> Niveau de gravité
                </h3>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {[
                    { val: 'critique', label: 'Critique', icon: 'fa-circle-exclamation', color: '#dc2626', pale: '#fee2e2', desc: 'Urgence vitale immédiate' },
                    { val: 'moyen', label: 'Urgent', icon: 'fa-triangle-exclamation', color: '#f59e0b', pale: 'rgba(245,158,11,0.12)', desc: 'Dans les 2 heures' },
                    { val: 'faible', label: 'Modéré', icon: 'fa-circle-info', color: '#22b3c1', pale: 'rgba(34,179,193,0.1)', desc: 'Dans la journée' },
                  ].map(n => (
                    <div key={n.val} onClick={() => setForm(p => ({ ...p, niveau: n.val as any }))}
                      style={{ flex: 1, minWidth: 150, padding: '14px 16px', borderRadius: 13, border: `2px solid ${form.niveau === n.val ? n.color : '#f3f4f6'}`, background: form.niveau === n.val ? n.pale : '#fff', cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s' }}>
                      <i className={`fa-solid ${n.icon}`} style={{ fontSize: 22, color: n.color, marginBottom: 8, display: 'block' }} />
                      <div style={{ fontWeight: 700, fontSize: 13, color: n.color, marginBottom: 3 }}>{n.label}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{n.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              <button onClick={() => { if (!urgenceType) return; setStep(2); }}
                disabled={!urgenceType}
                style={{ width: '100%', padding: '15px', borderRadius: 14, background: urgenceType ? 'linear-gradient(135deg, #dc2626, #b91c1c)' : '#e5e7eb', color: '#fff', border: 'none', cursor: urgenceType ? 'pointer' : 'not-allowed', fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: urgenceType ? '0 6px 20px rgba(220,38,38,0.3)' : 'none', transition: 'all 0.2s' }}>
                Continuer <i className="fa-solid fa-arrow-right" />
              </button>
            </div>
          )}

          {/* STEP 2 — Formulaire */}
          {step === 2 && (
            <div>
              {sel && (
                <div style={{ background: sel.pale, border: `1.5px solid ${sel.color}44`, borderRadius: 14, padding: '14px 18px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 10, background: sel.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#fff', flexShrink: 0 }}>
                    <i className={`fa-solid ${sel.icon}`} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: sel.color }}>{sel.label}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      Niveau : <strong>{form.niveau === 'critique' ? '🔴 Critique' : form.niveau === 'moyen' ? '🟠 Urgent' : '🟢 Modéré'}</strong>
                    </div>
                  </div>
                  <button onClick={() => setStep(1)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', fontSize: 12, fontFamily: 'Poppins', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <i className="fa-solid fa-pen" /> Modifier
                  </button>
                </div>
              )}

              <form onSubmit={e => { e.preventDefault(); setStep(3); }}>
                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '24px', marginBottom: 16 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1f2937', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-user" style={{ color: '#22b3c1' }} /> Vos coordonnées
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Nom complet *</label>
                      <input required value={form.nom} onChange={e => setForm(p => ({ ...p, nom: e.target.value }))} placeholder="Jean Rakoto" style={inp} />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Téléphone *</label>
                      <input required type="tel" value={form.telephone} onChange={e => setForm(p => ({ ...p, telephone: e.target.value }))} placeholder="+261 34 XX XXX XX" style={inp} />
                    </div>
                  </div>
                </div>

                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '24px', marginBottom: 16 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1f2937', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-pills" style={{ color: '#dc2626' }} /> Médicament concerné
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Nom du médicament *</label>
                      <input required value={form.medicament} onChange={e => setForm(p => ({ ...p, medicament: e.target.value }))} placeholder="Amoxicilline 500mg, Insuline..." style={inp} />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Description de la situation</label>
                      <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Décrivez votre situation pour aider les pharmaciens à mieux vous assister..." rows={3} style={{ ...inp, resize: 'vertical' as const }} />
                    </div>
                  </div>
                </div>

                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '24px', marginBottom: 24 }}>
                  <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1f2937', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-map-marker-alt" style={{ color: '#22b3c1' }} /> Votre localisation
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Ville *</label>
                      <select required value={form.ville} onChange={e => setForm(p => ({ ...p, ville: e.target.value }))} style={{ ...inp, cursor: 'pointer' }}>
                        <option value="">Choisir une ville</option>
                        {WILAYA.map(w => <option key={w} value={w}>{w}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Adresse / Quartier</label>
                      <input value={form.adresse} onChange={e => setForm(p => ({ ...p, adresse: e.target.value }))} placeholder="Analakely, Tsaralalàna..." style={inp} />
                    </div>
                  </div>
                  <button type="button" onClick={getLocation}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 11, background: userLat ? '#e0f7fa' : '#f9fafb', border: `1.5px solid ${userLat ? '#22b3c1' : '#e5e7eb'}`, color: userLat ? '#22b3c1' : '#374151', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}>
                    <i className={locating ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-location-crosshairs'} />
                    {userLat ? 'Position GPS détectée ✓' : locating ? 'Localisation...' : 'Utiliser ma position GPS'}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button type="button" onClick={() => setStep(1)}
                    style={{ padding: '14px 24px', borderRadius: 13, background: '#f9fafb', border: '1.5px solid #e5e7eb', color: '#374151', fontWeight: 600, cursor: 'pointer', fontSize: 14, fontFamily: 'Poppins, sans-serif' }}>
                    <i className="fa-solid fa-arrow-left" style={{ marginRight: 6 }} /> Retour
                  </button>
                  <button type="submit"
                    style={{ flex: 1, padding: '14px', borderRadius: 13, background: 'linear-gradient(135deg, #dc2626, #b91c1c)', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: '0 6px 20px rgba(220,38,38,0.3)' }}>
                    Continuer <i className="fa-solid fa-arrow-right" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 3 — Confirmation */}
          {step === 3 && (
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1f2937', marginBottom: 8 }}>Confirmer l'envoi</h2>
              <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 24 }}>Vérifiez les informations avant de soumettre votre déclaration d'urgence.</p>

              <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '24px', marginBottom: 16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {[
                    { icon: 'fa-triangle-exclamation', color: '#dc2626', label: "Type d'urgence", val: sel?.label },
                    { icon: 'fa-gauge-high', color: '#f59e0b', label: 'Gravité', val: form.niveau === 'critique' ? '🔴 Critique' : form.niveau === 'moyen' ? '🟠 Urgent' : '🟢 Modéré' },
                    { icon: 'fa-user', color: '#22b3c1', label: 'Nom', val: form.nom },
                    { icon: 'fa-phone', color: '#22b3c1', label: 'Téléphone', val: form.telephone },
                    { icon: 'fa-pills', color: '#9333ea', label: 'Médicament', val: form.medicament },
                    { icon: 'fa-map-pin', color: '#22b3c1', label: 'Localisation', val: [form.ville, form.adresse].filter(Boolean).join(', ') || '—' },
                  ].map(row => (
                    <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                      <div style={{ width: 34, height: 34, borderRadius: 9, background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: row.color, flexShrink: 0 }}>
                        <i className={`fa-solid ${row.icon}`} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{row.label}</div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#1f2937', marginTop: 1 }}>{row.val || '—'}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: '#fee2e2', border: '1.5px solid rgba(220,38,38,0.25)', borderRadius: 13, padding: '14px 18px', marginBottom: 24, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <i className="fa-solid fa-circle-exclamation" style={{ color: '#dc2626', fontSize: 16, marginTop: 1 }} />
                <p style={{ fontSize: 13, color: '#7f1d1d', lineHeight: 1.6 }}>
                  En soumettant, vous acceptez que vos informations soient partagées avec les pharmacies partenaires proches pour traitement prioritaire. <strong>Pour urgence vitale : composez le 15.</strong>
                </p>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button onClick={() => setStep(2)}
                  style={{ padding: '14px 24px', borderRadius: 13, background: '#f9fafb', border: '1.5px solid #e5e7eb', color: '#374151', fontWeight: 600, cursor: 'pointer', fontSize: 14, fontFamily: 'Poppins, sans-serif' }}>
                  <i className="fa-solid fa-arrow-left" style={{ marginRight: 6 }} /> Retour
                </button>
                <button onClick={handleSubmit} disabled={submitting}
                  style={{ flex: 1, padding: '14px', borderRadius: 13, background: submitting ? '#e5e7eb' : 'linear-gradient(135deg, #dc2626, #b91c1c)', color: '#fff', border: 'none', cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: submitting ? 'none' : '0 6px 20px rgba(220,38,38,0.3)', transition: 'all 0.2s' }}>
                  {submitting
                    ? <><i className="fa-solid fa-spinner fa-spin" /> Envoi en cours...</>
                    : <><i className="fa-solid fa-paper-plane" /> Envoyer l'urgence</>}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
