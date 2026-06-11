'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

function getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('pharmafind_token');
}

async function adminFetch(path: string) {
  const r = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Token ${getToken()}` },
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

// ── Composants ──────────────────────────────────────────────────────────────

function KPI({ icon, label, value, sub, color = '#6366f1' }: any) {
  return (
    <div style={{
      background:'#1e293b', borderRadius:12,
      padding:'20px 22px', border:'1px solid #334155',
      display:'flex', flexDirection:'column', gap:4,
    }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <span style={{ fontSize:'1.6rem' }}>{icon}</span>
        {sub && <span style={{ color:'#94a3b8', fontSize:'.75rem' }}>{sub}</span>}
      </div>
      <div style={{ color:'#f8fafc', fontSize:'1.6rem', fontWeight:700, marginTop:4 }}>
        {value ?? '—'}
      </div>
      <div style={{ color:'#64748b', fontSize:'.82rem' }}>{label}</div>
      <div style={{ height:3, borderRadius:2, background: color, opacity:.4, marginTop:6 }} />
    </div>
  );
}

function MiniBar({ day, val, max }: { day: string; val: number; max: number }) {
  const h = max > 0 ? Math.round((val / max) * 60) : 0;
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
      <div style={{ fontSize:'.7rem', color:'#94a3b8' }}>{val}</div>
      <div style={{
        width:20, height:60, background:'#1e293b', borderRadius:4,
        display:'flex', alignItems:'flex-end', overflow:'hidden',
      }}>
        <div style={{ width:'100%', height:h, background:'#6366f1', borderRadius:4, transition:'height .4s' }} />
      </div>
      <div style={{ fontSize:'.68rem', color:'#64748b' }}>{day}</div>
    </div>
  );
}

// ── Page principale ──────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const router = useRouter();
  const [data, setData]     = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');

  useEffect(() => {
    adminFetch('/admin/dashboard/')
      .then(d => { setData(d); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, []);

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:400 }}>
      <div style={{ color:'#6366f1', fontSize:'1rem' }}>Chargement des statistiques…</div>
    </div>
  );

  if (error) return (
    <div style={{
      background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)',
      borderRadius:10, padding:'20px', color:'#f87171',
    }}>
      Erreur : {error}
    </div>
  );

  const maxOrders = Math.max(...(data.daily_activity || []).map((d: any) => d.commandes), 1);

  const STATUS_COLORS: Record<string, string> = {
    pending:   '#f59e0b',
    confirmed: '#3b82f6',
    ready:     '#8b5cf6',
    completed: '#10b981',
    cancelled: '#ef4444',
  };
  const STATUS_LABELS: Record<string, string> = {
    pending:   'En attente',
    confirmed: 'Confirmées',
    ready:     'Prêtes',
    completed: 'Complétées',
    cancelled: 'Annulées',
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>

      {/* ── Bienvenue ── */}
      <div style={{
        background:'linear-gradient(135deg,#1e293b,#0f172a)',
        border:'1px solid #334155', borderRadius:14, padding:'22px 28px',
        display:'flex', alignItems:'center', gap:16,
      }}>
        <span style={{ fontSize:'2rem' }}>🩺</span>
        <div>
          <h1 style={{ color:'#f8fafc', margin:0, fontSize:'1.25rem', fontWeight:700 }}>
            Tableau de bord — PharmaFind Admin
          </h1>
          <p style={{ color:'#64748b', margin:'4px 0 0', fontSize:'.88rem' }}>
            Vue d'ensemble de la plateforme en temps réel
          </p>
        </div>
      </div>

      {/* ── KPIs principaux ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(190px,1fr))', gap:14 }}>
        <KPI icon="👥" label="Utilisateurs total" value={data.users.total}
          sub={`+${data.users.new_30d} ce mois`} color="#6366f1" />
        <KPI icon="🏥" label="Pharmacies vérifiées" value={data.pharmacies.verified}
          sub={`${data.pharmacies.pending_verification} en attente`} color="#10b981" />
        <KPI icon="💊" label="Médicaments catalogue" value={data.medicines.total}
          color="#8b5cf6" />
        <KPI icon="📦" label="Commandes totales" value={data.orders.total}
          sub={`${data.orders.new_7d} cette semaine`} color="#f59e0b" />
        <KPI icon="✅" label="Commandes complétées" value={data.orders.completed}
          color="#10b981" />
        <KPI icon="💰" label="Chiffre d'affaires" color="#06b6d4"
          value={`${Number(data.revenue).toLocaleString('fr-FR')} Ar`} />
      </div>

      {/* ── Activité 7 jours + Statuts ── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>

        {/* Activité journalière */}
        <div style={{
          background:'#1e293b', borderRadius:12, padding:'20px',
          border:'1px solid #334155',
        }}>
          <h3 style={{ color:'#f1f5f9', margin:'0 0 16px', fontSize:'.95rem', fontWeight:600 }}>
            📈 Commandes — 7 derniers jours
          </h3>
          <div style={{ display:'flex', alignItems:'flex-end', gap:10, justifyContent:'space-around' }}>
            {(data.daily_activity || []).map((d: any) => (
              <MiniBar key={d.date} day={d.date} val={d.commandes} max={maxOrders} />
            ))}
          </div>
        </div>

        {/* Répartition par statut */}
        <div style={{
          background:'#1e293b', borderRadius:12, padding:'20px',
          border:'1px solid #334155',
        }}>
          <h3 style={{ color:'#f1f5f9', margin:'0 0 16px', fontSize:'.95rem', fontWeight:600 }}>
            📊 Répartition des commandes
          </h3>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {(data.orders.by_status || []).map((s: any) => {
              const pct = data.orders.total > 0 ? Math.round((s.count / data.orders.total) * 100) : 0;
              const color = STATUS_COLORS[s.status] || '#94a3b8';
              return (
                <div key={s.status}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                    <span style={{ color:'#94a3b8', fontSize:'.82rem' }}>{STATUS_LABELS[s.status] || s.status}</span>
                    <span style={{ color, fontSize:'.82rem', fontWeight:600 }}>{s.count} ({pct}%)</span>
                  </div>
                  <div style={{ height:6, borderRadius:3, background:'#0f172a' }}>
                    <div style={{ height:'100%', borderRadius:3, background:color, width:`${pct}%`, transition:'width .5s' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Résumé pharmacies + top médicaments ── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>

        {/* Pharmacies */}
        <div style={{
          background:'#1e293b', borderRadius:12, padding:'20px',
          border:'1px solid #334155',
        }}>
          <h3 style={{ color:'#f1f5f9', margin:'0 0 14px', fontSize:'.95rem', fontWeight:600 }}>
            🏥 État des pharmacies
          </h3>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {[
              { label:'Total inscrites',    val: data.pharmacies.total,                color:'#6366f1' },
              { label:'Vérifiées ✅',        val: data.pharmacies.verified,             color:'#10b981' },
              { label:'En attente de vérif',val: data.pharmacies.pending_verification, color:'#f59e0b' },
            ].map(r => (
              <div key={r.label} style={{
                display:'flex', justifyContent:'space-between', alignItems:'center',
                padding:'8px 12px', borderRadius:8, background:'#0f172a',
              }}>
                <span style={{ color:'#94a3b8', fontSize:'.84rem' }}>{r.label}</span>
                <span style={{ color:r.color, fontWeight:700, fontSize:'1rem' }}>{r.val}</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => router.push('/admin/pharmacies?verified=false')}
            style={{
              marginTop:14, width:'100%', padding:'9px',
              background:'rgba(245,158,11,.1)', border:'1px solid rgba(245,158,11,.3)',
              borderRadius:8, color:'#fbbf24', fontSize:'.84rem', cursor:'pointer',
            }}
          >
            Voir les pharmacies en attente →
          </button>
        </div>

        {/* Top médicaments */}
        <div style={{
          background:'#1e293b', borderRadius:12, padding:'20px',
          border:'1px solid #334155',
        }}>
          <h3 style={{ color:'#f1f5f9', margin:'0 0 14px', fontSize:'.95rem', fontWeight:600 }}>
            💊 Top médicaments commandés
          </h3>
          {data.top_medicines.length === 0 ? (
            <p style={{ color:'#64748b', fontSize:'.85rem' }}>Aucune donnée</p>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {data.top_medicines.map((m: any, i: number) => (
                <div key={i} style={{
                  display:'flex', alignItems:'center', gap:12,
                  padding:'8px 12px', borderRadius:8, background:'#0f172a',
                }}>
                  <span style={{ color:'#6366f1', fontWeight:700, fontSize:'.9rem', width:20 }}>#{i+1}</span>
                  <span style={{ color:'#e2e8f0', fontSize:'.85rem', flex:1 }}>{m.medicine__name}</span>
                  <span style={{ color:'#94a3b8', fontSize:'.8rem' }}>{m.total_orders} cmd</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Raccourcis ── */}
      <div style={{
        background:'#1e293b', borderRadius:12, padding:'20px',
        border:'1px solid #334155',
      }}>
        <h3 style={{ color:'#f1f5f9', margin:'0 0 14px', fontSize:'.95rem', fontWeight:600 }}>
          ⚡ Accès rapides
        </h3>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          {[
            { label:'Pharmacies en attente', href:'/admin/pharmacies?verified=false', icon:'⏳' },
            { label:'Commandes en attente',   href:'/admin/commandes?status=pending',  icon:'📦' },
            { label:'Tous les utilisateurs',  href:'/admin/utilisateurs',              icon:'👥' },
            { label:'Gérer les médicaments',  href:'/admin/medicaments',               icon:'💊' },
          ].map(l => (
            <button
              key={l.href}
              onClick={() => router.push(l.href)}
              style={{
                padding:'10px 16px', borderRadius:8,
                background:'rgba(99,102,241,.1)', border:'1px solid rgba(99,102,241,.25)',
                color:'#a5b4fc', fontSize:'.84rem', cursor:'pointer', fontWeight:500,
              }}
            >
              {l.icon} {l.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
