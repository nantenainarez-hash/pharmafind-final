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

const STATUS_LABELS: Record<string,string> = {
  pending:'En attente', confirmed:'Confirmée', ready:'Prête', completed:'Complétée', cancelled:'Annulée',
};
const STATUS_COLORS: Record<string,string> = {
  pending:'#f59e0b', confirmed:'#3b82f6', ready:'#8b5cf6', completed:'#10b981', cancelled:'#ef4444',
};

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] || '#94a3b8';
  return (
    <span style={{
      padding:'3px 9px', borderRadius:20, fontSize:'.72rem', fontWeight:600,
      background:`${color}22`, color, border:`1px solid ${color}44`,
    }}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

function formatAr(val: number) {
  return `${Number(val).toLocaleString('fr-FR')} Ar`;
}

export default function AdminCommandes() {
  const searchParams = useSearchParams();
  const [orders, setOrders]     = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') ?? '');
  const [msg, setMsg]   = useState('');
  const [msgOk, setMsgOk] = useState(true);
  const [detail, setDetail]   = useState<any>(null);
  const [detailLoad, setDetailLoad] = useState(false);

  const flash = (txt: string, ok = true) => { setMsg(txt); setMsgOk(ok); setTimeout(() => setMsg(''), 3000); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (search)       p.set('search', search);
      if (statusFilter) p.set('status', statusFilter);
      const d = await adminFetch(`/admin/orders/?${p}`);
      setOrders(d.results || []);
    } catch (e: any) { flash(e.message, false); }
    finally { setLoading(false); }
  }, [search, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (id: number) => {
    setDetailLoad(true);
    try {
      const d = await adminFetch(`/admin/orders/${id}/`);
      setDetail(d);
    } catch (e: any) { flash(e.message, false); }
    finally { setDetailLoad(false); }
  };

  const forceStatus = async (id: number, newStatus: string) => {
    try {
      await adminFetch(`/admin/orders/${id}/`, { method:'PATCH', body: JSON.stringify({ status: newStatus }) });
      flash(`Commande #${id} mise à jour → ${STATUS_LABELS[newStatus]}`);
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status: newStatus, status_display: STATUS_LABELS[newStatus] } : o));
      if (detail?.id === id) setDetail((d: any) => ({ ...d, status: newStatus }));
    } catch (e: any) { flash(e.message, false); }
  };

  // Compteurs statut
  const statusCounts = Object.keys(STATUS_LABELS).reduce((acc, s) => {
    acc[s] = orders.filter(o => o.status === s).length;
    return acc;
  }, {} as Record<string,number>);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>

      {/* En-tête */}
      <div>
        <h1 style={{ color:'#f8fafc', margin:0, fontSize:'1.2rem', fontWeight:700 }}>📦 Gestion des Commandes</h1>
        <div style={{ display:'flex', gap:10, marginTop:8, flexWrap:'wrap' }}>
          {Object.entries(STATUS_LABELS).map(([s, l]) => (
            <button
              key={s}
              onClick={() => setStatusFilter(statusFilter === s ? '' : s)}
              style={{
                padding:'4px 12px', borderRadius:20, fontSize:'.76rem', cursor:'pointer',
                fontWeight: statusFilter === s ? 700 : 400,
                background: statusFilter === s ? `${STATUS_COLORS[s]}33` : 'rgba(30,41,59,.8)',
                border: `1px solid ${statusFilter === s ? STATUS_COLORS[s] : '#334155'}`,
                color: statusFilter === s ? STATUS_COLORS[s] : '#94a3b8',
              }}
            >
              {l} ({statusCounts[s] || 0})
            </button>
          ))}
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

      {/* Barre de recherche */}
      <input
        value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Rechercher par client ou pharmacie…"
        style={{ padding:'9px 14px', borderRadius:8, width:'100%', boxSizing:'border-box',
          background:'#1e293b', border:'1px solid #334155', color:'#f1f5f9', fontSize:'.88rem', outline:'none' }}
      />

      {/* Tableau */}
      {loading ? (
        <div style={{ color:'#6366f1' }}>Chargement…</div>
      ) : orders.length === 0 ? (
        <div style={{ color:'#64748b' }}>Aucune commande.</div>
      ) : (
        <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'.85rem' }}>
            <thead>
              <tr style={{ background:'#1e293b', color:'#64748b', textAlign:'left' }}>
                {['CMD','Client','Pharmacie','Articles','Total','Statut','Date','Actions'].map(h => (
                  <th key={h} style={{ padding:'10px 14px', borderBottom:'1px solid #334155', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((o, i) => (
                <tr key={o.id} style={{ background: i%2===0?'#0f172a':'transparent' }}>
                  <td style={{ padding:'10px 14px', color:'#6366f1', fontWeight:700 }}>#{String(o.id).padStart(4,'0')}</td>
                  <td style={{ padding:'10px 14px', color:'#f1f5f9' }}>{o.client_name}</td>
                  <td style={{ padding:'10px 14px', color:'#94a3b8' }}>{o.pharmacy_name}</td>
                  <td style={{ padding:'10px 14px', color:'#a5b4fc', textAlign:'center' }}>{o.items_count}</td>
                  <td style={{ padding:'10px 14px', color:'#fbbf24', fontWeight:600 }}>{formatAr(o.total_price)}</td>
                  <td style={{ padding:'10px 14px' }}><StatusBadge status={o.status} /></td>
                  <td style={{ padding:'10px 14px', color:'#64748b', fontSize:'.78rem' }}>
                    {new Date(o.created_at).toLocaleDateString('fr-FR')}
                  </td>
                  <td style={{ padding:'10px 14px' }}>
                    <div style={{ display:'flex', gap:5 }}>
                      <button onClick={() => openDetail(o.id)}
                        style={{ padding:'5px 10px', borderRadius:6, fontSize:'.76rem', cursor:'pointer',
                          background:'rgba(99,102,241,.1)', border:'1px solid rgba(99,102,241,.3)', color:'#a5b4fc' }}>
                        Détail
                      </button>
                      {o.status !== 'completed' && o.status !== 'cancelled' && (
                        <button onClick={() => forceStatus(o.id, 'cancelled')}
                          style={{ padding:'5px 10px', borderRadius:6, fontSize:'.76rem', cursor:'pointer',
                            background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)', color:'#f87171' }}>
                          Annuler
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modale détail */}
      {(detail || detailLoad) && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.75)', zIndex:50,
          display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
          onClick={() => setDetail(null)}>
          <div style={{ background:'#1e293b', borderRadius:14, border:'1px solid #334155',
            padding:28, width:'100%', maxWidth:520, maxHeight:'90vh', overflowY:'auto' }}
            onClick={e => e.stopPropagation()}>

            {detailLoad ? (
              <div style={{ color:'#6366f1' }}>Chargement…</div>
            ) : detail ? (
              <>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:18 }}>
                  <h2 style={{ color:'#f8fafc', margin:0, fontSize:'1.1rem' }}>
                    Commande #{String(detail.id).padStart(4,'0')}
                  </h2>
                  <StatusBadge status={detail.status} />
                </div>

                {/* Infos */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:18 }}>
                  {[
                    ['Client',    detail.client_name],
                    ['Email',     detail.client_email],
                    ['Téléphone', detail.client_phone || '—'],
                    ['Pharmacie', detail.pharmacy_name],
                    ['Adresse',   detail.pharmacy_address],
                    ['Total',     formatAr(detail.total_price)],
                    ['Note',      detail.note || '—'],
                    ['Date',      new Date(detail.created_at).toLocaleString('fr-FR')],
                  ].map(([k, v]) => (
                    <div key={String(k)} style={{ background:'#0f172a', borderRadius:8, padding:'10px 12px' }}>
                      <div style={{ color:'#64748b', fontSize:'.74rem', marginBottom:3 }}>{k}</div>
                      <div style={{ color:'#e2e8f0', fontSize:'.85rem' }}>{String(v)}</div>
                    </div>
                  ))}
                </div>

                {/* Articles */}
                <h3 style={{ color:'#94a3b8', fontSize:'.84rem', fontWeight:600, margin:'0 0 10px', textTransform:'uppercase', letterSpacing:'.5px' }}>
                  Articles commandés
                </h3>
                <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:18 }}>
                  {(detail.items || []).map((item: any) => (
                    <div key={item.id} style={{ display:'flex', justifyContent:'space-between',
                      padding:'8px 12px', background:'#0f172a', borderRadius:8 }}>
                      <span style={{ color:'#e2e8f0', fontSize:'.85rem' }}>{item.medicine_name}</span>
                      <span style={{ color:'#a5b4fc', fontSize:'.85rem' }}>
                        {item.quantity}× {formatAr(item.unit_price)} = <strong style={{ color:'#fbbf24' }}>{formatAr(item.subtotal)}</strong>
                      </span>
                    </div>
                  ))}
                </div>

                {/* Forcer statut */}
                <div style={{ marginBottom:16 }}>
                  <label style={{ color:'#94a3b8', fontSize:'.78rem', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'.5px' }}>
                    Forcer le statut (admin)
                  </label>
                  <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                    {Object.entries(STATUS_LABELS).map(([s, l]) => (
                      <button key={s}
                        onClick={() => forceStatus(detail.id, s)}
                        disabled={detail.status === s}
                        style={{
                          padding:'5px 12px', borderRadius:6, fontSize:'.76rem', cursor:'pointer',
                          background: detail.status === s ? `${STATUS_COLORS[s]}33` : 'rgba(30,41,59,.8)',
                          border: `1px solid ${STATUS_COLORS[s]}66`,
                          color: STATUS_COLORS[s],
                          opacity: detail.status === s ? 1 : .7,
                          fontWeight: detail.status === s ? 700 : 400,
                        }}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                <button onClick={() => setDetail(null)}
                  style={{ width:'100%', padding:'10px', borderRadius:8, background:'transparent',
                    border:'1px solid #334155', color:'#64748b', cursor:'pointer' }}>
                  Fermer
                </button>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
