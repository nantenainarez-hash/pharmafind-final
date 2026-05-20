'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { useAuth } from '@/hooks/useAuth';

type Section = 'profil' | 'horaires' | 'notifications' | 'securite' | 'abonnement';

const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

const initHoraires = () => JOURS.map((jour, i) => ({
  jour,
  ouvert: i < 6,
  ouverture: '08:00',
  fermeture: i < 5 ? '18:00' : '13:00',
}));

export default function ParametresPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [section, setSection] = useState<Section>('profil');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // Profil
  const [profil, setProfil] = useState({
    nom: 'Pharmacie Centrale Analakely',
    telephone: '+261 20 22 123 45',
    email: 'centrale@pharmacie.mg',
    adresse: 'Rue de France, Analakely',
    ville: 'Antananarivo',
    description: 'Pharmacie de garde disponible 6j/7. Large gamme de médicaments génériques et de marque.',
    site_web: '',
    facebook: '',
  });

  // Horaires
  const [horaires, setHoraires] = useState(initHoraires);

  // Notifications
  const [notifSettings, setNotifSettings] = useState({
    urgences: true,
    stock_critique: true,
    stock_epuise: true,
    nouveaux_avis: true,
    reservations: true,
    systeme: false,
    email_digest: 'quotidien' as 'immediat' | 'quotidien' | 'jamais',
    sms_urgences: true,
  });

  // Sécurité
  const [securite, setSecurite] = useState({ old_pwd: '', new_pwd: '', confirm_pwd: '' });
  const [pwdError, setPwdError] = useState('');

  // Abonnement
  const [plan] = useState('gratuit');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/connexion'); return; }
    if (user.role !== 'pharmacy') { router.push('/'); return; }
  }, [user, authLoading]);

  const flash = async () => {
    setSaving(true);
    await new Promise(r => setTimeout(r, 900));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2800);
  };

  const handleSaveSecurite = async () => {
    setPwdError('');
    if (!securite.old_pwd || !securite.new_pwd) { setPwdError('Veuillez remplir tous les champs.'); return; }
    if (securite.new_pwd.length < 8) { setPwdError('Le nouveau mot de passe doit faire au moins 8 caractères.'); return; }
    if (securite.new_pwd !== securite.confirm_pwd) { setPwdError('Les mots de passe ne correspondent pas.'); return; }
    await flash();
    setSecurite({ old_pwd: '', new_pwd: '', confirm_pwd: '' });
  };

  const inp: React.CSSProperties = {
    width: '100%', padding: '12px 14px', borderRadius: 12,
    background: '#fff', border: '1.5px solid #e5e7eb',
    color: '#1f2937', fontFamily: 'Poppins, sans-serif',
    fontSize: 14, outline: 'none', boxSizing: 'border-box',
    transition: 'border-color 0.2s',
  };

  const SECTIONS = [
    { id: 'profil',        icon: 'fa-building',        label: 'Profil pharmacie' },
    { id: 'horaires',      icon: 'fa-clock',           label: 'Horaires' },
    { id: 'notifications', icon: 'fa-bell',            label: 'Notifications' },
    { id: 'securite',      icon: 'fa-shield-halved',   label: 'Sécurité' },
    { id: 'abonnement',    icon: 'fa-crown',           label: 'Abonnement' },
  ] as const;

  const Toggle = ({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) => (
    <div onClick={() => onChange(!value)}
      style={{ width: 44, height: 24, borderRadius: 12, background: value ? '#22b3c1' : '#e5e7eb', position: 'relative', cursor: 'pointer', transition: 'background 0.25s', flexShrink: 0 }}>
      <div style={{ position: 'absolute', top: 3, left: value ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.25s', boxShadow: '0 1px 4px rgba(0,0,0,0.15)' }} />
    </div>
  );

  return (
    <>
      
      <div style={{ paddingTop: 72, minHeight: '100vh', background: '#f9fafb' }}>

        {/* Header */}
        <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '22px 24px' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link href="/pharmacie/tableau-de-bord"
              style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#6b7280', fontSize: 13, fontWeight: 600, textDecoration: 'none', padding: '7px 12px', borderRadius: 9, background: '#f9fafb', border: '1.5px solid #f3f4f6' }}>
              <i className="fa-solid fa-arrow-left" style={{ fontSize: 11 }} /> Tableau de bord
            </Link>
            <div style={{ flex: 1 }}>
              <h1 style={{ fontSize: 21, fontWeight: 800, color: '#1f2937', display: 'flex', alignItems: 'center', gap: 9 }}>
                <i className="fa-solid fa-gear" style={{ color: '#22b3c1' }} /> Paramètres
              </h1>
              <p style={{ color: '#6b7280', fontSize: 13 }}>Gérez votre pharmacie et vos préférences</p>
            </div>
            {saved && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 16px', borderRadius: 11, background: 'rgba(34,179,193,0.1)', color: '#22b3c1', fontSize: 13, fontWeight: 700 }}>
                <i className="fa-solid fa-circle-check" /> Modifications sauvegardées
              </div>
            )}
          </div>
        </div>

        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 24px', display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>

          {/* Sidebar */}
          <div style={{ width: 220, flexShrink: 0 }}>
            <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, overflow: 'hidden', position: 'sticky', top: 90 }}>
              {SECTIONS.map((s, i) => (
                <button key={s.id} onClick={() => setSection(s.id)}
                  style={{ width: '100%', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 11, background: section === s.id ? 'rgba(34,179,193,0.1)' : 'transparent', border: 'none', borderBottom: i < SECTIONS.length - 1 ? '1px solid #f3f4f6' : 'none', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', fontFamily: 'Poppins, sans-serif' }}>
                  <i className={`fa-solid ${s.icon}`} style={{ color: section === s.id ? '#22b3c1' : '#9ca3af', fontSize: 14, width: 18, textAlign: 'center' }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: section === s.id ? '#22b3c1' : '#374151' }}>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div style={{ flex: 1, minWidth: 300 }}>

            {/* ── PROFIL ── */}
            {section === 'profil' && (
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1f2937', marginBottom: 20 }}>Informations de la pharmacie</h2>
                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '24px', marginBottom: 16 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: '#1f2937', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-building" style={{ color: '#22b3c1' }} /> Informations générales
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Nom de la pharmacie</label>
                      <input value={profil.nom} onChange={e => setProfil(p => ({ ...p, nom: e.target.value }))} style={inp} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Téléphone</label>
                        <input value={profil.telephone} onChange={e => setProfil(p => ({ ...p, telephone: e.target.value }))} style={inp} />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Email</label>
                        <input type="email" value={profil.email} onChange={e => setProfil(p => ({ ...p, email: e.target.value }))} style={inp} />
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Adresse</label>
                        <input value={profil.adresse} onChange={e => setProfil(p => ({ ...p, adresse: e.target.value }))} style={inp} />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Ville</label>
                        <input value={profil.ville} onChange={e => setProfil(p => ({ ...p, ville: e.target.value }))} style={inp} />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Description</label>
                      <textarea value={profil.description} onChange={e => setProfil(p => ({ ...p, description: e.target.value }))} rows={3} style={{ ...inp, resize: 'vertical' as const }} />
                      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 5 }}>{profil.description.length}/300 caractères</div>
                    </div>
                  </div>
                </div>

                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '24px', marginBottom: 20 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: '#1f2937', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-share-nodes" style={{ color: '#22b3c1' }} /> Réseaux & Web
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Site web</label>
                      <div style={{ position: 'relative' }}>
                        <i className="fa-solid fa-globe" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 13 }} />
                        <input value={profil.site_web} onChange={e => setProfil(p => ({ ...p, site_web: e.target.value }))} placeholder="https://votre-pharmacie.mg" style={{ ...inp, paddingLeft: 40 }} />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Page Facebook</label>
                      <div style={{ position: 'relative' }}>
                        <i className="fa-brands fa-facebook" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#1877f2', fontSize: 13 }} />
                        <input value={profil.facebook} onChange={e => setProfil(p => ({ ...p, facebook: e.target.value }))} placeholder="https://facebook.com/votre-page" style={{ ...inp, paddingLeft: 40 }} />
                      </div>
                    </div>
                  </div>
                </div>

                <button onClick={flash} disabled={saving}
                  style={{ padding: '13px 28px', borderRadius: 13, background: saving ? '#e5e7eb' : 'linear-gradient(135deg, #22b3c1, #22b3c1)', color: '#fff', border: 'none', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, boxShadow: saving ? 'none' : '0 4px 16px rgba(90,138,0,0.3)' }}>
                  {saving ? <><i className="fa-solid fa-spinner fa-spin" /> Sauvegarde...</> : <><i className="fa-solid fa-floppy-disk" /> Sauvegarder</>}
                </button>
              </div>
            )}

            {/* ── HORAIRES ── */}
            {section === 'horaires' && (
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1f2937', marginBottom: 20 }}>Horaires d'ouverture</h2>
                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, overflow: 'hidden', marginBottom: 20 }}>
                  {horaires.map((h, i) => (
                    <div key={h.jour} style={{ padding: '16px 22px', borderBottom: i < 6 ? '1px solid #f3f4f6' : 'none', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                      <div style={{ width: 95, fontWeight: 600, color: h.ouvert ? '#1f2937' : '#9ca3af', fontSize: 14 }}>{h.jour}</div>
                      <Toggle value={h.ouvert} onChange={v => setHoraires(prev => prev.map((x, idx) => idx === i ? { ...x, ouvert: v } : x))} />
                      {h.ouvert ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                          <input type="time" value={h.ouverture} onChange={e => setHoraires(prev => prev.map((x, idx) => idx === i ? { ...x, ouverture: e.target.value } : x))}
                            style={{ padding: '8px 12px', borderRadius: 9, border: '1.5px solid #e5e7eb', color: '#1f2937', fontFamily: 'Poppins, sans-serif', fontSize: 13, outline: 'none' }} />
                          <span style={{ color: '#9ca3af', fontSize: 13 }}>→</span>
                          <input type="time" value={h.fermeture} onChange={e => setHoraires(prev => prev.map((x, idx) => idx === i ? { ...x, fermeture: e.target.value } : x))}
                            style={{ padding: '8px 12px', borderRadius: 9, border: '1.5px solid #e5e7eb', color: '#1f2937', fontFamily: 'Poppins, sans-serif', fontSize: 13, outline: 'none' }} />
                        </div>
                      ) : (
                        <span style={{ fontSize: 13, color: '#9ca3af', fontStyle: 'italic' }}>Fermé</span>
                      )}
                    </div>
                  ))}
                </div>
                <div style={{ background: 'rgba(34,179,193,0.1)', border: '1.5px solid rgba(90,138,0,0.3)', borderRadius: 13, padding: '13px 18px', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, fontSize: 13, color: '#374151' }}>
                  <i className="fa-solid fa-circle-info" style={{ color: '#22b3c1' }} />
                  Les horaires sont affichés en temps réel aux patients sur PharmaFind.
                </div>
                <button onClick={flash} disabled={saving}
                  style={{ padding: '13px 28px', borderRadius: 13, background: saving ? '#e5e7eb' : 'linear-gradient(135deg, #22b3c1, #22b3c1)', color: '#fff', border: 'none', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, boxShadow: saving ? 'none' : '0 4px 16px rgba(90,138,0,0.3)' }}>
                  {saving ? <><i className="fa-solid fa-spinner fa-spin" /> Sauvegarde...</> : <><i className="fa-solid fa-floppy-disk" /> Sauvegarder</>}
                </button>
              </div>
            )}

            {/* ── NOTIFICATIONS ── */}
            {section === 'notifications' && (
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1f2937', marginBottom: 20 }}>Préférences de notifications</h2>

                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, overflow: 'hidden', marginBottom: 16 }}>
                  <div style={{ padding: '16px 22px', background: '#f9fafb', borderBottom: '1px solid #f3f4f6' }}>
                    <h3 style={{ fontSize: 13, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Alertes en temps réel</h3>
                  </div>
                  {[
                    { key: 'urgences', icon: 'fa-triangle-exclamation', color: '#dc2626', label: 'Déclarations d\'urgence', desc: 'Être alerté quand un patient déclare une urgence près de votre pharmacie' },
                    { key: 'stock_critique', icon: 'fa-boxes-stacked', color: '#f59e0b', label: 'Stock critique (≤ 5 unités)', desc: 'Notification quand un médicament atteint un niveau critique' },
                    { key: 'stock_epuise', icon: 'fa-box-open', color: '#dc2626', label: 'Stock épuisé', desc: 'Alerte immédiate quand un médicament est à zéro' },
                    { key: 'nouveaux_avis', icon: 'fa-star', color: '#ca8a04', label: 'Nouveaux avis clients', desc: 'Notification pour chaque nouvel avis laissé sur votre fiche' },
                    { key: 'reservations', icon: 'fa-bag-shopping', color: '#7c3aed', label: 'Nouvelles réservations', desc: 'Alerte pour chaque réservation de médicament effectuée' },
                    { key: 'systeme', icon: 'fa-gear', color: '#22b3c1', label: 'Mises à jour système', desc: 'Nouveautés et annonces de la plateforme PharmaFind' },
                  ].map(item => (
                    <div key={item.key} style={{ padding: '16px 22px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 11, background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: item.color, flexShrink: 0 }}>
                        <i className={`fa-solid ${item.icon}`} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, color: '#1f2937', fontSize: 14 }}>{item.label}</div>
                        <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{item.desc}</div>
                      </div>
                      <Toggle
                        value={notifSettings[item.key as keyof typeof notifSettings] as boolean}
                        onChange={v => setNotifSettings(p => ({ ...p, [item.key]: v }))}
                      />
                    </div>
                  ))}
                </div>

                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, overflow: 'hidden', marginBottom: 16 }}>
                  <div style={{ padding: '16px 22px', background: '#f9fafb', borderBottom: '1px solid #f3f4f6' }}>
                    <h3 style={{ fontSize: 13, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Résumé par email</h3>
                  </div>
                  <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {[
                      { val: 'immediat', label: 'Immédiat', desc: 'Email pour chaque événement' },
                      { val: 'quotidien', label: 'Résumé quotidien', desc: 'Un email récapitulatif par jour à 18h' },
                      { val: 'jamais', label: 'Jamais', desc: 'Pas d\'emails de notification' },
                    ].map(opt => (
                      <label key={opt.val} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', padding: '12px 16px', borderRadius: 12, border: `1.5px solid ${notifSettings.email_digest === opt.val ? '#22b3c1' : '#f3f4f6'}`, background: notifSettings.email_digest === opt.val ? 'rgba(34,179,193,0.1)' : '#fff', transition: 'all 0.2s' }}>
                        <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${notifSettings.email_digest === opt.val ? '#22b3c1' : '#e5e7eb'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                          {notifSettings.email_digest === opt.val && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22b3c1' }} />}
                        </div>
                        <div onClick={() => setNotifSettings(p => ({ ...p, email_digest: opt.val as any }))}>
                          <div style={{ fontWeight: 600, color: '#1f2937', fontSize: 14 }}>{opt.label}</div>
                          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{opt.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '18px 22px', display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 11, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#16a34a', flexShrink: 0 }}>
                    <i className="fa-brands fa-whatsapp" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: '#1f2937', fontSize: 14 }}>SMS pour urgences critiques</div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>Recevoir un SMS sur {profil.telephone} pour les urgences de niveau critique</div>
                  </div>
                  <Toggle value={notifSettings.sms_urgences} onChange={v => setNotifSettings(p => ({ ...p, sms_urgences: v }))} />
                </div>

                <button onClick={flash} disabled={saving}
                  style={{ padding: '13px 28px', borderRadius: 13, background: saving ? '#e5e7eb' : 'linear-gradient(135deg, #22b3c1, #22b3c1)', color: '#fff', border: 'none', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, boxShadow: saving ? 'none' : '0 4px 16px rgba(90,138,0,0.3)' }}>
                  {saving ? <><i className="fa-solid fa-spinner fa-spin" /> Sauvegarde...</> : <><i className="fa-solid fa-floppy-disk" /> Sauvegarder</>}
                </button>
              </div>
            )}

            {/* ── SÉCURITÉ ── */}
            {section === 'securite' && (
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1f2937', marginBottom: 20 }}>Sécurité du compte</h2>
                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '24px', marginBottom: 16 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: '#1f2937', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-lock" style={{ color: '#22b3c1' }} /> Changer le mot de passe
                  </h3>
                  {pwdError && (
                    <div style={{ background: 'rgba(245,158,11,0.12)', border: '1.5px solid rgba(184,92,26,0.3)', color: '#f59e0b', padding: '10px 14px', borderRadius: 10, marginBottom: 16, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <i className="fa-solid fa-triangle-exclamation" /> {pwdError}
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {[
                      { key: 'old_pwd', label: 'Mot de passe actuel', ph: '••••••••' },
                      { key: 'new_pwd', label: 'Nouveau mot de passe', ph: 'Min. 8 caractères' },
                      { key: 'confirm_pwd', label: 'Confirmer le nouveau', ph: 'Retaper le mot de passe' },
                    ].map(f => (
                      <div key={f.key}>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#374151', display: 'block', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{f.label}</label>
                        <input type="password" value={securite[f.key as keyof typeof securite]} onChange={e => setSecurite(p => ({ ...p, [f.key]: e.target.value }))} placeholder={f.ph} style={inp} />
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '20px 24px', marginBottom: 20 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: '#1f2937', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-shield-halved" style={{ color: '#22b3c1' }} /> Statut du compte
                  </h3>
                  {[
                    { icon: 'fa-envelope', color: '#22b3c1', label: 'Email vérifié', val: profil.email, ok: true },
                    { icon: 'fa-phone', color: '#22b3c1', label: 'Téléphone', val: profil.telephone, ok: true },
                    { icon: 'fa-shield-halved', color: '#ca8a04', label: 'Double authentification', val: 'Non activée', ok: false },
                  ].map(item => (
                    <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderBottom: '1px solid #f3f4f6' }}>
                      <div style={{ width: 34, height: 34, borderRadius: 9, background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: item.color, fontSize: 14, flexShrink: 0 }}>
                        <i className={`fa-solid ${item.icon}`} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#1f2937' }}>{item.label}</div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{item.val}</div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: item.ok ? 'rgba(34,179,193,0.1)' : 'rgba(245,158,11,0.12)', color: item.ok ? '#22b3c1' : '#f59e0b' }}>
                        {item.ok ? '✓ Actif' : 'À activer'}
                      </span>
                    </div>
                  ))}
                </div>

                <button onClick={handleSaveSecurite} disabled={saving}
                  style={{ padding: '13px 28px', borderRadius: 13, background: saving ? '#e5e7eb' : 'linear-gradient(135deg, #22b3c1, #22b3c1)', color: '#fff', border: 'none', cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, boxShadow: saving ? 'none' : '0 4px 16px rgba(90,138,0,0.3)' }}>
                  {saving ? <><i className="fa-solid fa-spinner fa-spin" /> Sauvegarde...</> : <><i className="fa-solid fa-floppy-disk" /> Mettre à jour</>}
                </button>
              </div>
            )}

            {/* ── ABONNEMENT ── */}
            {section === 'abonnement' && (
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1f2937', marginBottom: 20 }}>Abonnement & Plan</h2>
                <div style={{ background: 'linear-gradient(135deg, #22b3c1, #22b3c1)', borderRadius: 18, padding: '24px', color: '#fff', marginBottom: 16, position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: -20, right: -20, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
                  <div style={{ position: 'relative' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                      <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: 10, padding: '7px 14px', fontSize: 13, fontWeight: 700 }}>
                        Plan actuel : <strong>{plan === 'gratuit' ? 'Gratuit' : 'Pro'}</strong>
                      </div>
                    </div>
                    <h3 style={{ fontSize: 22, fontWeight: 900, marginBottom: 8 }}>
                      {plan === 'gratuit' ? 'Passez à PharmaFind Pro !' : 'Vous êtes Pro ✓'}
                    </h3>
                    <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, lineHeight: 1.6, marginBottom: 16 }}>
                      Débloquez les statistiques avancées, les alertes urgences prioritaires, l'export CSV et bien plus.
                    </p>
                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                      {['Illimité de médicaments', 'Alertes SMS', 'Statistiques avancées', 'Support prioritaire', 'Export de données'].map(f => (
                        <span key={f} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>
                          <i className="fa-solid fa-check" style={{ fontSize: 11 }} /> {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                  {[
                    { name: 'Gratuit', price: '0', period: '/mois', features: ['Jusqu\'à 50 médicaments', 'Alertes basiques', '1 pharmacie', 'Support email'], current: plan === 'gratuit', color: '#22b3c1' },
                    { name: 'Pro', price: '25 000', period: 'Ar/mois', features: ['Médicaments illimités', 'Alertes SMS + email', 'Statistiques avancées', 'Support prioritaire 24h', 'Export CSV/PDF', 'Multi-pharmacies'], current: plan === 'pro', color: '#22b3c1', highlight: true },
                  ].map(p => (
                    <div key={p.name} style={{ background: '#fff', border: `2px solid ${p.highlight ? '#22b3c1' : '#f3f4f6'}`, borderRadius: 18, padding: '22px', position: 'relative', boxShadow: p.highlight ? '0 8px 30px rgba(90,138,0,0.15)' : 'none' }}>
                      {p.highlight && <div style={{ position: 'absolute', top: -10, left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(135deg, #22b3c1, #22b3c1)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '3px 12px', borderRadius: 20, textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>Recommandé</div>}
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#1f2937', marginBottom: 4 }}>{p.name}</div>
                      <div style={{ marginBottom: 16 }}>
                        <span style={{ fontSize: 26, fontWeight: 900, color: p.color }}>{p.price}</span>
                        <span style={{ fontSize: 13, color: '#6b7280', marginLeft: 3 }}>{p.period}</span>
                      </div>
                      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 18 }}>
                        {p.features.map(f => (
                          <li key={f} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#374151' }}>
                            <i className="fa-solid fa-check" style={{ color: p.color, fontSize: 10 }} /> {f}
                          </li>
                        ))}
                      </ul>
                      <button style={{ width: '100%', padding: '11px', borderRadius: 11, background: p.current ? '#f9fafb' : (p.highlight ? 'linear-gradient(135deg, #22b3c1, #22b3c1)' : '#f9fafb'), color: p.current ? '#6b7280' : (p.highlight ? '#fff' : '#374151'), border: `1.5px solid ${p.current ? '#e5e7eb' : (p.highlight ? 'transparent' : '#e5e7eb')}`, cursor: p.current ? 'default' : 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 13, boxShadow: p.highlight && !p.current ? '0 4px 14px rgba(90,138,0,0.3)' : 'none' }}>
                        {p.current ? 'Plan actuel' : 'Choisir ce plan'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
