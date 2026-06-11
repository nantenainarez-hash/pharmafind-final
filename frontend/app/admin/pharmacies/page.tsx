'use client';
import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';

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

function Badge({ ok, yes, no }: { ok: boolean; yes: string; no: string }) {
  return (
    <span style={{
      padding:'3px 9px', borderRadius:20, fontSize:'.72rem', fontWeight:600,
      background: ok ? 'rgba(16,185,129,.15)' : 'rgba(245,158,11,.15)',
      color: ok ? '#10b981' : '#f59e0b',
      border: `1px solid ${ok ? 'rgba(16,185,129,.3)' : 'rgba(245,158,11,.3)'}`,
    }}>
      {ok ? yes : no}
    </span>
  );
}

export default function AdminPharmacies() {
  const searchParams  = useSearchParams();
  const [pharmacies, setPharmacies] = useState<any[]>([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [filterVerif, setFilterVerif] = useState(searchParams.get('verified') ?? '');
  const [msg, setMsg]   = useState('');
  const [msgOk, setMsgOk] = useState(true);
  const [detail, setDetail] = useState<any>(null); // modale détail

  const flash = (txt: string, ok = true) => { setMsg(txt); setMsgOk(ok); setTimeout(() => setMsg(''), 3000); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search)      params.set('search', search);
      if (filterVerif) params.set('verified', filterVerif);
      const d = await adminFetch(`/admin/pharmacies/?${params}`);
      setPharmacies(d.results || []);
    } catch (e: any) { flash(e.message, false); }
    finally { setLoading(false); }
  }, [search, filterVerif]);

  useEffect(() => { load(); }, [load]);

  const toggleVerify = async (id: number, name: string, cur: boolean) => {
    try {
      const d = await adminFetch(`/admin/pharmacies/${id}/verify/`, { method:'POST' });
      flash(`${name} : ${d.verified ? '✅ vérifiée' : '⚠️ vérification retirée'}`);
      setPharmacies(prev => prev.map(p => p.id === id ? { ...p, verified: d.verified } : p));
    } catch (e: any) { flash(e.message, false); }
  };

  const deletePharmacy = async (id: number, name: string) => {
    if (!confirm(`Supprimer la pharmacie "${name}" ? Cette action est irréversible.`)) return;
    try {
      await adminFetch(`/admin/pharmacies/${id}/`, { method:'DELETE' });
      flash(`Pharmacie "${name}" supprimée.`);
      setPharmacies(prev => prev.filter(p => p.id !== id));
    } catch (e: any) { flash(e.message, false); }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>

      {/* En-tête */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ color:'#f8fafc', margin:0, fontSize:'1.2rem', fontWeight:700 }}>🏥 Gestion des Pharmacies</h1>
          <p style={{ color:'#64748b', margin:'4px 0 0', fontSize:'.85rem' }}>{pharmacies.length} pharmacie(s) trouvée(s)</p>
        </div>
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
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher par nom, ville…"
          style={{
            flex:1, minWidth:200, padding:'9px 14px', borderRadius:8,
            background:'#1e293b', border:'1px solid #334155',
            color:'#f1f5f9', fontSize:'.88rem', outline:'none',
          }}
        />
        <select
          value={filterVerif}
          onChange={e => setFilterVerif(e.target.value)}
          style={{
            padding:'9px 14px', borderRadius:8, background:'#1e293b',
            border:'1px solid #334155', color:'#f1f5f9', fontSize:'.88rem',
          }}
        >
          <option value="">Toutes</option>
          <option value="true">Vérifiées</option>
          <option value="false">En attente</option>
        </select>
      </div>

      {/* Tableau */}
      {loading ? (
        <div style={{ color:'#6366f1', padding:20 }}>Chargement…</div>
      ) : pharmacies.length === 0 ? (
        <div style={{ color:'#64748b', padding:20 }}>Aucune pharmacie trouvée.</div>
      ) : (
        <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'.86rem' }}>
            <thead>
              <tr style={{ background:'#1e293b', color:'#64748b', textAlign:'left' }}>
                {['ID','Nom','Ville','Téléphone','Propriétaire','Produits','Commandes','Statut','Actions'].map(h => (
                  <th key={h} style={{ padding:'10px 14px', borderBottom:'1px solid #334155', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pharmacies.map((p, i) => (
                <tr key={p.id} style={{ background: i%2===0?'#0f172a':'transparent', transition:'background .15s' }}>
                  <td style={{ padding:'10px 14px', color:'#64748b' }}>#{p.id}</td>
                  <td style={{ padding:'10px 14px', color:'#f1f5f9', fontWeight:600 }}>{p.name}</td>
                  <td style={{ padding:'10px 14px', color:'#94a3b8' }}>{p.city}</td>
                  <td style={{ padding:'10px 14px', color:'#94a3b8' }}>{p.phone}</td>
                  <td style={{ padding:'10px 14px', color:'#94a3b8' }}>
                    {p.owner_name || <span style={{ color:'#ef4444', fontSize:'.78rem' }}>Sans propriétaire</span>}
                  </td>
                  <td style={{ padding:'10px 14px', color:'#a5b4fc', textAlign:'center' }}>{p.total_products}</td>
                  <td style={{ padding:'10px 14px', color:'#a5b4fc', textAlign:'center' }}>{p.total_orders}</td>
                  <td style={{ padding:'10px 14px' }}>
                    <Badge ok={p.verified} yes="✅ Vérifiée" no="⏳ En attente" />
                  </td>
                  <td style={{ padding:'10px 14px' }}>
                    <div style={{ display:'flex', gap:6, flexWrap:'nowrap' }}>
                      <button
                        onClick={() => toggleVerify(p.id, p.name, p.verified)}
                        style={{
                          padding:'5px 10px', borderRadius:6, fontSize:'.76rem', cursor:'pointer',
                          background: p.verified ? 'rgba(245,158,11,.15)' : 'rgba(16,185,129,.15)',
                          border: p.verified ? '1px solid rgba(245,158,11,.3)' : '1px solid rgba(16,185,129,.3)',
                          color: p.verified ? '#fbbf24' : '#10b981',
                        }}
                      >
                        {p.verified ? 'Désactiver' : 'Vérifier'}
                      </button>
                      <button
                        onClick={() => setDetail(p)}
                        style={{
                          padding:'5px 10px', borderRadius:6, fontSize:'.76rem', cursor:'pointer',
                          background:'rgba(99,102,241,.1)', border:'1px solid rgba(99,102,241,.3)',
                          color:'#a5b4fc',
                        }}
                      >
                        Détail
                      </button>
                      <button
                        onClick={() => deletePharmacy(p.id, p.name)}
                        style={{
                          padding:'5px 10px', borderRadius:6, fontSize:'.76rem', cursor:'pointer',
                          background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)',
                          color:'#f87171',
                        }}
                      >
                        Suppr.
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modale détail */}
      {detail && (
        <div
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.7)', zIndex:50, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
          onClick={() => setDetail(null)}
        >
          <div
            style={{
              background:'#1e293b', borderRadius:14, border:'1px solid #334155',
              padding:28, minWidth:340, maxWidth:480, width:'100%',
            }}
            onClick={e => e.stopPropagation()}
          >
            <h2 style={{ color:'#f8fafc', margin:'0 0 16px', fontSize:'1.1rem' }}>🏥 {detail.name}</h2>
            {[
              ['ID', `#${detail.id}`],
              ['Ville', detail.city],
              ['Adresse', detail.address],
              ['Téléphone', detail.phone],
              ['Horaires', detail.opening_hours],
              ['Propriétaire', detail.owner_name || '—'],
              ['Email propriétaire', detail.owner_email || '—'],
              ['Produits en stock', detail.total_products],
              ['Commandes total', detail.total_orders],
              ['Inscription', new Date(detail.created_at).toLocaleDateString('fr-FR')],
            ].map(([k, v]) => (
              <div key={String(k)} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid #334155' }}>
                <span style={{ color:'#64748b', fontSize:'.84rem' }}>{k}</span>
                <span style={{ color:'#e2e8f0', fontSize:'.84rem', textAlign:'right', maxWidth:260 }}>{String(v)}</span>
              </div>
            ))}
            <button
              onClick={() => setDetail(null)}
              style={{
                marginTop:18, width:'100%', padding:'10px',
                background:'rgba(99,102,241,.15)', border:'1px solid rgba(99,102,241,.3)',
                borderRadius:8, color:'#a5b4fc', cursor:'pointer',
              }}
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
