'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/api';

type Role = 'client' | 'pharmacy';

export default function InscriptionPage() {
  const router = useRouter();
  const [role, setRole]           = useState<Role>('client');
  const [step, setStep]           = useState(1); // 1=info, 2=mot de passe
  const [focused, setFocused]     = useState<string | null>(null);
  const [showPwd, setShowPwd]     = useState(false);
  const [showPwd2, setShowPwd2]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState(false);

  const [form, setForm] = useState({
    username: '', email: '', first_name: '', last_name: '', phone: '',
    password: '', password2: '',
  });

  const set = (k: string, v: string) => {
    setForm(p => ({ ...p, [k]: v }));
    setError('');
  };

  const validateStep1 = () => {
    if (!form.first_name.trim()) { setError('Le prénom est requis.'); return false; }
    if (!form.last_name.trim())  { setError('Le nom est requis.'); return false; }
    if (!form.username.trim())   { setError('L\'identifiant est requis.'); return false; }
    if (form.username.length < 3){ setError('L\'identifiant doit faire au moins 3 caractères.'); return false; }
    if (!form.email.trim())      { setError('L\'email est requis.'); return false; }
    if (!form.email.includes('@')){ setError('Email invalide.'); return false; }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (validateStep1()) { setStep(2); setError(''); }
      return;
    }
    // Step 2
    if (!form.password)              { setError('Le mot de passe est requis.'); return; }
    if (form.password.length < 8)    { setError('Minimum 8 caractères.'); return; }
    if (form.password !== form.password2){ setError('Les mots de passe ne correspondent pas.'); return; }

    setLoading(true); setError('');
    try {
      await auth.register({
        username:   form.username,
        email:      form.email,
        first_name: form.first_name,
        last_name:  form.last_name,
        phone:      form.phone,
        password:   form.password,
        password2:  form.password2,
        role,
      });
      setSuccess(true);
      setTimeout(() => {
        router.push(role === 'pharmacy' ? '/pharmacie/inscription' : '/');
      }, 2000);
    } catch (err: any) {
      let msg = 'Erreur lors de l\'inscription.';
      try {
        const p = JSON.parse(err.message);
        if (p.username)  msg = 'Ce nom d\'utilisateur est déjà pris.';
        else if (p.email) msg = 'Cet email est déjà utilisé.';
        else msg = Object.values(p).flat().join(' ') || msg;
      } catch { msg = err.message || msg; }
      setError(msg);
    } finally { setLoading(false); }
  };

  const inp = (name: string, extra?: React.CSSProperties): React.CSSProperties => ({
    width: '100%', padding: '13px 16px 13px 44px', borderRadius: 13,
    background: focused === name ? '#fff' : '#f8fafc',
    border: `1.5px solid ${focused === name ? '#22b3c1' : '#e2e8f0'}`,
    color: '#0f172a', fontSize: 14.5, fontFamily: 'Poppins,sans-serif',
    outline: 'none', boxSizing: 'border-box' as const,
    boxShadow: focused === name ? '0 0 0 3px rgba(34,179,193,0.12)' : 'none',
    transition: 'all .2s', ...extra,
  });

  if (success) return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(145deg,#060d18,#0c1f38)', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div style={{ background:'#fff', borderRadius:28, padding:'48px 40px', textAlign:'center', maxWidth:420, width:'100%', boxShadow:'0 40px 100px rgba(0,0,0,.4)' }}>
        <div style={{ width:72, height:72, borderRadius:22, background:'linear-gradient(135deg,#22b3c1,#10b981)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:32, color:'#fff', margin:'0 auto 20px', boxShadow:'0 10px 28px rgba(34,179,193,.4)' }}>
          <i className="fa-solid fa-circle-check" />
        </div>
        <h2 style={{ fontSize:24, fontWeight:900, color:'#0f172a', marginBottom:12 }}>Compte créé !</h2>
        <p style={{ color:'#64748b', fontSize:15, lineHeight:1.7, marginBottom:24 }}>
          {role === 'pharmacy'
            ? 'Votre compte est créé. Complétez maintenant l\'inscription de votre pharmacie.'
            : 'Bienvenue sur PharmaFind ! Redirection en cours...'}
        </p>
        <div style={{ width:'100%', height:4, background:'#f1f5f9', borderRadius:2, overflow:'hidden' }}>
          <div style={{ height:'100%', background:'linear-gradient(90deg,#22b3c1,#10b981)', animation:'progress 2s linear forwards', borderRadius:2 }} />
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: '@keyframes progress{from{width:0}to{width:100%}}' }} />
    </div>
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .reg-card{animation:fadeUp .6s cubic-bezier(.16,1,.3,1) both}
        .role-btn:hover{transform:translateY(-2px)!important}
        .step-content{animation:fadeUp .4s ease both}
      ` }} />

      <div style={{ minHeight:'100vh', background:'linear-gradient(145deg,#060d18 0%,#0c1f38 50%,#091220 100%)', display:'flex', alignItems:'center', justifyContent:'center', padding:'40px 20px', position:'relative', overflow:'hidden' }}>

        {/* Blobs */}
        <div style={{ position:'absolute', width:500, height:500, borderRadius:'50%', background:'rgba(34,179,193,.07)', top:-150, left:-150, filter:'blur(80px)', pointerEvents:'none' }} />
        <div style={{ position:'absolute', width:400, height:400, borderRadius:'50%', background:'rgba(124,58,237,.05)', bottom:-100, right:-100, filter:'blur(70px)', pointerEvents:'none' }} />

        <div className="reg-card" style={{ width:'100%', maxWidth:500 }}>
          {/* Logo */}
          <div style={{ textAlign:'center', marginBottom:24 }}>
            <Link href="/" style={{ display:'inline-flex', alignItems:'center', gap:10, textDecoration:'none' }}>
              <div style={{ width:38, height:38, borderRadius:12, background:'linear-gradient(135deg,#22b3c1,#1a8d99)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, color:'#fff' }}>
                <i className="fa-solid fa-plus" />
              </div>
              <span style={{ fontSize:18, fontWeight:900, color:'#fff' }}>Pharma<span style={{ color:'#22b3c1' }}>Find</span></span>
            </Link>
          </div>

          <div style={{ background:'rgba(255,255,255,.97)', borderRadius:28, padding:'40px 36px', boxShadow:'0 40px 100px rgba(0,0,0,.4), 0 0 0 1px rgba(255,255,255,.08)' }}>

            {/* Header */}
            <div style={{ textAlign:'center', marginBottom:28 }}>
              <h1 style={{ fontSize:24, fontWeight:900, color:'#0f172a', marginBottom:6 }}>Créer un compte</h1>
              <p style={{ color:'#64748b', fontSize:14 }}>Rejoignez PharmaFind gratuitement</p>
            </div>

            {/* Choix du rôle */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:28 }}>
              {([
                { r:'client',   icon:'fa-user',          label:'Client',      desc:'Chercher des médicaments', c:'#22b3c1' },
                { r:'pharmacy', icon:'fa-house-medical',  label:'Pharmacien',  desc:'Gérer ma pharmacie',       c:'#7c3aed' },
              ] as { r:Role; icon:string; label:string; desc:string; c:string }[]).map(opt => (
                <button key={opt.r} type="button" className="role-btn"
                  onClick={() => { setRole(opt.r); setError(''); }}
                  style={{
                    padding:'14px 12px', borderRadius:14, cursor:'pointer', textAlign:'center', fontFamily:'Poppins,sans-serif',
                    border:`2px solid ${role===opt.r ? opt.c : '#e2e8f0'}`,
                    background:role===opt.r ? `${opt.c}10` : '#f8fafc',
                    transition:'all .2s',
                  }}>
                  <i className={`fa-solid ${opt.icon}`} style={{ fontSize:20, color:role===opt.r?opt.c:'#94a3b8', display:'block', marginBottom:8 }} />
                  <div style={{ fontSize:14, fontWeight:700, color:role===opt.r?opt.c:'#475569' }}>{opt.label}</div>
                  <div style={{ fontSize:11, color:'#94a3b8', marginTop:2 }}>{opt.desc}</div>
                </button>
              ))}
            </div>

            {/* Progress */}
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:28 }}>
              {[1,2].map(n => (
                <div key={n} style={{ display:'flex', alignItems:'center', gap:8, flex:1 }}>
                  <div style={{ width:28, height:28, borderRadius:'50%', background:step>=n?'#22b3c1':'#e2e8f0', color:step>=n?'#fff':'#94a3b8', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, flexShrink:0, transition:'all .2s' }}>
                    {step>n ? <i className="fa-solid fa-check" /> : n}
                  </div>
                  <span style={{ fontSize:12, fontWeight:600, color:step>=n?'#22b3c1':'#94a3b8' }}>
                    {n===1?'Informations':'Mot de passe'}
                  </span>
                  {n<2 && <div style={{ flex:1, height:2, background:step>1?'#22b3c1':'#e2e8f0', borderRadius:1, transition:'all .3s' }} />}
                </div>
              ))}
            </div>

            {/* Erreur */}
            {error && (
              <div style={{ background:'#fef2f2', border:'1.5px solid #fecaca', borderRadius:12, padding:'12px 14px', marginBottom:20, display:'flex', gap:9, alignItems:'flex-start' }}>
                <i className="fa-solid fa-circle-xmark" style={{ color:'#ef4444', fontSize:14, marginTop:1, flexShrink:0 }} />
                <span style={{ fontSize:13, color:'#dc2626', lineHeight:1.5 }}>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* ÉTAPE 1 */}
              {step === 1 && (
                <div className="step-content" style={{ display:'flex', flexDirection:'column', gap:16 }}>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                    {[
                      { k:'first_name', label:'Prénom *',      icon:'fa-user',    ph:'Jean' },
                      { k:'last_name',  label:'Nom *',          icon:'fa-user',    ph:'Dupont' },
                    ].map(f => (
                      <div key={f.k}>
                        <label style={{ display:'block', fontSize:11, fontWeight:800, color:'#475569', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:7 }}>{f.label}</label>
                        <div style={{ position:'relative' }}>
                          <i className={`fa-solid ${f.icon}`} style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:focused===f.k?'#22b3c1':'#cbd5e1', fontSize:12 }} />
                          <input type="text" value={(form as any)[f.k]} onChange={e=>set(f.k,e.target.value)}
                            onFocus={()=>setFocused(f.k)} onBlur={()=>setFocused(null)}
                            placeholder={f.ph} style={inp(f.k)} />
                        </div>
                      </div>
                    ))}
                  </div>

                  {[
                    { k:'username', label:'Identifiant *',    icon:'fa-at',      ph:'jean_dupont',   type:'text' },
                    { k:'email',    label:'Email *',           icon:'fa-envelope', ph:'jean@mail.com', type:'email' },
                    { k:'phone',    label:'Téléphone',         icon:'fa-phone',    ph:'+261 34 00 000 00', type:'tel' },
                  ].map(f => (
                    <div key={f.k}>
                      <label style={{ display:'block', fontSize:11, fontWeight:800, color:'#475569', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:7 }}>{f.label}</label>
                      <div style={{ position:'relative' }}>
                        <i className={`fa-solid ${f.icon}`} style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:focused===f.k?'#22b3c1':'#cbd5e1', fontSize:12 }} />
                        <input type={f.type} value={(form as any)[f.k]} onChange={e=>set(f.k,e.target.value)}
                          onFocus={()=>setFocused(f.k)} onBlur={()=>setFocused(null)}
                          placeholder={f.ph} style={inp(f.k)} />
                      </div>
                    </div>
                  ))}

                  <button type="submit"
                    style={{ padding:'14px', borderRadius:14, background:'linear-gradient(135deg,#22b3c1,#1a9eb0)', color:'#fff', border:'none', cursor:'pointer', fontFamily:'Poppins,sans-serif', fontWeight:800, fontSize:15, display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginTop:4, boxShadow:'0 8px 20px rgba(34,179,193,.4)', transition:'all .2s' }}>
                    Continuer <i className="fa-solid fa-arrow-right" />
                  </button>
                </div>
              )}

              {/* ÉTAPE 2 */}
              {step === 2 && (
                <div className="step-content" style={{ display:'flex', flexDirection:'column', gap:16 }}>
                  <div style={{ background:'#f0f9ff', borderRadius:12, padding:'12px 14px', display:'flex', alignItems:'center', gap:10, marginBottom:4 }}>
                    <i className="fa-solid fa-circle-info" style={{ color:'#22b3c1', fontSize:14, flexShrink:0 }} />
                    <span style={{ fontSize:13, color:'#0369a1' }}>Création du compte : <strong>{form.first_name} {form.last_name}</strong> ({form.username})</span>
                  </div>

                  {[
                    { k:'password',  label:'Mot de passe *',          show:showPwd,  toggle:()=>setShowPwd(!showPwd) },
                    { k:'password2', label:'Confirmer le mot de passe *', show:showPwd2, toggle:()=>setShowPwd2(!showPwd2) },
                  ].map(f => (
                    <div key={f.k}>
                      <label style={{ display:'block', fontSize:11, fontWeight:800, color:'#475569', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:7 }}>{f.label}</label>
                      <div style={{ position:'relative' }}>
                        <i className="fa-solid fa-key" style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:focused===f.k?'#22b3c1':'#cbd5e1', fontSize:12 }} />
                        <input type={f.show?'text':'password'} value={(form as any)[f.k]} onChange={e=>set(f.k,e.target.value)}
                          onFocus={()=>setFocused(f.k)} onBlur={()=>setFocused(null)}
                          placeholder="••••••••" style={inp(f.k,{paddingRight:44})} />
                        <button type="button" onClick={f.toggle}
                          style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#94a3b8', cursor:'pointer', fontSize:15, padding:0 }}>
                          <i className={`fa-regular ${f.show?'fa-eye-slash':'fa-eye'}`} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Indicateur force mot de passe */}
                  {form.password && (
                    <div>
                      <div style={{ display:'flex', gap:4, marginBottom:4 }}>
                        {[1,2,3,4].map(n => (
                          <div key={n} style={{ flex:1, height:4, borderRadius:2, background:
                            form.password.length >= n*2 && (n===1||/[A-Z]/.test(form.password)||n===1) &&
                            (n<3 || /[0-9]/.test(form.password)) &&
                            (n<4 || /[^A-Za-z0-9]/.test(form.password))
                              ? n<=1?'#ef4444':n<=2?'#f59e0b':n<=3?'#22b3c1':'#10b981'
                              : '#e2e8f0', transition:'all .2s' }} />
                        ))}
                      </div>
                      <p style={{ fontSize:11, color:'#64748b' }}>
                        Minimum 8 caractères · Majuscule · Chiffre recommandé
                      </p>
                    </div>
                  )}

                  <div style={{ display:'flex', gap:10 }}>
                    <button type="button" onClick={() => { setStep(1); setError(''); }}
                      style={{ padding:'13px', borderRadius:13, background:'#f1f5f9', color:'#475569', border:'none', cursor:'pointer', fontFamily:'Poppins,sans-serif', fontWeight:700, fontSize:14, display:'flex', alignItems:'center', gap:7 }}>
                      <i className="fa-solid fa-arrow-left" /> Retour
                    </button>
                    <button type="submit" disabled={loading}
                      style={{ flex:1, padding:'13px', borderRadius:13, background:loading?'#94a3b8':'linear-gradient(135deg,#22b3c1,#1a9eb0)', color:'#fff', border:'none', cursor:loading?'not-allowed':'pointer', fontFamily:'Poppins,sans-serif', fontWeight:800, fontSize:15, display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:'0 8px 20px rgba(34,179,193,.4)', transition:'all .2s' }}>
                      {loading
                        ? <><i className="fa-solid fa-spinner" style={{ animation:'spin 1s linear infinite' }} /> Création...</>
                        : <><i className="fa-solid fa-check" /> Créer mon compte</>}
                    </button>
                  </div>
                </div>
              )}
            </form>

            <p style={{ textAlign:'center', color:'#64748b', fontSize:13, marginTop:20, paddingTop:16, borderTop:'1px solid #f1f5f9' }}>
              Déjà un compte ?{' '}
              <Link href="/connexion" style={{ color:'#22b3c1', fontWeight:700, textDecoration:'none' }}>Se connecter</Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
