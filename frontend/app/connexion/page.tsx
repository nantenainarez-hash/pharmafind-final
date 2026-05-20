'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) { setError('Veuillez remplir tous les champs.'); return; }
    setLoading(true); setError('');
    try {
      const data: any = await login(username, password);
      const user: any = data?.user ?? JSON.parse(localStorage.getItem('pharmafind_user') || '{}');
      if (user?.role === 'pharmacy') router.push('/pharmacie/tableau-de-bord');
      else router.push('/');
    } catch (err: any) {
      try {
        const msg = JSON.parse(err.message);
        setError(msg.non_field_errors?.[0] || 'Identifiants invalides.');
      } catch { setError('Erreur de connexion. Vérifiez vos identifiants.'); }
    } finally { setLoading(false); }
  };

  return (
    <>
      <Navbar />
      <div style={{ minHeight: '100vh', background: '#f9fafb', paddingTop: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>

        {/* Woox-style bg decoration */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 260, background: 'linear-gradient(135deg, #22b3c1 0%, #1a8d99 100%)', zIndex: 0 }} />

        <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 460, padding: '0 24px 60px' }}>
          <div style={{ textAlign: 'center', marginBottom: 28, marginTop: 40 }}>
            <div style={{ width: 72, height: 72, borderRadius: 20, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#fff', margin: '0 auto 16px', border: '2px solid rgba(255,255,255,0.3)' }}>
              <i className="fa-solid fa-lock" />
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: '#fff', marginBottom: 6 }}>Connexion</h1>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>Accédez à votre espace personnel</p>
          </div>

          <div style={{ background: '#fff', borderRadius: 16, padding: '36px 36px 28px', boxShadow: '0 20px 60px rgba(0,0,0,0.12)' }}>
            {error && (
              <div style={{ background: '#fef2f2', border: '1px solid rgba(239,68,68,0.25)', color: '#dc2626', padding: '12px 16px', borderRadius: 10, marginBottom: 20, fontSize: 14, display: 'flex', alignItems: 'center', gap: 9 }}>
                <i className="fa-solid fa-triangle-exclamation" /> {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 7 }}>
                  Identifiant
                </label>
                <div style={{ position: 'relative' }}>
                  <i className="fa-solid fa-user" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 13 }} />
                  <input type="text" value={username} onChange={e => { setUsername(e.target.value); setError(''); }}
                    placeholder="votre_identifiant"
                    style={{ width: '100%', padding: '12px 14px 12px 40px', borderRadius: 10, background: '#f9fafb', border: '1.5px solid #e5e7eb', color: '#1f2937', fontSize: 14, fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s' }}
                    onFocus={e => (e.target.style.borderColor = '#22b3c1')}
                    onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 7 }}>
                  Mot de passe
                </label>
                <div style={{ position: 'relative' }}>
                  <i className="fa-solid fa-key" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 13 }} />
                  <input type={showPwd ? 'text' : 'password'} value={password}
                    onChange={e => { setPassword(e.target.value); setError(''); }}
                    placeholder="••••••••"
                    style={{ width: '100%', padding: '12px 44px 12px 40px', borderRadius: 10, background: '#f9fafb', border: '1.5px solid #e5e7eb', color: '#1f2937', fontSize: 14, fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s' }}
                    onFocus={e => (e.target.style.borderColor = '#22b3c1')}
                    onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
                  <button type="button" onClick={() => setShowPwd(!showPwd)}
                    style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 15 }}>
                    <i className={`fa-regular ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`} />
                  </button>
                </div>
              </div>

              <button type="submit" disabled={loading}
                style={{ padding: '13px', borderRadius: 25, background: loading ? '#9ca3af' : '#22b3c1', color: '#fff', border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 600, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 4, transition: 'all 0.2s', boxShadow: loading ? 'none' : '0 4px 16px rgba(34,179,193,0.35)' }}>
                {loading
                  ? <><i className="fa-solid fa-spinner fa-spin" /> Connexion...</>
                  : <><i className="fa-solid fa-arrow-right-to-bracket" /> Se connecter</>}
              </button>
            </form>

            <div style={{ background: '#e0f7fa', borderRadius: 10, padding: '11px 15px', marginTop: 18, fontSize: 12, color: '#0e7490', lineHeight: 1.7 }}>
              <strong>Compte démo :</strong> <code>admin</code> / <code>admin1234</code><br />
              <span style={{ opacity: 0.8 }}>Lancez d&apos;abord <code>python manage.py seed_data</code></span>
            </div>

            <div style={{ textAlign: 'center', marginTop: 22, paddingTop: 20, borderTop: '1px solid #f3f4f6' }}>
              <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 8 }}>
                Pas encore de compte ?{' '}
                <Link href="/inscription" style={{ color: '#22b3c1', fontWeight: 700 }}>S&apos;inscrire</Link>
              </p>
              <p style={{ color: '#6b7280', fontSize: 14 }}>
                Vous êtes une pharmacie ?{' '}
                <Link href="/pharmacie/inscription" style={{ color: '#22b3c1', fontWeight: 700 }}>Espace pharmacie</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
