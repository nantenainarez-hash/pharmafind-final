'use client';
import { useState, useEffect, useCallback } from 'react';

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

const ROLE_LABELS: Record<string,string> = { client:'Client', pharmacy:'Pharmacien', admin:'Admin' };
const ROLE_COLORS: Record<string,string> = { client:'#6366f1', pharmacy:'#10b981', admin:'#f59e0b' };

function RoleBadge({ role }: { role: string }) {
  const color = ROLE_COLORS[role] || '#94a3b8';
  return (
    <span style={{
      padding:'3px 9px', borderRadius:20, fontSize:'.72rem', fontWeight:600,
      background:`${color}22`, color, border:`1px solid ${color}44`,
    }}>
      {ROLE_LABELS[role] || role}
    </span>
  );
}

export default function AdminUtilisateurs() {
  const [users, setUsers]         = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [msg, setMsg]   = useState('');
  const [msgOk, setMsgOk] = useState(true);
  const [detail, setDetail] = useState<any>(null);
  const [editUser, setEditUser]   = useState<any>(null);

  const flash = (txt: string, ok = true) => { setMsg(txt); setMsgOk(ok); setTimeout(() => setMsg(''), 3000); };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (search)       p.set('search', search);
      if (roleFilter)   p.set('role', roleFilter);
      if (activeFilter) p.set('is_active', activeFilter);
      const d = await adminFetch(`/admin/users/?${p}`);
      setUsers(d.results || []);
    } catch (e: any) { flash(e.message, false); }
    finally { setLoading(false); }
  }, [search, roleFilter, activeFilter]);

  useEffect(() => { load(); }, [load]);

  const toggleActive = async (id: number, username: string) => {
    try {
      const d = await adminFetch(`/admin/users/${id}/toggle/`, { method:'POST' });
      flash(`${username} : compte ${d.is_active ? 'activé' : 'désactivé'}.`);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, is_active: d.is_active } : u));
    } catch (e: any) { flash(e.message, false); }
  };

  const deleteUser = async (id: number, username: string) => {
    if (!confirm(`Supprimer l'utilisateur "${username}" définitivement ?`)) return;
    try {
      await adminFetch(`/admin/users/${id}/`, { method:'DELETE' });
      flash(`"${username}" supprimé.`);
      setUsers(prev => prev.filter(u => u.id !== id));
    } catch (e: any) { flash(e.message, false); }
  };

  const saveEdit = async () => {
    if (!editUser) return;
    try {
      await adminFetch(`/admin/users/${editUser.id}/`, {
        method: 'PATCH',
        body: JSON.stringify({
          first_name: editUser.first_name,
          last_name:  editUser.last_name,
          email:      editUser.email,
          phone:      editUser.phone,
          role:       editUser.role,
        }),
      });
      flash('Utilisateur mis à jour.');
      setEditUser(null);
      load();
    } catch (e: any) { flash(e.message, false); }
  };

  // Totaux rapides
  const counts = { all: users.length, active: users.filter(u => u.is_active).length, inactive: users.filter(u => !u.is_active).length };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>

      {/* En-tête */}
      <div>
        <h1 style={{ color:'#f8fafc', margin:0, fontSize:'1.2rem', fontWeight:700 }}>👥 Gestion des Utilisateurs</h1>
        <div style={{ display:'flex', gap:14, marginTop:8 }}>
          {[
            { label:'Total', val:counts.all,      color:'#6366f1' },
            { label:'Actifs', val:counts.active,   color:'#10b981' },
            { label:'Inactifs', val:counts.inactive, color:'#ef4444' },
          ].map(s => (
            <span key={s.label} style={{ color:'#64748b', fontSize:'.84rem' }}>
              <span style={{ color:s.color, fontWeight:700 }}>{s.val}</span> {s.label}
            </span>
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

      {/* Filtres */}
      <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
        <input
          value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher par nom, email, pseudo…"
          style={{ flex:1, minWidth:220, padding:'9px 14px', borderRadius:8,
            background:'#1e293b', border:'1px solid #334155', color:'#f1f5f9', fontSize:'.88rem', outline:'none' }}
        />
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
          style={{ padding:'9px 12px', borderRadius:8, background:'#1e293b', border:'1px solid #334155', color:'#f1f5f9', fontSize:'.88rem' }}>
          <option value="">Tous les rôles</option>
          <option value="client">Clients</option>
          <option value="pharmacy">Pharmaciens</option>
          <option value="admin">Admins</option>
        </select>
        <select value={activeFilter} onChange={e => setActiveFilter(e.target.value)}
          style={{ padding:'9px 12px', borderRadius:8, background:'#1e293b', border:'1px solid #334155', color:'#f1f5f9', fontSize:'.88rem' }}>
          <option value="">Tous les statuts</option>
          <option value="true">Actifs</option>
          <option value="false">Inactifs</option>
        </select>
      </div>

      {/* Tableau */}
      {loading ? (
        <div style={{ color:'#6366f1' }}>Chargement…</div>
      ) : users.length === 0 ? (
        <div style={{ color:'#64748b' }}>Aucun utilisateur trouvé.</div>
      ) : (
        <div style={{ overflowX:'auto' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:'.85rem' }}>
            <thead>
              <tr style={{ background:'#1e293b', color:'#64748b', textAlign:'left' }}>
                {['ID','Nom','Email','Rôle','Téléphone','Statut','Inscription','Actions'].map(h => (
                  <th key={h} style={{ padding:'10px 14px', borderBottom:'1px solid #334155', whiteSpace:'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={u.id} style={{ background: i%2===0?'#0f172a':'transparent' }}>
                  <td style={{ padding:'10px 14px', color:'#64748b' }}>#{u.id}</td>
                  <td style={{ padding:'10px 14px' }}>
                    <div style={{ color:'#f1f5f9', fontWeight:600, fontSize:'.88rem' }}>
                      {u.first_name ? `${u.first_name} ${u.last_name}` : u.username}
                    </div>
                    <div style={{ color:'#64748b', fontSize:'.75rem' }}>@{u.username}</div>
                  </td>
                  <td style={{ padding:'10px 14px', color:'#94a3b8' }}>{u.email}</td>
                  <td style={{ padding:'10px 14px' }}><RoleBadge role={u.role} /></td>
                  <td style={{ padding:'10px 14px', color:'#94a3b8' }}>{u.phone || '—'}</td>
                  <td style={{ padding:'10px 14px' }}>
                    <span style={{
                      padding:'3px 8px', borderRadius:12, fontSize:'.72rem', fontWeight:600,
                      background: u.is_active ? 'rgba(16,185,129,.15)' : 'rgba(239,68,68,.15)',
                      color: u.is_active ? '#10b981' : '#f87171',
                    }}>
                      {u.is_active ? '✅ Actif' : '🔴 Inactif'}
                    </span>
                  </td>
                  <td style={{ padding:'10px 14px', color:'#64748b', fontSize:'.78rem' }}>
                    {new Date(u.date_joined).toLocaleDateString('fr-FR')}
                  </td>
                  <td style={{ padding:'10px 14px' }}>
                    <div style={{ display:'flex', gap:5 }}>
                      <button onClick={() => setEditUser({ ...u })}
                        style={{ padding:'5px 9px', borderRadius:6, fontSize:'.74rem', cursor:'pointer',
                          background:'rgba(99,102,241,.1)', border:'1px solid rgba(99,102,241,.3)', color:'#a5b4fc' }}>
                        ✏️
                      </button>
                      <button onClick={() => toggleActive(u.id, u.username)}
                        style={{ padding:'5px 9px', borderRadius:6, fontSize:'.74rem', cursor:'pointer',
                          background: u.is_active ? 'rgba(245,158,11,.1)' : 'rgba(16,185,129,.1)',
                          border: u.is_active ? '1px solid rgba(245,158,11,.3)' : '1px solid rgba(16,185,129,.3)',
                          color: u.is_active ? '#fbbf24' : '#10b981' }}>
                        {u.is_active ? '🔒' : '🔓'}
                      </button>
                      <button onClick={() => deleteUser(u.id, u.username)}
                        style={{ padding:'5px 9px', borderRadius:6, fontSize:'.74rem', cursor:'pointer',
                          background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)', color:'#f87171' }}>
                        🗑
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modale édition */}
      {editUser && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.75)', zIndex:50,
          display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
          onClick={() => setEditUser(null)}>
          <div style={{ background:'#1e293b', borderRadius:14, border:'1px solid #334155',
            padding:28, width:'100%', maxWidth:420 }}
            onClick={e => e.stopPropagation()}>
            <h2 style={{ color:'#f8fafc', margin:'0 0 18px', fontSize:'1.1rem' }}>✏️ Modifier l'utilisateur</h2>

            {[
              { label:'Prénom', key:'first_name' },
              { label:'Nom', key:'last_name' },
              { label:'Email', key:'email' },
              { label:'Téléphone', key:'phone' },
            ].map(f => (
              <div key={f.key} style={{ marginBottom:12 }}>
                <label style={{ color:'#94a3b8', fontSize:'.78rem', display:'block', marginBottom:4 }}>{f.label}</label>
                <input
                  value={(editUser as any)[f.key] || ''}
                  onChange={e => setEditUser((p: any) => ({ ...p, [f.key]: e.target.value }))}
                  style={{ width:'100%', padding:'8px 12px', borderRadius:7,
                    background:'#0f172a', border:'1px solid #334155', color:'#f1f5f9',
                    fontSize:'.88rem', outline:'none', boxSizing:'border-box' }}
                />
              </div>
            ))}

            <div style={{ marginBottom:18 }}>
              <label style={{ color:'#94a3b8', fontSize:'.78rem', display:'block', marginBottom:4 }}>Rôle</label>
              <select value={editUser.role}
                onChange={e => setEditUser((p: any) => ({ ...p, role: e.target.value }))}
                style={{ width:'100%', padding:'8px 12px', borderRadius:7,
                  background:'#0f172a', border:'1px solid #334155', color:'#f1f5f9', fontSize:'.88rem' }}>
                <option value="client">Client</option>
                <option value="pharmacy">Pharmacien</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div style={{ display:'flex', gap:10 }}>
              <button onClick={() => setEditUser(null)}
                style={{ flex:1, padding:'10px', borderRadius:8, background:'transparent',
                  border:'1px solid #334155', color:'#64748b', cursor:'pointer' }}>
                Annuler
              </button>
              <button onClick={saveEdit}
                style={{ flex:1, padding:'10px', borderRadius:8,
                  background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
                  border:'none', color:'#fff', fontWeight:600, cursor:'pointer' }}>
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
