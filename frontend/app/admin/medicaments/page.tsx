'use client';
import { useState, useEffect, useCallback, useRef } from 'react';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';
function getToken() { return typeof window !== 'undefined' ? localStorage.getItem('pharmafind_token') : null; }

async function adminFetch(path: string, opts: RequestInit = {}) {
  const r = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { 'Content-Type':'application/json', Authorization:`Token ${getToken()}`, ...(opts.headers as any) },
  });
  if (r.status === 204) return null;
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.detail || `HTTP ${r.status}`); }
  return r.json();
}

const CATEGORIES = [
  'Analgésique','Antibiotique','Anti-inflammatoire','Antidiabétique',
  'Gastro-entérologie','Vitamines','Antihistaminique','Cardiovasculaire',
  'Dermatologie','Autre',
];

const CAT_COLORS: Record<string,string> = {
  'Analgésique':'#f59e0b','Antibiotique':'#10b981','Anti-inflammatoire':'#ef4444',
  'Antidiabétique':'#8b5cf6','Gastro-entérologie':'#06b6d4','Vitamines':'#22c55e',
  'Antihistaminique':'#ec4899','Cardiovasculaire':'#f87171','Dermatologie':'#a78bfa','Autre':'#94a3b8',
};

const EMPTY_FORM = { name:'', category:'Autre', description:'', requires_prescription:false };

export default function AdminMedicaments() {
  const [medicines, setMedicines] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [msg, setMsg]   = useState('');
  const [msgOk, setMsgOk] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imgFile, setImgFile] = useState<File|null>(null);
  const [imgPreview, setImgPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const imgRef = useRef<HTMLInputElement>(null);

  const [editId, setEditId] = useState<number|null>(null);

  const flash = (txt: string, ok = true) => { setMsg(txt); setMsgOk(ok); setTimeout(() => setMsg(''), 3000); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (search)    p.set('search', search);
      if (catFilter) p.set('category', catFilter);
      const d = await adminFetch(`/admin/medicines/?${p}`);
      setMedicines(d.results || []);
    } catch (e: any) { flash(e.message, false); }
    finally { setLoading(false); }
  }, [search, catFilter]);

  useEffect(() => { load(); }, [load]);

  const handleImgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setImgFile(f);
    const r = new FileReader();
    r.onload = ev => setImgPreview(ev.target?.result as string);
    r.readAsDataURL(f);
  };

  const handleCreate = async () => {
    if (!form.name.trim()) { flash('Le nom est obligatoire.', false); return; }
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (imgFile) fd.append('image', imgFile);
      const r = await fetch(`${BASE}/admin/medicines/`, {
        method: 'POST',
        headers: { Authorization: `Token ${getToken()}` },
        body: fd,
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.detail || 'Erreur'); }
      const d = await r.json();
      flash(`💊 "${d.name}" ajouté au catalogue.`);
      setShowCreate(false);
      setForm(EMPTY_FORM); setImgFile(null); setImgPreview('');
      load();
    } catch (e: any) { flash(e.message, false); }
    finally { setSaving(false); }
  };

  const deleteMed = async (id: number, name: string) => {
    if (!confirm(`Supprimer "${name}" du catalogue ? Les stocks liés seront aussi supprimés.`)) return;
    try {
      await adminFetch(`/admin/medicines/${id}/`, { method:'DELETE' });
      flash(`"${name}" supprimé.`);
      setMedicines(prev => prev.filter(m => m.id !== id));
    } catch (e: any) { flash(e.message, false); }
  };

  const toggleRx = async (id: number, cur: boolean) => {
    try {
      await adminFetch(`/admin/medicines/${id}/`, {
        method: 'PATCH',
        body: JSON.stringify({ requires_prescription: !cur }),
      });
      setMedicines(prev => prev.map(m => m.id === id ? { ...m, requires_prescription: !cur } : m));
      flash(cur ? 'Ordonnance non requise.' : 'Ordonnance requise activée.');
    } catch (e: any) { flash(e.message, false); }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>

      {/* En-tête */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ color:'#f8fafc', margin:0, fontSize:'1.2rem', fontWeight:700 }}>💊 Catalogue des Médicaments</h1>
          <p style={{ color:'#64748b', margin:'4px 0 0', fontSize:'.85rem' }}>{medicines.length} médicament(s)</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setEditId(null); setForm(EMPTY_FORM); setImgFile(null); setImgPreview(''); }}
          style={{
            padding:'10px 18px', borderRadius:8,
            background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
            border:'none', color:'#fff', fontWeight:600, fontSize:'.88rem', cursor:'pointer',
          }}
        >
          + Nouveau médicament
        </button>
      </div>

      {/* Flash */}
      {msg && (
        <div style={{
          padding:'12px 16px', borderRadius:8, fontSize:'.88rem',
          background: msgOk ? 'rgba(16,185,129,.1)' : 'rgba(239,68,68,.1)',
          border: `1px solid ${msgOk ? 'rgba(16,185,129,.3)' : 'rgba(239,68,68,.3)'}`,
          color: msgOk ? '#10b981' : '#f87171',
        }}>{msg}</div>
      )}

      {/* Filtres */}
      <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher un médicament…"
          style={{ flex:1, minWidth:200, padding:'9px 14px', borderRadius:8,
            background:'#1e293b', border:'1px solid #334155', color:'#f1f5f9', fontSize:'.88rem', outline:'none' }}
        />
        <select
          value={catFilter} onChange={e => setCatFilter(e.target.value)}
          style={{ padding:'9px 14px', borderRadius:8, background:'#1e293b',
            border:'1px solid #334155', color:'#f1f5f9', fontSize:'.88rem' }}
        >
          <option value="">Toutes catégories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Grille */}
      {loading ? (
        <div style={{ color:'#6366f1' }}>Chargement…</div>
      ) : medicines.length === 0 ? (
        <div style={{ color:'#64748b' }}>Aucun médicament.</div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:14 }}>
          {medicines.map(m => {
            const color = CAT_COLORS[m.category] || '#94a3b8';
            return (
              <div key={m.id} style={{
                background:'#1e293b', borderRadius:12, border:'1px solid #334155',
                overflow:'hidden', display:'flex', flexDirection:'column',
              }}>
                {/* Image */}
                <div style={{ height:100, background:'#0f172a', display:'flex', alignItems:'center', justifyContent:'center' }}>
                  {m.image
                    ? <img src={m.image} alt={m.name} style={{ maxHeight:'100%', maxWidth:'100%', objectFit:'cover' }} />
                    : <span style={{ fontSize:'2.5rem' }}>💊</span>
                  }
                </div>
                <div style={{ padding:'14px 16px', flex:1, display:'flex', flexDirection:'column', gap:8 }}>
                  <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8 }}>
                    <span style={{ color:'#f1f5f9', fontWeight:600, fontSize:'.92rem' }}>{m.name}</span>
                    <span style={{
                      padding:'2px 8px', borderRadius:20, fontSize:'.68rem', fontWeight:600,
                      background:`${color}22`, color, border:`1px solid ${color}44`, flexShrink:0,
                    }}>{m.category}</span>
                  </div>
                  <div style={{ color:'#64748b', fontSize:'.78rem', lineHeight:1.4 }}>
                    {m.description || 'Aucune description'}
                  </div>
                  <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
                    <span style={{
                      padding:'2px 8px', borderRadius:12, fontSize:'.73rem',
                      background: m.requires_prescription ? 'rgba(239,68,68,.15)' : 'rgba(16,185,129,.15)',
                      color: m.requires_prescription ? '#f87171' : '#10b981',
                    }}>
                      {m.requires_prescription ? '📋 Ordonnance requise' : '✅ Sans ordonnance'}
                    </span>
                    <span style={{ padding:'2px 8px', borderRadius:12, fontSize:'.73rem',
                      background:'rgba(99,102,241,.15)', color:'#a5b4fc' }}>
                      📦 {m.stock_count} officine(s)
                    </span>
                  </div>
                  <div style={{ display:'flex', gap:6, marginTop:'auto', paddingTop:8 }}>
                    <button
                      onClick={() => toggleRx(m.id, m.requires_prescription)}
                      style={{
                        flex:1, padding:'6px', borderRadius:6, fontSize:'.76rem', cursor:'pointer',
                        background:'rgba(99,102,241,.1)', border:'1px solid rgba(99,102,241,.3)', color:'#a5b4fc',
                      }}
                    >
                      {m.requires_prescription ? '🔓 Retirer Rx' : '🔒 Mettre Rx'}
                    </button>
                    <button
                      onClick={() => deleteMed(m.id, m.name)}
                      style={{
                        flex:1, padding:'6px', borderRadius:6, fontSize:'.76rem', cursor:'pointer',
                        background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)', color:'#f87171',
                      }}
                    >
                      🗑 Supprimer
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modale création */}
      {showCreate && (
        <div
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.75)', zIndex:50,
            display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
          onClick={() => setShowCreate(false)}
        >
          <div
            style={{ background:'#1e293b', borderRadius:14, border:'1px solid #334155',
              padding:28, width:'100%', maxWidth:440 }}
            onClick={e => e.stopPropagation()}
          >
            <h2 style={{ color:'#f8fafc', margin:'0 0 20px', fontSize:'1.1rem' }}>+ Nouveau médicament</h2>

            {/* Preview image */}
            <div
              onClick={() => imgRef.current?.click()}
              style={{
                height:100, marginBottom:16, borderRadius:10, border:'2px dashed #334155',
                display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer',
                background:'#0f172a', overflow:'hidden',
              }}
            >
              {imgPreview
                ? <img src={imgPreview} style={{ maxHeight:'100%', maxWidth:'100%', objectFit:'contain' }} />
                : <span style={{ color:'#64748b', fontSize:'.84rem' }}>📷 Cliquer pour ajouter une photo</span>
              }
            </div>
            <input ref={imgRef} type="file" accept="image/*" onChange={handleImgChange} style={{ display:'none' }} />

            {[
              { label:'Nom du médicament *', key:'name', type:'text' },
              { label:'Description', key:'description', type:'text' },
            ].map(f => (
              <div key={f.key} style={{ marginBottom:14 }}>
                <label style={{ color:'#94a3b8', fontSize:'.8rem', display:'block', marginBottom:5 }}>{f.label}</label>
                <input
                  value={(form as any)[f.key]}
                  onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                  style={{ width:'100%', padding:'9px 12px', borderRadius:8,
                    background:'#0f172a', border:'1px solid #334155', color:'#f1f5f9',
                    fontSize:'.88rem', outline:'none', boxSizing:'border-box' }}
                />
              </div>
            ))}

            <div style={{ marginBottom:14 }}>
              <label style={{ color:'#94a3b8', fontSize:'.8rem', display:'block', marginBottom:5 }}>Catégorie</label>
              <select
                value={form.category}
                onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                style={{ width:'100%', padding:'9px 12px', borderRadius:8,
                  background:'#0f172a', border:'1px solid #334155', color:'#f1f5f9', fontSize:'.88rem' }}
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <label style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer', marginBottom:20 }}>
              <input
                type="checkbox"
                checked={form.requires_prescription}
                onChange={e => setForm(p => ({ ...p, requires_prescription: e.target.checked }))}
              />
              <span style={{ color:'#94a3b8', fontSize:'.88rem' }}>Ordonnance requise</span>
            </label>

            <div style={{ display:'flex', gap:10 }}>
              <button
                onClick={() => setShowCreate(false)}
                style={{ flex:1, padding:'10px', borderRadius:8, background:'transparent',
                  border:'1px solid #334155', color:'#64748b', cursor:'pointer' }}
              >
                Annuler
              </button>
              <button
                onClick={handleCreate}
                disabled={saving}
                style={{ flex:1, padding:'10px', borderRadius:8,
                  background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
                  border:'none', color:'#fff', fontWeight:600, cursor:'pointer',
                  opacity: saving ? .6 : 1 }}
              >
                {saving ? 'Enregistrement…' : '✓ Créer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
