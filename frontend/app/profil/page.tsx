'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/hooks/useAuth';
import { auth, orders as ordersApi } from '@/lib/api';
import { formatPrice, formatTime } from '@/lib/data';

const STATUS_CFG: Record<string, { label:string; color:string; bg:string; icon:string }> = {
  pending:   { label:'En attente',      color:'#d97706', bg:'#fef9ec', icon:'fa-clock' },
  confirmed: { label:'Confirmée',       color:'#0891b2', bg:'#e0f7ff', icon:'fa-thumbs-up' },
  ready:     { label:'Prête',           color:'#059669', bg:'#ecfdf5', icon:'fa-bag-shopping' },
  completed: { label:'Complétée',       color:'#6366f1', bg:'#eef2ff', icon:'fa-circle-check' },
  cancelled: { label:'Annulée',         color:'#ef4444', bg:'#fef2f2', icon:'fa-ban' },
};

export default function ProfilPage() {
  const { user, logout, refresh } = useAuth();
  const router = useRouter();
  const [tab,       setTab]       = useState<'info' | 'security' | 'orders'>('info');
  const [form,      setForm]      = useState({ first_name:'', last_name:'', email:'', phone:'' });
  const [pwdForm,   setPwdForm]   = useState({ old_password:'', password:'', confirm:'' });
  const [orders,    setOrders]    = useState<any[]>([]);
  const [saving,    setSaving]    = useState(false);
  const [savePwd,   setSavePwd]   = useState(false);
  const [toast,     setToast]     = useState<{msg:string; ok:boolean}|null>(null);
  const [showPwd,   setShowPwd]   = useState(false);
  const [focused,   setFocused]   = useState<string|null>(null);
  const [ordersLoading, setOrdersLoading] = useState(true);

  useEffect(() => { if (!user) router.push('/connexion'); }, [user, router]);
  useEffect(() => { if (user) { setForm({ first_name: user.first_name||'', last_name: user.last_name||'', email: user.email||'', phone: (user as any).phone||'' }); } }, [user]);
  useEffect(() => { if (tab === 'orders') ordersApi.myOrders().then((d:any) => setOrders(d)).catch(()=>{}).finally(()=>setOrdersLoading(false)); }, [tab]);

  const showToast = (msg:string, ok=true) => { setToast({msg,ok}); setTimeout(()=>setToast(null),3500); };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    try { await auth.updateMe(form); refresh(); showToast('Profil mis à jour avec succès !'); }
    catch { showToast('Erreur lors de la mise à jour.', false); }
    finally { setSaving(false); }
  };

  const handleChangePwd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdForm.password !== pwdForm.confirm) { showToast('Les mots de passe ne correspondent pas.', false); return; }
    if (pwdForm.password.length < 8) { showToast('Mot de passe trop court.', false); return; }
    setSavePwd(true);
    try { await auth.updateMe({ old_password: pwdForm.old_password, password: pwdForm.password } as any); showToast('Mot de passe modifié !'); setPwdForm({ old_password:'', password:'', confirm:'' }); }
    catch { showToast('Mot de passe actuel incorrect.', false); }
    finally { setSavePwd(false); }
  };

  const handleLogout = async () => { await logout(); router.push('/'); };

  const inpStyle = (name:string): React.CSSProperties => ({
    width:'100%', padding:'13px 14px 13px 46px', borderRadius:14,
    background: focused===name ? '#fff' : '#f8fafc',
    border:`1.5px solid ${focused===name ? '#22b3c1' : '#e2e8f0'}`,
    color:'#0f172a', fontSize:14.5, fontFamily:'Poppins,sans-serif',
    outline:'none', boxSizing:'border-box' as const,
    boxShadow: focused===name ? '0 0 0 4px rgba(34,179,193,0.1)' : 'none',
    transition:'all .2s',
  });

  const Field = ({ k, label, icon, type='text', ph='' }:{k:string;label:string;icon:string;type?:string;ph?:string}) => (
    <div>
      <label style={{ display:'block', fontSize:11, fontWeight:800, color:'#475569', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:7 }}>{label}</label>
      <div style={{ position:'relative' }}>
        <div style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', width:22, height:22, borderRadius:7, background: focused===k ? 'rgba(34,179,193,.12)' : '#f1f5f9', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <i className={`fa-solid ${icon}`} style={{ fontSize:10, color: focused===k ? '#22b3c1' : '#94a3b8' }} />
        </div>
        <input type={type} value={form[k as keyof typeof form] || ''} placeholder={ph}
          onChange={e => setForm(p=>({...p,[k]:e.target.value}))}
          onFocus={()=>setFocused(k)} onBlur={()=>setFocused(null)}
          style={inpStyle(k)} />
      </div>
    </div>
  );

  if (!user) return null;
  const initials = `${user.first_name?.[0]||''}${user.last_name?.[0]||''}`.toUpperCase() || user.username?.[0]?.toUpperCase() || '?';
  const roleCfg = user.role === 'admin' ? { label:'Administrateur', color:'#7c3aed', bg:'#ede9fe', icon:'fa-crown' } : user.role === 'pharmacy' ? { label:'Pharmacien', color:'#0891b2', bg:'#e0f7ff', icon:'fa-house-medical' } : { label:'Client', color:'#22b3c1', bg:'#e0f7fa', icon:'fa-user' };

  return (
    <>
      <style>{`
        @keyframes slide-toast{from{opacity:0;transform:translateY(-20px) scale(.95)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .tab-btn{transition:all .2s}
        .tab-btn:hover{color:#22b3c1!important}
        .save-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 14px 36px rgba(34,179,193,.5)!important}
        .save-btn{transition:all .25s}
        .logout-btn:hover{background:#fee2e2!important;color:#dc2626!important;border-color:#fca5a5!important}
        .logout-btn{transition:all .2s}
        .order-row{transition:background .15s}
        .order-row:hover{background:#f8fafc!important}
      `}</style>

      <Navbar />

      {toast && (
        <div style={{ position:'fixed', top:80, right:24, zIndex:9999, display:'flex', alignItems:'center', gap:10, padding:'13px 22px', borderRadius:16, background: toast.ok ? 'linear-gradient(135deg,#059669,#047857)' : 'linear-gradient(135deg,#dc2626,#b91c1c)', color:'#fff', fontWeight:700, fontSize:14, boxShadow:'0 12px 36px rgba(0,0,0,.22)', animation:'slide-toast .3s ease' }}>
          <i className={`fa-solid ${toast.ok ? 'fa-circle-check' : 'fa-circle-xmark'}`} style={{ fontSize:16 }} />{toast.msg}
        </div>
      )}

      <main style={{ minHeight:'100vh', background:'linear-gradient(180deg,#f0f9ff 0%,#f8fafc 100%)', paddingTop:78 }}>

        {/* Hero header */}
        <div style={{ background:'linear-gradient(135deg,#060d18 0%,#0c1f38 60%,#091220 100%)', paddingBottom:80, position:'relative', overflow:'hidden' }}>
          <div style={{ position:'absolute', width:600, height:600, borderRadius:'50%', background:'rgba(34,179,193,.07)', top:-200, right:-200, filter:'blur(80px)', pointerEvents:'none' }} />
          <div style={{ maxWidth:1000, margin:'0 auto', padding:'48px 28px 0', position:'relative', zIndex:1 }}>
            <Link href="/" style={{ display:'inline-flex', alignItems:'center', gap:6, fontSize:13, color:'rgba(255,255,255,.45)', textDecoration:'none', fontWeight:600, marginBottom:32, padding:'6px 12px', borderRadius:10, background:'rgba(255,255,255,.06)', border:'1px solid rgba(255,255,255,.1)' }}>
              <i className="fa-solid fa-arrow-left" style={{ fontSize:11 }} /> Accueil
            </Link>
            <div style={{ display:'flex', alignItems:'center', gap:24, flexWrap:'wrap' }}>
              {/* Avatar */}
              <div style={{ width:88, height:88, borderRadius:26, background:'linear-gradient(135deg,#22b3c1,#1a8d99)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:32, fontWeight:900, color:'#fff', flexShrink:0, boxShadow:'0 12px 36px rgba(34,179,193,.5)', border:'3px solid rgba(255,255,255,.15)' }}>
                {initials}
              </div>
              <div style={{ flex:1 }}>
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6, flexWrap:'wrap' }}>
                  <h1 style={{ fontSize:'clamp(1.6rem,3vw,2.2rem)', fontWeight:900, color:'#fff', letterSpacing:'-0.04em', margin:0 }}>
                    {user.first_name ? `${user.first_name} ${user.last_name}` : user.username}
                  </h1>
                  <span style={{ fontSize:11, fontWeight:800, padding:'4px 12px', borderRadius:50, background:`${roleCfg.color}22`, color:roleCfg.color, border:`1px solid ${roleCfg.color}30`, display:'flex', alignItems:'center', gap:5 }}>
                    <i className={`fa-solid ${roleCfg.icon}`} style={{ fontSize:9 }} /> {roleCfg.label}
                  </span>
                </div>
                <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
                  {user.email && <span style={{ fontSize:13, color:'rgba(255,255,255,.45)', display:'flex', alignItems:'center', gap:6 }}><i className="fa-solid fa-envelope" style={{ fontSize:11, color:'#22b3c1' }} />{user.email}</span>}
                  <span style={{ fontSize:13, color:'rgba(255,255,255,.45)', display:'flex', alignItems:'center', gap:6 }}><i className="fa-solid fa-at" style={{ fontSize:11, color:'#22b3c1' }} />@{user.username}</span>
                </div>
              </div>
              <button onClick={handleLogout} className="logout-btn"
                style={{ padding:'11px 22px', borderRadius:50, background:'rgba(255,255,255,.06)', border:'1.5px solid rgba(255,255,255,.12)', color:'rgba(255,255,255,.55)', fontWeight:700, fontSize:13.5, cursor:'pointer', fontFamily:'Poppins,sans-serif', display:'flex', alignItems:'center', gap:8 }}>
                <i className="fa-solid fa-arrow-right-from-bracket" style={{ fontSize:12 }} /> Déconnexion
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div style={{ maxWidth:1000, margin:'-56px auto 0', padding:'0 28px 80px', position:'relative', zIndex:2, animation:'fadeUp .5s ease both' }}>
          <div style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:24, alignItems:'start' }}>

            {/* Sidebar */}
            <div style={{ background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:24, overflow:'hidden', boxShadow:'0 8px 32px rgba(0,0,0,.07)', position:'sticky', top:90 }}>
              {[
                { key:'info',     icon:'fa-user',     label:'Mon profil' },
                { key:'orders',   icon:'fa-bag-shopping', label:'Mes commandes' },
                { key:'security', icon:'fa-shield-halved', label:'Sécurité' },
              ].map(item => (
                <button key={item.key} className="tab-btn" onClick={() => setTab(item.key as any)}
                  style={{ width:'100%', padding:'15px 20px', background: tab===item.key ? 'rgba(34,179,193,.08)' : 'transparent', border:'none', borderLeft: tab===item.key ? '3px solid #22b3c1' : '3px solid transparent', display:'flex', alignItems:'center', gap:12, cursor:'pointer', fontFamily:'Poppins,sans-serif', fontSize:13.5, fontWeight: tab===item.key ? 700 : 500, color: tab===item.key ? '#22b3c1' : '#475569', textAlign:'left' }}>
                  <div style={{ width:34, height:34, borderRadius:11, background: tab===item.key ? 'rgba(34,179,193,.14)' : '#f8fafc', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, color: tab===item.key ? '#22b3c1' : '#94a3b8', flexShrink:0 }}>
                    <i className={`fa-solid ${item.icon}`} />
                  </div>
                  {item.label}
                </button>
              ))}

              {user.role === 'pharmacy' && (
                <div style={{ padding:'12px 16px', borderTop:'1px solid #f1f5f9' }}>
                  <Link href="/pharmacie/tableau-de-bord" style={{ display:'flex', alignItems:'center', gap:10, padding:'13px 14px', background:'linear-gradient(135deg,rgba(34,179,193,.1),rgba(34,179,193,.06))', border:'1px solid rgba(34,179,193,.2)', borderRadius:14, textDecoration:'none' }}>
                    <i className="fa-solid fa-chart-line" style={{ color:'#22b3c1', fontSize:14 }} />
                    <span style={{ fontSize:13, fontWeight:700, color:'#22b3c1' }}>Tableau de bord</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Main panel */}
            <div>

              {/* INFO TAB */}
              {tab === 'info' && (
                <div style={{ background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:24, overflow:'hidden', boxShadow:'0 8px 32px rgba(0,0,0,.07)' }}>
                  <div style={{ padding:'24px 28px', borderBottom:'1px solid #f1f5f9', background:'linear-gradient(135deg,#f8fafc,#f0f9ff)' }}>
                    <h2 style={{ fontSize:18, fontWeight:900, color:'#0f172a', letterSpacing:'-0.03em', margin:0 }}>Informations personnelles</h2>
                    <p style={{ color:'#64748b', fontSize:13.5, marginTop:4 }}>Modifiez vos informations de profil</p>
                  </div>
                  <form onSubmit={handleSaveInfo} style={{ padding:'28px' }}>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:18, marginBottom:18 }}>
                      <Field k="first_name" label="Prénom" icon="fa-user" ph="Jean" />
                      <Field k="last_name"  label="Nom"    icon="fa-user" ph="Rakoto" />
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:18, marginBottom:28 }}>
                      <Field k="email" label="Email" icon="fa-envelope" type="email" ph="vous@mail.com" />
                      <Field k="phone" label="Téléphone" icon="fa-phone" type="tel" ph="+261 34 00 000 00" />
                    </div>
                    {/* Read-only username */}
                    <div style={{ marginBottom:28, padding:'14px 18px', borderRadius:14, background:'#f8fafc', border:'1.5px solid #f1f5f9', display:'flex', alignItems:'center', gap:12 }}>
                      <div style={{ width:34, height:34, borderRadius:10, background:'rgba(34,179,193,.09)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                        <i className="fa-solid fa-at" style={{ color:'#22b3c1', fontSize:13 }} />
                      </div>
                      <div>
                        <div style={{ fontSize:11, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'.08em' }}>Identifiant (non modifiable)</div>
                        <div style={{ fontSize:14.5, fontWeight:700, color:'#475569', marginTop:2 }}>@{user.username}</div>
                      </div>
                    </div>
                    <button type="submit" disabled={saving} className="save-btn"
                      style={{ padding:'14px 32px', borderRadius:16, background: saving ? '#94a3b8' : 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color:'#fff', border:'none', cursor: saving ? 'not-allowed' : 'pointer', fontFamily:'Poppins,sans-serif', fontWeight:800, fontSize:14.5, display:'flex', alignItems:'center', gap:9, boxShadow:'0 6px 20px rgba(34,179,193,.38)', letterSpacing:'-0.01em' }}>
                      {saving ? <><i className="fa-solid fa-spinner" style={{ animation:'spin 1s linear infinite' }} /> Enregistrement...</> : <><i className="fa-solid fa-floppy-disk" /> Enregistrer les modifications</>}
                    </button>
                  </form>
                </div>
              )}

              {/* ORDERS TAB */}
              {tab === 'orders' && (
                <div style={{ background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:24, overflow:'hidden', boxShadow:'0 8px 32px rgba(0,0,0,.07)' }}>
                  <div style={{ padding:'24px 28px', borderBottom:'1px solid #f1f5f9', background:'linear-gradient(135deg,#f8fafc,#f0f9ff)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <div>
                      <h2 style={{ fontSize:18, fontWeight:900, color:'#0f172a', letterSpacing:'-0.03em', margin:0 }}>Mes commandes</h2>
                      <p style={{ color:'#64748b', fontSize:13.5, marginTop:4 }}>Historique de toutes vos commandes</p>
                    </div>
                    <Link href="/commandes" style={{ display:'inline-flex', alignItems:'center', gap:7, padding:'9px 18px', borderRadius:50, background:'rgba(34,179,193,.1)', border:'1.5px solid rgba(34,179,193,.25)', color:'#22b3c1', textDecoration:'none', fontSize:13, fontWeight:700 }}>
                      Voir tout <i className="fa-solid fa-arrow-right" style={{ fontSize:10 }} />
                    </Link>
                  </div>
                  {ordersLoading ? (
                    <div style={{ padding:'48px', textAlign:'center' }}>
                      <i className="fa-solid fa-spinner fa-spin" style={{ fontSize:28, color:'#22b3c1' }} />
                    </div>
                  ) : orders.length === 0 ? (
                    <div style={{ padding:'56px 28px', textAlign:'center' }}>
                      <i className="fa-solid fa-bag-shopping" style={{ fontSize:40, color:'#cbd5e1', display:'block', marginBottom:14 }} />
                      <h3 style={{ fontSize:16, fontWeight:700, color:'#0f172a', marginBottom:6 }}>Aucune commande</h3>
                      <Link href="/recherche" style={{ display:'inline-flex', alignItems:'center', gap:7, padding:'10px 22px', borderRadius:50, background:'linear-gradient(135deg,#22b3c1,#1a9eb0)', color:'#fff', textDecoration:'none', fontSize:13.5, fontWeight:700, marginTop:12 }}>
                        <i className="fa-solid fa-magnifying-glass" /> Rechercher un médicament
                      </Link>
                    </div>
                  ) : (
                    <div>
                      {orders.slice(0, 6).map((order:any, i:number) => {
                        const cfg = STATUS_CFG[order.status] || STATUS_CFG.pending;
                        return (
                          <Link key={order.id} href="/commandes" className="order-row"
                            style={{ display:'flex', alignItems:'center', gap:16, padding:'18px 28px', borderBottom: i < Math.min(orders.length,6)-1 ? '1px solid #f1f5f9' : 'none', textDecoration:'none' }}>
                            <div style={{ width:44, height:44, borderRadius:14, background:cfg.bg, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, color:cfg.color, flexShrink:0 }}>
                              <i className={`fa-solid ${cfg.icon}`} />
                            </div>
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ fontWeight:800, fontSize:14, color:'#0f172a' }}>Commande #{String(order.id).padStart(4,'0')}</div>
                              <div style={{ fontSize:12.5, color:'#64748b', marginTop:2, display:'flex', gap:10, flexWrap:'wrap' }}>
                                <span><i className="fa-solid fa-house-medical" style={{ color:'#22b3c1', fontSize:10, marginRight:4 }} />{order.pharmacy_name}</span>
                                <span><i className="fa-regular fa-clock" style={{ fontSize:10, marginRight:4 }} />{formatTime(order.created_at)}</span>
                              </div>
                            </div>
                            <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6 }}>
                              <span style={{ fontSize:11, fontWeight:800, padding:'3px 10px', borderRadius:50, background:cfg.bg, color:cfg.color, whiteSpace:'nowrap' }}>{cfg.label}</span>
                              <strong style={{ fontSize:14, fontWeight:900, color:'#22b3c1' }}>{formatPrice(order.total_price)}</strong>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SECURITY TAB */}
              {tab === 'security' && (
                <div style={{ background:'#fff', border:'1.5px solid #e2e8f0', borderRadius:24, overflow:'hidden', boxShadow:'0 8px 32px rgba(0,0,0,.07)' }}>
                  <div style={{ padding:'24px 28px', borderBottom:'1px solid #f1f5f9', background:'linear-gradient(135deg,#f8fafc,#f0f9ff)' }}>
                    <h2 style={{ fontSize:18, fontWeight:900, color:'#0f172a', letterSpacing:'-0.03em', margin:0 }}>Sécurité</h2>
                    <p style={{ color:'#64748b', fontSize:13.5, marginTop:4 }}>Modifiez votre mot de passe</p>
                  </div>
                  <form onSubmit={handleChangePwd} style={{ padding:'28px', display:'flex', flexDirection:'column', gap:18 }}>
                    {[
                      { k:'old_password', label:'Mot de passe actuel', ph:'••••••••' },
                      { k:'password',     label:'Nouveau mot de passe', ph:'Min. 8 caractères' },
                      { k:'confirm',      label:'Confirmer',            ph:'••••••••' },
                    ].map(f => (
                      <div key={f.k}>
                        <label style={{ display:'block', fontSize:11, fontWeight:800, color:'#475569', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:7 }}>{f.label}</label>
                        <div style={{ position:'relative' }}>
                          <div style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', width:22, height:22, borderRadius:7, background: focused===f.k ? 'rgba(34,179,193,.12)' : '#f1f5f9', display:'flex', alignItems:'center', justifyContent:'center' }}>
                            <i className="fa-solid fa-key" style={{ fontSize:9, color: focused===f.k ? '#22b3c1' : '#94a3b8' }} />
                          </div>
                          <input type={showPwd ? 'text' : 'password'} value={pwdForm[f.k as keyof typeof pwdForm]}
                            onChange={e => setPwdForm(p=>({...p,[f.k]:e.target.value}))}
                            onFocus={()=>setFocused(f.k)} onBlur={()=>setFocused(null)}
                            placeholder={f.ph}
                            style={{ ...inpStyle(f.k), paddingRight: f.k==='old_password' ? 14 : 46 }} />
                          {f.k === 'password' && (
                            <button type="button" onClick={()=>setShowPwd(!showPwd)} style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#94a3b8', cursor:'pointer', fontSize:16 }}>
                              <i className={`fa-regular ${showPwd ? 'fa-eye-slash' : 'fa-eye'}`} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    <div style={{ padding:'14px 18px', borderRadius:14, background:'#f0f9ff', border:'1px solid rgba(34,179,193,.2)', display:'flex', gap:10 }}>
                      <i className="fa-solid fa-info-circle" style={{ color:'#22b3c1', fontSize:14, marginTop:1, flexShrink:0 }} />
                      <div style={{ fontSize:12.5, color:'#0e7490', lineHeight:1.65 }}>Utilisez au moins 8 caractères avec des majuscules, chiffres et symboles pour un mot de passe fort.</div>
                    </div>
                    <button type="submit" disabled={savePwd} className="save-btn"
                      style={{ padding:'14px 32px', borderRadius:16, background: savePwd ? '#94a3b8' : 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color:'#fff', border:'none', cursor: savePwd ? 'not-allowed' : 'pointer', fontFamily:'Poppins,sans-serif', fontWeight:800, fontSize:14.5, display:'flex', alignItems:'center', gap:9, boxShadow:'0 6px 20px rgba(34,179,193,.38)', letterSpacing:'-0.01em', width:'fit-content' }}>
                      {savePwd ? <><i className="fa-solid fa-spinner" style={{ animation:'spin 1s linear infinite' }} /> Enregistrement...</> : <><i className="fa-solid fa-shield-halved" /> Changer le mot de passe</>}
                    </button>
                  </form>
                </div>
              )}

            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
