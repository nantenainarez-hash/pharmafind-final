'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage() {
  const router = useRouter();
  const { login, user } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd,  setShowPwd]  = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [focused,  setFocused]  = useState<string | null>(null);
  const [success,  setSuccess]  = useState('');

  useEffect(() => {
    if (user) {
      if (user.role === 'pharmacy') router.push('/pharmacie/tableau-de-bord');
      else if (user.role === 'admin') router.push('/pharmacie/tableau-de-bord');
      else router.push('/');
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const data: any = await login(username.trim(), password);
      const u = data?.user ?? JSON.parse(localStorage.getItem('pharmafind_user') || '{}');
      if (u?.role === 'pharmacy') {
        setSuccess('Connexion réussie ! Redirection vers votre espace...');
        setTimeout(() => router.push('/pharmacie/tableau-de-bord'), 800);
      } else if (u?.role === 'admin') {
        setSuccess('Connexion admin réussie !');
        setTimeout(() => router.push('/pharmacie/tableau-de-bord'), 800);
      } else {
        setSuccess('Connexion réussie !');
        setTimeout(() => router.push('/'), 800);
      }
    } catch (err: any) {
      let msg = 'Identifiants incorrects.';
      try {
        const parsed = JSON.parse(err.message);
        msg = parsed.non_field_errors?.[0] || parsed.detail || msg;
      } catch {
        if (err.message?.includes('400')) msg = 'Nom d\'utilisateur ou mot de passe incorrect.';
        else if (err.message?.includes('401')) msg = 'Compte non autorisé.';
        else if (err.message?.includes('500')) msg = 'Erreur serveur. Vérifiez que le backend est démarré.';
        else msg = err.message || msg;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inpStyle = (name: string): React.CSSProperties => ({
    width: '100%',
    padding: '14px 16px 14px 46px',
    borderRadius: 14,
    background: focused === name ? '#fff' : '#f8fafc',
    border: `1.5px solid ${focused === name ? '#22b3c1' : error ? '#fca5a5' : '#e2e8f0'}`,
    color: '#0f172a',
    fontSize: 15,
    fontFamily: 'Poppins,sans-serif',
    outline: 'none',
    boxSizing: 'border-box' as const,
    boxShadow: focused === name ? '0 0 0 4px rgba(34,179,193,0.1)' : 'none',
    transition: 'all .2s',
  });

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeUp { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes blob1 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(30px,-20px) scale(1.05)} }
        @keyframes blob2 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(-25px,15px) scale(.96)} }
        .login-card { animation: fadeUp .6s cubic-bezier(.16,1,.3,1) both; }
        .submit-btn:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 16px 40px rgba(34,179,193,.5)!important; }
        .demo-btn:hover { background:rgba(34,179,193,.18)!important; transform:translateY(-1px); }
        @media(max-width:900px){ .left-panel{display:none!important} }
      ` }} />

      <div style={{ minHeight:'100vh', display:'flex', position:'relative', overflow:'hidden', background:'linear-gradient(145deg,#060d18 0%,#0c1f38 50%,#091220 100%)' }}>

        {/* Blobs */}
        <div style={{ position:'absolute', width:600, height:600, borderRadius:'50%', background:'rgba(34,179,193,.08)', top:-200, left:-200, filter:'blur(80px)', animation:'blob1 18s ease-in-out infinite', pointerEvents:'none' }} />
        <div style={{ position:'absolute', width:400, height:400, borderRadius:'50%', background:'rgba(16,185,129,.06)', bottom:-100, right:-100, filter:'blur(70px)', animation:'blob2 22s ease-in-out infinite', pointerEvents:'none' }} />
        <div style={{ position:'absolute', inset:0, opacity:.02, backgroundImage:'linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)', backgroundSize:'60px 60px', pointerEvents:'none' }} />

        {/* LEFT PANEL */}
        <div className="left-panel" style={{ flex:'1 1 0', display:'flex', flexDirection:'column', justifyContent:'center', padding:'60px 60px 60px 80px', position:'relative', zIndex:1 }}>
          <Link href="/" style={{ display:'inline-flex', alignItems:'center', gap:10, textDecoration:'none', marginBottom:64 }}>
            <div style={{ width:40, height:40, borderRadius:13, background:'linear-gradient(135deg,#22b3c1,#1a8d99)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:17, color:'#fff', boxShadow:'0 4px 16px rgba(34,179,193,.45)' }}>
              <i className="fa-solid fa-plus" />
            </div>
            <div>
              <div style={{ fontSize:18, fontWeight:900, color:'#fff', letterSpacing:'-0.03em' }}>Pharma<span style={{ color:'#22b3c1' }}>Find</span></div>
              <div style={{ fontSize:10, color:'rgba(255,255,255,.35)', fontWeight:600, letterSpacing:'.1em', textTransform:'uppercase' }}>Madagascar</div>
            </div>
          </Link>

          <h2 style={{ fontSize:'clamp(2rem,3.5vw,3rem)', fontWeight:900, color:'#fff', letterSpacing:'-0.04em', lineHeight:1.1, marginBottom:20 }}>
            Bienvenue<br /><span style={{ color:'#22b3c1' }}>sur PharmaFind</span>
          </h2>
          <p style={{ color:'rgba(255,255,255,.42)', fontSize:15.5, lineHeight:1.85, maxWidth:380, marginBottom:48 }}>
            Trouvez vos médicaments, commandez en ligne et récupérez-les dans la pharmacie la plus proche.
          </p>

          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            {[
              { icon:'fa-bolt',             title:'Résultats instantanés',     desc:'Disponibilités en temps réel',              c:'#f59e0b' },
              { icon:'fa-map-location-dot', title:'Carte interactive',         desc:'Toutes les pharmacies d\'Antananarivo',      c:'#22b3c1' },
              { icon:'fa-bag-shopping',     title:'Commande en ligne',         desc:'Commander et uploader votre ordonnance',    c:'#10b981' },
              { icon:'fa-house-medical',    title:'Espace pharmacien',         desc:'Gérez votre stock et vos commandes',         c:'#7c3aed' },
            ].map((item, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:14 }}>
                <div style={{ width:42, height:42, borderRadius:13, background:item.c+'18', border:`1px solid ${item.c}30`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:17, color:item.c, flexShrink:0 }}>
                  <i className={`fa-solid ${item.icon}`} />
                </div>
                <div>
                  <div style={{ fontSize:13.5, fontWeight:700, color:'rgba(255,255,255,.82)' }}>{item.title}</div>
                  <div style={{ fontSize:12, color:'rgba(255,255,255,.35)', marginTop:2 }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT PANEL — formulaire */}
        <div style={{ flex:'0 0 480px', display:'flex', alignItems:'center', justifyContent:'center', padding:'40px 40px 40px 20px', position:'relative', zIndex:1 }}>
          <div className="login-card" style={{ width:'100%', maxWidth:440 }}>
            <div style={{ background:'rgba(255,255,255,.97)', backdropFilter:'blur(24px)', borderRadius:28, padding:'44px 40px', boxShadow:'0 40px 100px rgba(0,0,0,.4), 0 0 0 1px rgba(255,255,255,.08)' }}>

              {/* Header */}
              <div style={{ textAlign:'center', marginBottom:32 }}>
                <div style={{ width:64, height:64, borderRadius:20, background:'linear-gradient(135deg,#22b3c1,#1a9eb0)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:26, color:'#fff', margin:'0 auto 16px', boxShadow:'0 10px 28px rgba(34,179,193,.45)' }}>
                  <i className="fa-solid fa-right-to-bracket" />
                </div>
                <h1 style={{ fontSize:24, fontWeight:900, color:'#0f172a', letterSpacing:'-0.04em', marginBottom:6 }}>Connexion</h1>
                <p style={{ color:'#64748b', fontSize:14 }}>Accédez à votre espace personnel</p>
              </div>

              {/* Erreur */}
              {error && (
                <div style={{ background:'#fef2f2', border:'1.5px solid #fecaca', borderRadius:14, padding:'13px 16px', marginBottom:20, display:'flex', alignItems:'flex-start', gap:10 }}>
                  <i className="fa-solid fa-circle-xmark" style={{ color:'#ef4444', fontSize:15, marginTop:1, flexShrink:0 }} />
                  <span style={{ fontSize:13, color:'#dc2626', lineHeight:1.55 }}>{error}</span>
                </div>
              )}

              {/* Succès */}
              {success && (
                <div style={{ background:'#f0fdf4', border:'1.5px solid #bbf7d0', borderRadius:14, padding:'13px 16px', marginBottom:20, display:'flex', alignItems:'center', gap:10 }}>
                  <i className="fa-solid fa-circle-check" style={{ color:'#16a34a', fontSize:15, flexShrink:0 }} />
                  <span style={{ fontSize:13, color:'#15803d', fontWeight:600 }}>{success}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:20 }}>
                {/* Identifiant */}
                <div>
                  <label style={{ display:'block', fontSize:11.5, fontWeight:800, color:'#475569', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:8 }}>Identifiant</label>
                  <div style={{ position:'relative' }}>
                    <div style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', width:20, height:20, borderRadius:7, background:focused==='username'?'rgba(34,179,193,.12)':'#f1f5f9', display:'flex', alignItems:'center', justifyContent:'center', transition:'all .2s' }}>
                      <i className="fa-solid fa-user" style={{ fontSize:10, color:focused==='username'?'#22b3c1':'#94a3b8' }} />
                    </div>
                    <input type="text" value={username}
                      onChange={e => { setUsername(e.target.value); setError(''); setSuccess(''); }}
                      onFocus={() => setFocused('username')} onBlur={() => setFocused(null)}
                      placeholder="votre_identifiant" autoComplete="username"
                      style={inpStyle('username')} />
                  </div>
                </div>

                {/* Mot de passe */}
                <div>
                  <label style={{ display:'block', fontSize:11.5, fontWeight:800, color:'#475569', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:8 }}>Mot de passe</label>
                  <div style={{ position:'relative' }}>
                    <div style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', width:20, height:20, borderRadius:7, background:focused==='password'?'rgba(34,179,193,.12)':'#f1f5f9', display:'flex', alignItems:'center', justifyContent:'center', transition:'all .2s' }}>
                      <i className="fa-solid fa-key" style={{ fontSize:10, color:focused==='password'?'#22b3c1':'#94a3b8' }} />
                    </div>
                    <input type={showPwd?'text':'password'} value={password}
                      onChange={e => { setPassword(e.target.value); setError(''); setSuccess(''); }}
                      onFocus={() => setFocused('password')} onBlur={() => setFocused(null)}
                      placeholder="••••••••" autoComplete="current-password"
                      style={{ ...inpStyle('password'), paddingRight:46 }} />
                    <button type="button" onClick={() => setShowPwd(!showPwd)}
                      style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#94a3b8', cursor:'pointer', fontSize:16, padding:0 }}>
                      <i className={`fa-regular ${showPwd?'fa-eye-slash':'fa-eye'}`} />
                    </button>
                  </div>
                </div>

                {/* Bouton */}
                <button type="submit" disabled={loading} className="submit-btn"
                  style={{ padding:'15px', borderRadius:16, background:loading?'#94a3b8':'linear-gradient(135deg,#22b3c1,#1a9eb0)', color:'#fff', border:'none', cursor:loading?'not-allowed':'pointer', fontFamily:'Poppins,sans-serif', fontWeight:800, fontSize:15.5, display:'flex', alignItems:'center', justifyContent:'center', gap:10, marginTop:4, boxShadow:'0 8px 24px rgba(34,179,193,.42)', transition:'all .25s' }}>
                  {loading
                    ? <><i className="fa-solid fa-spinner" style={{ animation:'spin 1s linear infinite' }} /> Connexion...</>
                    : <><i className="fa-solid fa-arrow-right-to-bracket" /> Se connecter</>}
                </button>
              </form>

              {/* Comptes demo */}
              <div style={{ marginTop:22, padding:'14px 16px', borderRadius:14, background:'#f0fdff', border:'1.5px solid rgba(34,179,193,.2)' }}>
                <div style={{ fontSize:10.5, fontWeight:800, color:'#0e7490', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:10, display:'flex', alignItems:'center', gap:6 }}>
                  <i className="fa-solid fa-flask" style={{ fontSize:10 }} /> Comptes de démonstration
                </div>
                <div style={{ display:'flex', gap:7, flexWrap:'wrap' }}>
                  {[
                    { label:'Admin',      user:'admin',  pwd:'admin1234',  ic:'fa-crown',        c:'#7c3aed' },
                    { label:'Pharmacien', user:'pharma1',pwd:'pharma1234', ic:'fa-house-medical', c:'#22b3c1' },
                    { label:'Client',     user:'client1',pwd:'client1234', ic:'fa-user',          c:'#10b981' },
                  ].map((d, i) => (
                    <button key={i} className="demo-btn" onClick={() => { setUsername(d.user); setPassword(d.pwd); setError(''); }}
                      style={{ fontSize:12, fontWeight:700, padding:'6px 12px', borderRadius:10, background:`${d.c}12`, border:`1.5px solid ${d.c}25`, color:d.c, cursor:'pointer', fontFamily:'Poppins,sans-serif', display:'flex', alignItems:'center', gap:6, transition:'all .2s' }}>
                      <i className={`fa-solid ${d.ic}`} style={{ fontSize:10 }} />
                      {d.label} <span style={{ opacity:.55, fontWeight:500 }}>{d.user}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Liens */}
              <div style={{ textAlign:'center', marginTop:22, paddingTop:18, borderTop:'1px solid #f1f5f9', display:'flex', flexDirection:'column', gap:10 }}>
                <p style={{ color:'#64748b', fontSize:13.5 }}>
                  Pas encore de compte ?{' '}
                  <Link href="/inscription" style={{ color:'#22b3c1', fontWeight:800, textDecoration:'none' }}>S&apos;inscrire</Link>
                </p>
                <p style={{ color:'#64748b', fontSize:13.5 }}>
                  Pharmacien ?{' '}
                  <Link href="/pharmacie/inscription" style={{ color:'#22b3c1', fontWeight:800, textDecoration:'none' }}>Espace pharmacie →</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
