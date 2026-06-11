'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { pharmacies as pharmaciesApi, medicines as medicinesApi } from '@/lib/api';
import { formatPrice, formatTime, getStockStatus } from '@/lib/data';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const CATEGORIES = [
  'Analgésique','Antibiotique','Anti-inflammatoire','Antidiabétique',
  'Gastro-entérologie','Vitamines','Antihistaminique','Cardiovasculaire',
  'Dermatologie','Autre',
];

const CAT_ICONS: Record<string,string> = {
  'Analgésique':'💊','Antibiotique':'🦠','Anti-inflammatoire':'🔥',
  'Antidiabétique':'🩸','Gastro-entérologie':'🫁','Vitamines':'🌿',
  'Antihistaminique':'🌸','Cardiovasculaire':'❤️','Dermatologie':'🧴','Autre':'💉',
};

export default function DashboardPage() {
  const router = useRouter();

  const [pharmacy, setPharmacy]   = useState<any>(null);
  const [stock, setStock]         = useState<any[]>([]);
  const [allMeds, setAllMeds]     = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [editItem, setEditItem]   = useState<{ id: number; qty: number; price: number } | null>(null);
  const [msg, setMsg]             = useState('');
  const [msgType, setMsgType]     = useState<'ok'|'err'>('ok');

  // Modal ajouter stock existant
  const [showAddStock, setShowAddStock]   = useState(false);
  const [addItem, setAddItem]             = useState({ medicine: '', quantity: '', price: '' });
  const [addLoading, setAddLoading]       = useState(false);
  const [addErr, setAddErr]               = useState('');

  // Modal créer nouveau médicament
  const [showCreateMed, setShowCreateMed] = useState(false);
  const [newMed, setNewMed] = useState({
    name: '', category: '', description: '',
    requires_prescription: false, quantity: '', price: '',
  });
  const [medPhoto, setMedPhoto]           = useState<File | null>(null);
  const [medPhotoPreview, setMedPhotoPreview] = useState<string>('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createErr, setCreateErr]         = useState('');
  const photoInputRef                     = useRef<HTMLInputElement>(null);

  const flash = (text: string, type: 'ok'|'err' = 'ok') => {
    setMsg(text); setMsgType(type);
    setTimeout(() => setMsg(''), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('pharmafind_token');
      if (!token) { router.push('/connexion'); return; }
      const [ph, meds]: any[] = await Promise.all([
        pharmaciesApi.dashboard(),
        medicinesApi.list(),
      ]);
      setPharmacy(ph);
      setAllMeds(Array.isArray(meds) ? meds : (meds.results || []));
      const stockRes: any = await medicinesApi.getStock(ph.id);
      setStock(Array.isArray(stockRes) ? stockRes : (stockRes.results || []));
    } catch (err: any) {
      // Si pas de pharmacie liée → rediriger vers inscription
      if (err?.message?.includes('404') || err?.message?.includes('no_pharmacy') || err?.message?.includes('Aucune pharmacie')) {
        flash('Aucune pharmacie liée à votre compte. Veuillez créer votre pharmacie.', 'err');
        setTimeout(() => router.push('/pharmacie/inscription'), 2000);
      } else {
        flash('Impossible de charger les données : ' + (err?.message || ''), 'err');
      }
    } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  // Mise à jour stock
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await medicinesApi.updateStock(editItem.id, { quantity: editItem.qty, price: editItem.price });
      setStock(prev => prev.map(i => i.id === editItem.id ? { ...i, quantity: editItem.qty, price: editItem.price } : i));
      setEditItem(null);
      flash('Stock mis à jour !');
    } catch { flash('Erreur lors de la mise à jour.', 'err'); }
  };

  // Suppression stock
  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer ce médicament du stock ?')) return;
    try {
      await medicinesApi.deleteStock(id);
      setStock(prev => prev.filter(i => i.id !== id));
      flash('Médicament supprimé.');
    } catch { flash('Erreur lors de la suppression.', 'err'); }
  };

  // Ajouter médicament existant au stock
  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addItem.medicine || !addItem.quantity || !addItem.price) { setAddErr('Tous les champs sont requis.'); return; }
    setAddLoading(true); setAddErr('');
    try {
      await medicinesApi.addStock({
        medicine: parseInt(addItem.medicine),
        quantity: parseInt(addItem.quantity),
        price: parseFloat(addItem.price),
      });
      setAddItem({ medicine: '', quantity: '', price: '' });
      setShowAddStock(false);
      flash('Médicament ajouté au stock !');
      await loadData();
    } catch { setAddErr('Erreur : médicament peut-être déjà dans votre stock.'); }
    finally { setAddLoading(false); }
  };

  // Créer nouveau médicament + photo + ajouter au stock
  const handleCreateMed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMed.name || !newMed.category || !newMed.quantity || !newMed.price) {
      setCreateErr('Nom, catégorie, quantité et prix sont requis.'); return;
    }
    setCreateLoading(true); setCreateErr('');
    try {
      const token = localStorage.getItem('pharmafind_token');

      // 1. Créer le médicament avec FormData (pour inclure la photo)
      const fd = new FormData();
      fd.append('name', newMed.name);
      fd.append('category', newMed.category);
      fd.append('description', newMed.description);
      fd.append('requires_prescription', String(newMed.requires_prescription));
      if (medPhoto) fd.append('image', medPhoto);

      const r = await fetch(`${BASE_URL}/medicines/`, {
        method: 'POST',
        headers: { 'Authorization': `Token ${token}` },
        body: fd,
      });
      const created = await r.json();
      if (!created.id) throw new Error(created.detail || created.name?.[0] || JSON.stringify(created));

      // 2. Ajouter au stock
      await medicinesApi.addStock({
        medicine: created.id,
        quantity: parseInt(newMed.quantity),
        price: parseFloat(newMed.price),
      });

      setNewMed({ name:'', category:'', description:'', requires_prescription:false, quantity:'', price:'' });
      setMedPhoto(null); setMedPhotoPreview('');
      setShowCreateMed(false);
      flash(`"${newMed.name}" créé et ajouté au stock !`);
      await loadData();
    } catch (err: any) {
      setCreateErr(err.message || 'Erreur lors de la création.');
    } finally { setCreateLoading(false); }
  };

  const onPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMedPhoto(file);
    const reader = new FileReader();
    reader.onload = ev => setMedPhotoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const categories = [...new Set(stock.map((s: any) => s.category).filter(Boolean))];
  const filtered   = stock.filter((i: any) =>
    (!filter    || (i.medicine_name||'').toLowerCase().includes(filter.toLowerCase())) &&
    (!catFilter || i.category === catFilter)
  );
  const totalQty = stock.reduce((s: number, i: any) => s + Number(i.quantity), 0);
  const lowStock = stock.filter((i: any) => Number(i.quantity) <= 5).length;

  const SC: Record<string,string> = { high:'#22b3c1', medium:'#f59e0b', low:'#ef4444', out:'#ef4444' };
  const SP: Record<string,string> = { high:'rgba(34,179,193,0.1)', medium:'rgba(245,158,11,0.12)', low:'#fee2e2', out:'#fee2e2' };
  const SL: Record<string,string> = { high:'OK', medium:'Faible', low:'Critique', out:'Rupture' };

  const inp: React.CSSProperties = { padding:'9px 12px', borderRadius:9, background:'#f9fafb', border:'1.5px solid #e5e7eb', color:'#1f2937', fontFamily:'Poppins,sans-serif', fontSize:13, outline:'none' };
  const mInp: React.CSSProperties = { width:'100%', padding:'11px 14px', borderRadius:11, background:'#f9fafb', border:'1.5px solid #e5e7eb', color:'#1f2937', fontFamily:'Poppins,sans-serif', fontSize:14, outline:'none', boxSizing:'border-box' };
  const lbl: React.CSSProperties  = { fontSize:11, fontWeight:700, marginBottom:6, display:'block', color:'#374151', textTransform:'uppercase', letterSpacing:'0.07em' };

  if (loading) return (
    <div style={{ minHeight:'100vh', background:'#f9fafb', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ textAlign:'center', color:'#6b7280' }}>
        <i className="fa-solid fa-spinner fa-spin" style={{ fontSize:36, color:'#22b3c1', marginBottom:16, display:'block' }} />
        <p style={{ fontWeight:600 }}>Chargement du tableau de bord...</p>
      </div>
    </div>
  );

  return (
    <>
      <div style={{ minHeight:'100vh', background:'#f9fafb' }}>

        {/* Header pharmacie */}
        <div style={{ background:'#fff', borderBottom:'1px solid #e5e7eb', padding:'20px 24px' }}>
          <div style={{ maxWidth:1200, margin:'0 auto', display:'flex', gap:16, alignItems:'center', flexWrap:'wrap' }}>
            <div style={{ width:54, height:54, borderRadius:16, background:'linear-gradient(135deg,rgba(34,179,193,0.1),#e0f7fa)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, color:'#22b3c1', flexShrink:0 }}>
              <i className="fa-solid fa-house-medical" />
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <h1 style={{ fontSize:20, fontWeight:800, color:'#1f2937', margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{pharmacy?.name}</h1>
              <p style={{ color:'#6b7280', fontSize:13, margin:'3px 0 0', display:'flex', alignItems:'center', gap:6 }}>
                <i className="fa-solid fa-map-marker-alt" style={{ color:'#22b3c1', fontSize:10 }} />
                {pharmacy?.address} · {pharmacy?.phone}
              </p>
            </div>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              <span style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 13px', borderRadius:20, background:'rgba(34,179,193,0.1)', color:'#22b3c1', fontSize:12, fontWeight:700 }}>
                <i className="fa-solid fa-circle live-dot" style={{ fontSize:6 }} /> En direct
              </span>
              <button onClick={() => { setShowCreateMed(true); setCreateErr(''); }}
                style={{ padding:'9px 16px', borderRadius:12, background:'linear-gradient(135deg,#15803d,#16a34a)', color:'#fff', border:'none', cursor:'pointer', fontSize:13, fontWeight:700, fontFamily:'Poppins,sans-serif', display:'flex', alignItems:'center', gap:7, boxShadow:'0 4px 14px rgba(21,128,61,0.25)' }}>
                <i className="fa-solid fa-capsules" /> Nouveau médicament
              </button>
              <button onClick={() => { setShowAddStock(true); setAddErr(''); }}
                style={{ padding:'9px 16px', borderRadius:12, background:'linear-gradient(135deg,#22b3c1,#0e9eb5)', color:'#fff', border:'none', cursor:'pointer', fontSize:13, fontWeight:700, fontFamily:'Poppins,sans-serif', display:'flex', alignItems:'center', gap:7, boxShadow:'0 4px 14px rgba(34,179,193,0.3)' }}>
                <i className="fa-solid fa-plus" /> Ajouter au stock
              </button>
            </div>
          </div>
        </div>

        <div style={{ maxWidth:1200, margin:'0 auto', padding:'24px' }}>

          {/* Stats */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))', gap:14, marginBottom:24 }}>
            {[
              { icon:'fa-pills', color:'#22b3c1', pale:'rgba(34,179,193,0.1)', val:stock.length, label:'Médicaments' },
              { icon:'fa-boxes-stacked', color:'#22b3c1', pale:'#e0f7fa', val:totalQty.toLocaleString('fr-FR'), label:'Total unités' },
              { icon:'fa-triangle-exclamation', color:lowStock>0?'#ef4444':'#22b3c1', pale:lowStock>0?'#fee2e2':'rgba(34,179,193,0.1)', val:lowStock, label:'Stock faible' },
              { icon:'fa-shield-halved', color:'#22b3c1', pale:'#e0f7fa', val:pharmacy?.verified?'Certifiée':'En attente', label:'Statut' },
            ].map(({ icon, color, pale, val, label }) => (
              <div key={label} style={{ background:'#fff', border:'1.5px solid #f3f4f6', borderRadius:17, padding:'18px 20px', display:'flex', gap:14, alignItems:'center', boxShadow:'0 2px 8px rgba(0,0,0,0.05)' }}>
                <div style={{ width:48, height:48, borderRadius:14, background:pale, display:'flex', alignItems:'center', justifyContent:'center', color, fontSize:19, flexShrink:0 }}>
                  <i className={`fa-solid ${icon}`} />
                </div>
                <div>
                  <div style={{ fontSize:22, fontWeight:800, color:'#1f2937' }}>{val}</div>
                  <div style={{ fontSize:11, color:'#6b7280', fontWeight:500 }}>{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Flash */}
          {msg && (
            <div style={{ background:msgType==='ok'?'#f0fdf4':'#fef2f2', border:`1.5px solid ${msgType==='ok'?'#bbf7d0':'#fecaca'}`, color:msgType==='ok'?'#15803d':'#dc2626', padding:'13px 20px', borderRadius:13, marginBottom:20, display:'flex', alignItems:'center', gap:10, fontSize:14, fontWeight:600 }}>
              <i className={`fa-solid ${msgType==='ok'?'fa-circle-check':'fa-triangle-exclamation'}`} /> {msg}
            </div>
          )}

          {/* Table stock */}
          <div style={{ background:'#fff', border:'1.5px solid #f3f4f6', borderRadius:20, overflow:'hidden', boxShadow:'0 4px 20px rgba(0,0,0,0.06)' }}>
            <div style={{ padding:'18px 22px', borderBottom:'1px solid #f3f4f6', display:'flex', gap:12, alignItems:'center', flexWrap:'wrap', background:'#f9fafb' }}>
              <h2 style={{ fontSize:17, fontWeight:800, color:'#1f2937', display:'flex', alignItems:'center', gap:9, margin:0, marginRight:'auto' }}>
                <i className="fa-solid fa-list" style={{ color:'#22b3c1', fontSize:15 }} /> Gestion des Stocks
              </h2>
              <div style={{ position:'relative' }}>
                <i className="fa-solid fa-magnifying-glass" style={{ position:'absolute', left:11, top:'50%', transform:'translateY(-50%)', color:'#9ca3af', fontSize:11 }} />
                <input type="text" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Rechercher..."
                  style={{ padding:'9px 13px 9px 32px', borderRadius:10, background:'#fff', border:'1.5px solid #e5e7eb', fontSize:13, fontFamily:'Poppins,sans-serif', outline:'none', width:180 }} />
              </div>
              <select value={catFilter} onChange={e=>setCatFilter(e.target.value)}
                style={{ padding:'9px 13px', borderRadius:10, background:'#fff', border:'1.5px solid #e5e7eb', color:catFilter?'#1f2937':'#9ca3af', fontSize:13, fontFamily:'Poppins,sans-serif', outline:'none' }}>
                <option value="">Toutes catégories</option>
                {categories.map(c=><option key={c as string} value={c as string}>{c as string}</option>)}
              </select>
            </div>

            <div style={{ overflowX:'auto' }}>
              <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ borderBottom:'1.5px solid #f3f4f6', background:'#f9fafb' }}>
                    {['Photo','Médicament','Catégorie','Qté','Prix (Ar)','Statut','Mis à jour','Actions'].map(h=>(
                      <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:11, color:'#6b7280', fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em', whiteSpace:'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item: any) => {
                    const sObj = getStockStatus(Number(item.quantity));
                    const s = sObj.status;
                    const ed = editItem?.id === item.id;
                    return (
                      <tr key={item.id} style={{ borderBottom:'1px solid #f3f4f6' }}
                        onMouseEnter={e=>(e.currentTarget.style.background='#f9fafb')}
                        onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>
                        {/* Photo */}
                        <td style={{ padding:'12px 16px' }}>
                          {item.medicine_image ? (
                            <img src={item.medicine_image} alt={item.medicine_name}
                              style={{ width:44, height:44, borderRadius:12, objectFit:'cover', border:'1.5px solid #f3f4f6' }} />
                          ) : (
                            <div style={{ width:44, height:44, borderRadius:12, background:'rgba(34,179,193,0.08)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>
                              {CAT_ICONS[item.category] || '💊'}
                            </div>
                          )}
                        </td>
                        {/* Nom */}
                        <td style={{ padding:'12px 16px' }}>
                          <div style={{ fontWeight:700, color:'#1f2937', fontSize:13 }}>{item.medicine_name}</div>
                          {item.requires_prescription && (
                            <span style={{ fontSize:10, color:'#f59e0b', fontWeight:600, display:'flex', alignItems:'center', gap:3, marginTop:2 }}>
                              <i className="fa-solid fa-file-prescription" /> Ordonnance
                            </span>
                          )}
                        </td>
                        {/* Catégorie */}
                        <td style={{ padding:'12px 16px' }}>
                          <span style={{ fontSize:11, fontWeight:600, color:'#22b3c1', background:'#e0f7fa', padding:'3px 9px', borderRadius:20 }}>
                            {item.category || '—'}
                          </span>
                        </td>
                        {/* Quantité */}
                        <td style={{ padding:'12px 16px' }}>
                          {ed
                            ? <input type="number" min="0" value={editItem!.qty} onChange={e=>setEditItem(p=>p?{...p,qty:parseInt(e.target.value)||0}:null)} style={{...inp,width:80}} />
                            : <span style={{ fontWeight:800, color:SC[s], fontSize:15 }}>{item.quantity}</span>}
                        </td>
                        {/* Prix */}
                        <td style={{ padding:'12px 16px' }}>
                          {ed
                            ? <input type="number" min="0" value={editItem!.price} onChange={e=>setEditItem(p=>p?{...p,price:parseFloat(e.target.value)||0}:null)} style={{...inp,width:110}} />
                            : <span style={{ fontWeight:700, color:'#22b3c1', fontSize:14 }}>{formatPrice(item.price)}</span>}
                        </td>
                        {/* Statut */}
                        <td style={{ padding:'12px 16px' }}>
                          <span style={{ fontSize:11, fontWeight:700, padding:'4px 11px', borderRadius:20, background:SP[s], color:SC[s] }}>{SL[s]}</span>
                        </td>
                        {/* Date */}
                        <td style={{ padding:'12px 16px', fontSize:11, color:'#9ca3af', whiteSpace:'nowrap' }}>{formatTime(item.updated_at)}</td>
                        {/* Actions */}
                        <td style={{ padding:'12px 16px' }}>
                          {ed ? (
                            <div style={{ display:'flex', gap:7 }}>
                              <button onClick={handleUpdate} style={{ padding:'7px 13px', borderRadius:8, background:'#15803d', color:'#fff', border:'none', cursor:'pointer', fontWeight:700, fontSize:12, display:'flex', alignItems:'center', gap:5, fontFamily:'Poppins,sans-serif' }}>
                                <i className="fa-solid fa-check" /> Sauvegarder
                              </button>
                              <button onClick={()=>setEditItem(null)} style={{ padding:'7px 10px', borderRadius:8, background:'#f9fafb', color:'#6b7280', border:'1.5px solid #e5e7eb', cursor:'pointer', fontSize:12 }}>
                                <i className="fa-solid fa-xmark" />
                              </button>
                            </div>
                          ) : (
                            <div style={{ display:'flex', gap:7 }}>
                              <button onClick={()=>setEditItem({id:item.id,qty:item.quantity,price:item.price})}
                                style={{ padding:'7px 10px', borderRadius:8, background:'#e0f7fa', color:'#22b3c1', border:'none', cursor:'pointer', fontSize:12 }}>
                                <i className="fa-solid fa-pen" />
                              </button>
                              <Link href={`/medicament/${item.medicine}`}
                                style={{ padding:'7px 10px', borderRadius:8, background:'#f0fdf4', color:'#15803d', textDecoration:'none', fontSize:12, display:'flex', alignItems:'center' }}>
                                <i className="fa-solid fa-eye" />
                              </Link>
                              <button onClick={()=>handleDelete(item.id)}
                                style={{ padding:'7px 10px', borderRadius:8, background:'#fee2e2', color:'#ef4444', border:'none', cursor:'pointer', fontSize:12 }}>
                                <i className="fa-solid fa-trash" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div style={{ padding:'48px', textAlign:'center', color:'#6b7280' }}>
                  <i className="fa-solid fa-box-open" style={{ fontSize:34, marginBottom:12, display:'block', opacity:0.3 }} />
                  <p style={{ fontWeight:600, marginBottom:14 }}>{stock.length===0?'Aucun médicament en stock.':'Aucun résultat pour ce filtre.'}</p>
                  {stock.length===0 && (
                    <div style={{ display:'flex', gap:10, justifyContent:'center', flexWrap:'wrap' }}>
                      <button onClick={()=>setShowCreateMed(true)} style={{ padding:'10px 18px', borderRadius:12, background:'linear-gradient(135deg,#15803d,#16a34a)', color:'#fff', border:'none', cursor:'pointer', fontWeight:700, fontSize:13, fontFamily:'Poppins,sans-serif', display:'flex', alignItems:'center', gap:7 }}>
                        <i className="fa-solid fa-capsules" /> Créer un médicament
                      </button>
                      <button onClick={()=>setShowAddStock(true)} style={{ padding:'10px 18px', borderRadius:12, background:'linear-gradient(135deg,#22b3c1,#0e9eb5)', color:'#fff', border:'none', cursor:'pointer', fontWeight:700, fontSize:13, fontFamily:'Poppins,sans-serif', display:'flex', alignItems:'center', gap:7 }}>
                        <i className="fa-solid fa-plus" /> Ajouter existant
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ══ MODAL : Ajouter médicament existant au stock ══ */}
      {showAddStock && (
        <div onClick={e=>{if(e.target===e.currentTarget)setShowAddStock(false);}}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
          <div style={{ background:'#fff', borderRadius:24, padding:32, width:'100%', maxWidth:420, boxShadow:'0 30px 80px rgba(0,0,0,0.2)' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:22 }}>
              <h3 style={{ fontSize:18, fontWeight:800, color:'#1f2937', display:'flex', alignItems:'center', gap:9, margin:0 }}>
                <span style={{ width:34, height:34, borderRadius:10, background:'rgba(34,179,193,0.1)', display:'flex', alignItems:'center', justifyContent:'center', color:'#22b3c1' }}>
                  <i className="fa-solid fa-plus" />
                </span>
                Ajouter au stock
              </h3>
              <button onClick={()=>{setShowAddStock(false);setAddErr('');}}
                style={{ background:'#f9fafb', border:'1.5px solid #e5e7eb', width:34, height:34, borderRadius:10, cursor:'pointer', fontSize:15, color:'#6b7280', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            {addErr && <div style={{ background:'#fef2f2', color:'#dc2626', padding:'10px 14px', borderRadius:10, marginBottom:16, fontSize:13 }}>⚠️ {addErr}</div>}
            <form onSubmit={handleAddStock} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div>
                <label style={lbl}>Médicament *</label>
                <select value={addItem.medicine} onChange={e=>setAddItem(p=>({...p,medicine:e.target.value}))} style={{...mInp,cursor:'pointer'}}>
                  <option value="">-- Choisir un médicament --</option>
                  {allMeds.map((m:any)=><option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div>
                  <label style={lbl}>Quantité *</label>
                  <input type="number" min="1" value={addItem.quantity} onChange={e=>setAddItem(p=>({...p,quantity:e.target.value}))} placeholder="50" style={mInp} />
                </div>
                <div>
                  <label style={lbl}>Prix (Ar) *</label>
                  <input type="number" min="1" value={addItem.price} onChange={e=>setAddItem(p=>({...p,price:e.target.value}))} placeholder="2500" style={mInp} />
                </div>
              </div>
              <button type="submit" disabled={addLoading}
                style={{ padding:'13px', borderRadius:13, background:'linear-gradient(135deg,#22b3c1,#0e9eb5)', color:'#fff', border:'none', cursor:addLoading?'not-allowed':'pointer', fontFamily:'Poppins,sans-serif', fontWeight:700, fontSize:15, opacity:addLoading?0.7:1, display:'flex', alignItems:'center', justifyContent:'center', gap:9, boxShadow:'0 4px 14px rgba(34,179,193,0.3)' }}>
                {addLoading ? <><i className="fa-solid fa-spinner fa-spin" /> Ajout...</> : <><i className="fa-solid fa-plus" /> Ajouter</>}
              </button>
            </form>
            <div style={{ marginTop:16, textAlign:'center' }}>
              <button onClick={()=>{setShowAddStock(false);setShowCreateMed(true);}}
                style={{ background:'none', border:'none', color:'#15803d', fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:'Poppins,sans-serif' }}>
                + Créer un nouveau médicament →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ MODAL : Créer nouveau médicament ══ */}
      {showCreateMed && (
        <div onClick={e=>{if(e.target===e.currentTarget)setShowCreateMed(false);}}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:24, overflowY:'auto' }}>
          <div style={{ background:'#fff', borderRadius:24, padding:32, width:'100%', maxWidth:520, boxShadow:'0 30px 80px rgba(0,0,0,0.2)', margin:'auto' }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:22 }}>
              <h3 style={{ fontSize:18, fontWeight:800, color:'#1f2937', display:'flex', alignItems:'center', gap:9, margin:0 }}>
                <span style={{ width:34, height:34, borderRadius:10, background:'rgba(21,128,61,0.1)', display:'flex', alignItems:'center', justifyContent:'center', color:'#15803d' }}>
                  <i className="fa-solid fa-capsules" />
                </span>
                Nouveau médicament
              </h3>
              <button onClick={()=>{setShowCreateMed(false);setCreateErr('');setMedPhoto(null);setMedPhotoPreview('');}}
                style={{ background:'#f9fafb', border:'1.5px solid #e5e7eb', width:34, height:34, borderRadius:10, cursor:'pointer', fontSize:15, color:'#6b7280', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            {createErr && <div style={{ background:'#fef2f2', color:'#dc2626', padding:'10px 14px', borderRadius:10, marginBottom:16, fontSize:13 }}>⚠️ {createErr}</div>}

            <form onSubmit={handleCreateMed} style={{ display:'flex', flexDirection:'column', gap:16 }}>

              {/* Photo upload */}
              <div>
                <label style={lbl}>Photo du médicament</label>
                <div style={{ display:'flex', gap:14, alignItems:'center' }}>
                  <div style={{ width:80, height:80, borderRadius:16, background:'#f9fafb', border:'2px dashed #e5e7eb', display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden', flexShrink:0, cursor:'pointer' }}
                    onClick={()=>photoInputRef.current?.click()}>
                    {medPhotoPreview
                      ? <img src={medPhotoPreview} alt="preview" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                      : <i className="fa-solid fa-camera" style={{ fontSize:22, color:'#9ca3af' }} />}
                  </div>
                  <div>
                    <button type="button" onClick={()=>photoInputRef.current?.click()}
                      style={{ padding:'8px 16px', borderRadius:10, background:'#f9fafb', border:'1.5px solid #e5e7eb', color:'#374151', cursor:'pointer', fontSize:13, fontWeight:600, fontFamily:'Poppins,sans-serif', display:'flex', alignItems:'center', gap:7 }}>
                      <i className="fa-solid fa-upload" /> {medPhoto ? medPhoto.name.substring(0,20)+'...' : 'Choisir une photo'}
                    </button>
                    <p style={{ fontSize:11, color:'#9ca3af', marginTop:5 }}>JPG, PNG — max 5 Mo</p>
                  </div>
                </div>
                <input ref={photoInputRef} type="file" accept="image/*" onChange={onPhotoChange} style={{ display:'none' }} />
              </div>

              {/* Infos médicament */}
              <div style={{ background:'#f9fafb', borderRadius:14, padding:16, border:'1.5px solid #f3f4f6' }}>
                <p style={{ fontSize:11, fontWeight:800, color:'#6b7280', textTransform:'uppercase', letterSpacing:'0.08em', margin:'0 0 14px' }}>📋 Informations</p>
                <div style={{ display:'flex', flexDirection:'column', gap:13 }}>
                  <div>
                    <label style={lbl}>Nom du médicament *</label>
                    <input type="text" value={newMed.name} onChange={e=>setNewMed(p=>({...p,name:e.target.value}))}
                      placeholder="Ex: Paracétamol 500mg" style={mInp} />
                  </div>
                  <div>
                    <label style={lbl}>Catégorie *</label>
                    <select value={newMed.category} onChange={e=>setNewMed(p=>({...p,category:e.target.value}))} style={{...mInp,cursor:'pointer'}}>
                      <option value="">-- Choisir une catégorie --</option>
                      {CATEGORIES.map(c=>(
                        <option key={c} value={c}>{CAT_ICONS[c]} {c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={lbl}>Description / Composition</label>
                    <textarea value={newMed.description} onChange={e=>setNewMed(p=>({...p,description:e.target.value}))}
                      placeholder="Indications, posologie, composition..."
                      rows={3} style={{...mInp, resize:'none'}} />
                  </div>
                  <label style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer' }}>
                    <input type="checkbox" checked={newMed.requires_prescription}
                      onChange={e=>setNewMed(p=>({...p,requires_prescription:e.target.checked}))}
                      style={{ width:18, height:18, accentColor:'#f59e0b', cursor:'pointer' }} />
                    <span style={{ fontSize:13, color:'#374151', fontWeight:600 }}>
                      <i className="fa-solid fa-file-prescription" style={{ color:'#f59e0b', marginRight:6 }} />
                      Ordonnance requise
                    </span>
                  </label>
                </div>
              </div>

              {/* Stock initial */}
              <div style={{ background:'#f0fdf4', borderRadius:14, padding:16, border:'1.5px solid #bbf7d0' }}>
                <p style={{ fontSize:11, fontWeight:800, color:'#15803d', textTransform:'uppercase', letterSpacing:'0.08em', margin:'0 0 14px' }}>📦 Stock initial</p>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  <div>
                    <label style={{...lbl,color:'#15803d'}}>Quantité *</label>
                    <input type="number" min="1" value={newMed.quantity} onChange={e=>setNewMed(p=>({...p,quantity:e.target.value}))}
                      placeholder="50" style={{...mInp,border:'1.5px solid #bbf7d0',background:'#fff'}} />
                  </div>
                  <div>
                    <label style={{...lbl,color:'#15803d'}}>Prix unitaire (Ar) *</label>
                    <input type="number" min="1" value={newMed.price} onChange={e=>setNewMed(p=>({...p,price:e.target.value}))}
                      placeholder="2500" style={{...mInp,border:'1.5px solid #bbf7d0',background:'#fff'}} />
                  </div>
                </div>
              </div>

              <button type="submit" disabled={createLoading}
                style={{ padding:'14px', borderRadius:13, background:'linear-gradient(135deg,#15803d,#16a34a)', color:'#fff', border:'none', cursor:createLoading?'not-allowed':'pointer', fontFamily:'Poppins,sans-serif', fontWeight:700, fontSize:15, opacity:createLoading?0.7:1, display:'flex', alignItems:'center', justifyContent:'center', gap:9, boxShadow:'0 4px 14px rgba(21,128,61,0.3)' }}>
                {createLoading
                  ? <><i className="fa-solid fa-spinner fa-spin" /> Création en cours...</>
                  : <><i className="fa-solid fa-capsules" /> Créer et ajouter au stock</>}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
