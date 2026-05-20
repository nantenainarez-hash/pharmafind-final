'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/hooks/useAuth';
import { auth } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [form, setForm] = useState({ first_name: '', last_name: '', username: '', email: '', password: '', confirm: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(p => ({ ...p, [k]: e.target.value })); setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username || !form.email || !form.password) { setError('Veuillez remplir tous les champs.'); return; }
    if (form.password !== form.confirm) { setError('Les mots de passe ne correspondent pas.'); return; }
    if (form.password.length < 8) { setError('Mot de passe : 8 caractères minimum.'); return; }
    setLoading(true); setError('');
    try {
      await auth.register({ ...form, password2: form.confirm, role: 'client' });
      refresh(); setSuccess(true);
      setTimeout(() => router.push('/'), 1800);
    } catch (err: any) {
      try {
        const msg = JSON.parse(err.message);
        const key = Object.keys(msg)[0];
        setError(`${key} : ${Array.isArray(msg[key]) ? msg[key][0] : msg[key]}`);
      } catch { setError("Erreur lors de l'inscription."); }
    } finally { setLoading(false); }
  };

  const inp = (extra?: React.CSSProperties): React.CSSProperties => ({
    width: '100%', padding: '12px 14px', borderRadius: 10,
    background: '#f9fafb', border: '1.5px solid #e5e7eb',
    color: '#1f2937', fontSize: 14, fontFamily: 'Poppins, sans-serif',
    outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s',
    ...extra,
  });

  return (
    <>
      <Navbar />
      <div style={{ minHeight: '100vh', background: '#f9fafb', paddingTop: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 240, background: 'linear-gradient(135deg, #22b3c1 0%, #1a8d99 100%)', zIndex: 0 }} />

        <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 500, padding: '0 24px 60px' }}>
          <div style={{ textAlign: 'center', marginBottom: 24, marginTop: 40 }}>
            <div style={{ width: 68, height: 68, borderRadius: 18, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, color: '#fff', margin: '0 auto 14px', border: '2px solid rgba(255,255,255,0.3)' }}>
              <i className="fa-solid fa-user-plus" />
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: '#fff', marginBottom: 6 }}>Créer un compte</h1>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>Rejoignez PharmaFind Madagascar</p>
          </div>

          <div style={{ background: '#fff', borderRadius: 16, padding: '32px 32px 24px', boxShadow: '0 20px 60px rgba(0,0,0,0.12)' }}>
            {success && (
              <div style={{ background: '#d1fae5', border: '1px solid rgba(16,185,129,0.3)', color: '#059669', padding: '12px 16px', borderRadius: 10, marginBottom: 18, fontSize: 14, display: 'flex', alignItems: 'center', gap: 9 }}>
                <i className="fa-solid fa-circle-check" /> Compte créé avec succès ! Redirection...
              </div>
            )}
            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid rgba(239,68,68,0.25)', color: '#dc2626', padding: '12px 16px', borderRadius: 10, marginBottom: 18, fontSize: 14, display: 'flex', alignItems: 'center', gap: 9 }}>
                <i className="fa-solid fa-triangle-exclamation" /> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Prénom</label>
                  <input type="text" value={form.first_name} onChange={set('first_name')} placeholder="Jean" style={inp()} onFocus={e => (e.target.style.borderColor = '#22b3c1')} onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Nom</label>
                  <input type="text" value={form.last_name} onChange={set('last_name')} placeholder="Rakoto" style={inp()} onFocus={e => (e.target.style.borderColor = '#22b3c1')} onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
                </div>
              </div>

              {[
                { k: 'username', label: 'Identifiant *', ph: 'jrakoto', type: 'text', icon: 'fa-at' },
                { k: 'email',    label: 'Email *',        ph: 'votre@email.com', type: 'email', icon: 'fa-envelope' },
              ].map(f => (
                <div key={f.k}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>{f.label}</label>
                  <div style={{ position: 'relative' }}>
                    <i className={`fa-solid ${f.icon}`} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 12 }} />
                    <input type={f.type} value={form[f.k as keyof typeof form]} onChange={set(f.k as keyof typeof form)} placeholder={f.ph} style={inp({ paddingLeft: 38 })} onFocus={e => (e.target.style.borderColor = '#22b3c1')} onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
                  </div>
                </div>
              ))}

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Mot de passe *</label>
                <div style={{ position: 'relative' }}>
                  <i className="fa-solid fa-key" style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 12 }} />
                  <input type={showPwd ? 'text' : 'password'} value={form.password} onChange={set('password')} placeholder="Min. 8 caractères" style={inp({ paddingLeft: 38, paddingRight: 44 })} onFocus={e => (e.target.style.borderColor = '#22b3c1')} onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
                  <button type="button" onClick={() => setShowPwd(!showPwd)} style={{ position: 'absolute', right: 13, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 14 }}>
                    <i className={`fa-regular ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`} />
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Confirmer *</label>
                <div style={{ position: 'relative' }}>
                  <i className="fa-solid fa-shield-halved" style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 12 }} />
                  <input type={showPwd ? 'text' : 'password'} value={form.confirm} onChange={set('confirm')} placeholder="••••••••" style={inp({ paddingLeft: 38 })} onFocus={e => (e.target.style.borderColor = '#22b3c1')} onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
                </div>
              </div>

              <button type="submit" disabled={loading}
                style={{ padding: '13px', borderRadius: 25, background: loading ? '#9ca3af' : '#22b3c1', color: '#fff', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 4, boxShadow: loading ? 'none' : '0 4px 16px rgba(34,179,193,0.35)', transition: 'all 0.2s' }}>
                {loading ? <><i className="fa-solid fa-spinner fa-spin" /> Création...</> : <><i className="fa-solid fa-user-plus" /> Créer mon compte</>}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 20, paddingTop: 18, borderTop: '1px solid #f3f4f6' }}>
              <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 7 }}>
                Déjà un compte ? <Link href="/connexion" style={{ color: '#22b3c1', fontWeight: 700 }}>Se connecter</Link>
              </p>
              <p style={{ color: '#6b7280', fontSize: 14 }}>
                Vous êtes une pharmacie ? <Link href="/pharmacie/inscription" style={{ color: '#22b3c1', fontWeight: 700 }}>Espace pharmacie</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
