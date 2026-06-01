'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

const URGENCE_TYPES = [
  { id: 'rupture', icon: 'fa-pills', label: 'Médicament introuvable', color: '#dc2626', bg: '#fee2e2' },
  { id: 'chronique', icon: 'fa-heart-pulse', label: 'Rupture de traitement', color: '#9333ea', bg: '#f3e8ff' },
  { id: 'pediatrique', icon: 'fa-baby', label: 'Urgence enfant', color: '#0891b2', bg: '#e0f2fe' },
  { id: 'autre', icon: 'fa-circle-exclamation', label: 'Autre urgence', color: '#22b3c1', bg: '#e0f7fa' },
];

const WILAYA = ['Antananarivo', 'Toamasina', 'Fianarantsoa', 'Mahajanga', 'Toliara', 'Antsiranana', 'Antsirabe'];

export default function UrgencePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [urgenceType, setUrgenceType] = useState('');
  const [locating, setLocating] = useState(false);
  const [userLat, setUserLat] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ticketId] = useState(() => 'URG-' + Math.random().toString(36).slice(2, 8).toUpperCase());

  const [form, setForm] = useState({
    nom: '', telephone: '', medicament: '', description: '',
    ville: '', adresse: '', niveau: 'moyen'
  });

  const getLocation = () => {
    setLocating(true);
    navigator.geolocation?.getCurrentPosition(
      pos => { setUserLat(pos.coords.latitude); setUserLng(pos.coords.longitude); setLocating(false); },
      () => setLocating(false)
    );
  };

  useEffect(() => { getLocation(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1500));
    setSubmitting(false);
    setSubmitted(true);
  };

  const sel = URGENCE_TYPES.find(t => t.id === urgenceType);
  const inputStyle = { width: '100%', padding: '12px 14px', borderRadius: 12, border: '1.5px solid #e5e7eb', fontSize: 14, fontFamily: 'Poppins, sans-serif', outline: 'none' };

  if (submitted) {
    return (
      <>
        <Navbar />
        <div style={{ minHeight: '100vh', background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 20px' }}>
          <div style={{ textAlign: 'center', maxWidth: 450 }}>
            <div style={{ width: 80, height: 80, background: 'linear-gradient(135deg, #22b3c1, #0e9eb5)', borderRadius: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
              <i className="fa-solid fa-check" style={{ fontSize: 36, color: '#fff' }} />
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 12 }}>Urgence déclarée !</h1>
            <p style={{ color: '#6b7280', marginBottom: 24 }}>Votre alerte a été transmise aux pharmacies partenaires.</p>
            <div style={{ background: '#fff', borderRadius: 16, padding: '16px 20px', marginBottom: 24, border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: 12, color: '#6b7280' }}>Numéro de ticket</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#22b3c1' }}>{ticketId}</div>
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button onClick={() => window.location.reload()} style={{ padding: '12px 20px', borderRadius: 12, background: '#f3f4f6', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Nouvelle urgence</button>
              <button onClick={() => router.push('/recherche')} style={{ padding: '12px 20px', borderRadius: 12, background: '#22b3c1', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Rechercher</button>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div style={{ minHeight: '100vh', background: '#f9fafb', paddingTop: 72 }}>
        
        {/* Header */}
        <div style={{ background: 'linear-gradient(135deg, #dc2626, #b91c1c)', padding: '40px 24px', textAlign: 'center' }}>
          <div style={{ maxWidth: 700, margin: '0 auto' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.2)', borderRadius: 50, padding: '5px 14px', marginBottom: 16 }}>
              <i className="fa-solid fa-circle" style={{ fontSize: 8, color: '#fff' }} /> Urgence 24/7
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', fontWeight: 800, color: '#fff', marginBottom: 8 }}>Déclarer une urgence</h1>
            <p style={{ color: 'rgba(255,255,255,0.9)' }}>Alertez les pharmacies proches pour trouver votre médicament rapidement</p>
          </div>
        </div>

        {/* Progress */}
        <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '16px 24px' }}>
          <div style={{ maxWidth: 700, margin: '0 auto', display: 'flex', gap: 8 }}>
            {[1, 2, 3].map((s) => (
              <div key={s} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 32, height: 32, borderRadius: 16, background: step >= s ? (step > s ? '#22b3c1' : '#dc2626') : '#e5e7eb', color: step >= s ? '#fff' : '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
                  {step > s ? <i className="fa-solid fa-check" style={{ fontSize: 12 }} /> : s}
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: step >= s ? '#1f2937' : '#9ca3af' }}>
                  {s === 1 ? 'Type' : s === 2 ? 'Infos' : 'Confirmation'}
                </span>
                {s < 3 && <div style={{ flex: 1, height: 2, background: step > s ? '#22b3c1' : '#e5e7eb', marginLeft: 8 }} />}
              </div>
            ))}
          </div>
        </div>

        <div style={{ maxWidth: 700, margin: '0 auto', padding: '32px 20px 60px' }}>

          {/* Step 1 */}
          {step === 1 && (
            <>
              <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Quel est le problème ?</h2>
              <p style={{ color: '#6b7280', marginBottom: 24 }}>Choisissez la catégorie qui correspond à votre situation</p>
              
              <div style={{ display: 'grid', gap: 12, marginBottom: 28 }}>
                {URGENCE_TYPES.map(t => (
                  <div key={t.id} onClick={() => setUrgenceType(t.id)}
                    style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, background: '#fff', borderRadius: 16, border: `2px solid ${urgenceType === t.id ? t.color : '#e5e7eb'}`, cursor: 'pointer', transition: 'all 0.2s' }}>
                    <div style={{ width: 48, height: 48, borderRadius: 12, background: urgenceType === t.id ? t.color : t.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <i className={`fa-solid ${t.icon}`} style={{ fontSize: 20, color: urgenceType === t.id ? '#fff' : t.color }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, color: urgenceType === t.id ? t.color : '#1f2937' }}>{t.label}</div>
                    </div>
                    {urgenceType === t.id && <i className="fa-solid fa-check-circle" style={{ color: t.color, fontSize: 22 }} />}
                  </div>
                ))}
              </div>

              {/* Niveau */}
              <div style={{ background: '#fff', borderRadius: 16, padding: 20, marginBottom: 24, border: '1px solid #e5e7eb' }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Niveau d'urgence</h3>
                <div style={{ display: 'flex', gap: 12 }}>
                  {[
                    { val: 'critique', label: 'Critique', color: '#dc2626', desc: 'Immédiat' },
                    { val: 'moyen', label: 'Urgent', color: '#f59e0b', desc: '2h' },
                    { val: 'faible', label: 'Modéré', color: '#22b3c1', desc: 'Aujourd\'hui' }
                  ].map(n => (
                    <div key={n.val} onClick={() => setForm(p => ({ ...p, niveau: n.val }))}
                      style={{ flex: 1, padding: 12, borderRadius: 12, textAlign: 'center', border: `2px solid ${form.niveau === n.val ? n.color : '#e5e7eb'}`, background: form.niveau === n.val ? `${n.color}10` : '#fff', cursor: 'pointer' }}>
                      <div style={{ fontWeight: 800, fontSize: 16, color: n.color }}>{n.label}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{n.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              <button onClick={() => urgenceType && setStep(2)} disabled={!urgenceType}
                style={{ width: '100%', padding: 14, borderRadius: 12, background: urgenceType ? '#dc2626' : '#e5e7eb', color: '#fff', border: 'none', fontWeight: 700, cursor: urgenceType ? 'pointer' : 'not-allowed' }}>
                Continuer <i className="fa-solid fa-arrow-right" style={{ marginLeft: 8 }} />
              </button>
            </>
          )}

          {/* Step 2 */}
          {step === 2 && (
            <form onSubmit={(e) => { e.preventDefault(); setStep(3); }}>
              {sel && (
                <div style={{ background: sel.bg, borderRadius: 12, padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <i className={`fa-solid ${sel.icon}`} style={{ color: sel.color }} />
                    <span style={{ fontWeight: 600 }}>{sel.label}</span>
                    <span style={{ fontSize: 12, background: form.niveau === 'critique' ? '#dc2626' : form.niveau === 'moyen' ? '#f59e0b' : '#22b3c1', color: '#fff', padding: '2px 8px', borderRadius: 20 }}>{form.niveau}</span>
                  </div>
                  <button type="button" onClick={() => setStep(1)} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer' }}>Modifier</button>
                </div>
              )}

              <div style={{ background: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, border: '1px solid #e5e7eb' }}>
                <input required placeholder="Votre nom" value={form.nom} onChange={e => setForm(p => ({ ...p, nom: e.target.value }))} style={{ ...inputStyle, marginBottom: 12 }} />
                <input required type="tel" placeholder="Téléphone" value={form.telephone} onChange={e => setForm(p => ({ ...p, telephone: e.target.value }))} style={inputStyle} />
              </div>

              <div style={{ background: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, border: '1px solid #e5e7eb' }}>
                <input required placeholder="Médicament recherché" value={form.medicament} onChange={e => setForm(p => ({ ...p, medicament: e.target.value }))} style={{ ...inputStyle, marginBottom: 12 }} />
                <textarea placeholder="Description (optionnel)" rows={3} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} style={inputStyle} />
              </div>

              <div style={{ background: '#fff', borderRadius: 16, padding: 20, marginBottom: 24, border: '1px solid #e5e7eb' }}>
                <select required value={form.ville} onChange={e => setForm(p => ({ ...p, ville: e.target.value }))} style={{ ...inputStyle, marginBottom: 12 }}>
                  <option value="">Sélectionnez votre ville</option>
                  {WILAYA.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
                <input placeholder="Adresse / Quartier" value={form.adresse} onChange={e => setForm(p => ({ ...p, adresse: e.target.value }))} style={inputStyle} />
                <button type="button" onClick={getLocation} style={{ marginTop: 12, padding: '10px 16px', borderRadius: 10, background: userLat ? '#e0f7fa' : '#f3f4f6', border: 'none', cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className={`fa-solid ${locating ? 'fa-spinner fa-spin' : 'fa-location-crosshairs'}`} /> {userLat ? 'GPS détecté' : locating ? 'Localisation...' : 'Utiliser ma position'}
                </button>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" onClick={() => setStep(1)} style={{ padding: '14px 20px', borderRadius: 12, background: '#f3f4f6', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Retour</button>
                <button type="submit" style={{ flex: 1, padding: 14, borderRadius: 12, background: '#dc2626', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer' }}>Continuer</button>
              </div>
            </form>
          )}

          {/* Step 3 */}
          {step === 3 && (
            <>
              <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Confirmation</h2>
              <p style={{ color: '#6b7280', marginBottom: 24 }}>Vérifiez vos informations</p>

              <div style={{ background: '#fff', borderRadius: 16, padding: 20, marginBottom: 24, border: '1px solid #e5e7eb' }}>
                {[
                  { icon: 'fa-tag', label: 'Type', value: sel?.label },
                  { icon: 'fa-gauge-high', label: 'Urgence', value: form.niveau },
                  { icon: 'fa-user', label: 'Nom', value: form.nom },
                  { icon: 'fa-phone', label: 'Téléphone', value: form.telephone },
                  { icon: 'fa-pills', label: 'Médicament', value: form.medicament },
                  { icon: 'fa-location-dot', label: 'Localisation', value: form.ville }
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                    <i className={`fa-solid ${row.icon}`} style={{ width: 28, color: '#22b3c1' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{row.label}</div>
                      <div style={{ fontWeight: 600 }}>{row.value || '—'}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#fee2e2', borderRadius: 12, padding: 14, marginBottom: 24, display: 'flex', gap: 10 }}>
                <i className="fa-solid fa-circle-info" style={{ color: '#dc2626' }} />
                <p style={{ fontSize: 12, color: '#991b1b', margin: 0 }}>En cas d'urgence vitale, appelez le <strong>15</strong> (SAMU)</p>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <button onClick={() => setStep(2)} style={{ padding: '14px 20px', borderRadius: 12, background: '#f3f4f6', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Retour</button>
                <button onClick={handleSubmit} disabled={submitting} style={{ flex: 1, padding: 14, borderRadius: 12, background: submitting ? '#e5e7eb' : '#dc2626', color: '#fff', border: 'none', fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer' }}>
                  {submitting ? <><i className="fa-solid fa-spinner fa-spin" /> Envoi...</> : <>Envoyer <i className="fa-solid fa-paper-plane" style={{ marginLeft: 8 }} /></>}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}