'use client';
import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { getCurrentUser, auth } from '@/lib/api';

const NAV = [
  { href: '/admin/dashboard',   icon: '📊', label: 'Tableau de bord' },
  { href: '/admin/pharmacies',  icon: '🏥', label: 'Pharmacies'      },
  { href: '/admin/medicaments', icon: '💊', label: 'Médicaments'     },
  { href: '/admin/utilisateurs',icon: '👥', label: 'Utilisateurs'    },
  { href: '/admin/commandes',   icon: '📦', label: 'Commandes'       },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter();
  const pathname = usePathname();
  const [user, setUser]         = useState<any>(null);
  const [sideOpen, setSideOpen] = useState(false);

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'admin') {
      router.replace('/connexion');
      return;
    }
    setUser(u);
  }, []);

  const handleLogout = async () => {
    await auth.logout();
    router.push('/connexion');
  };

  if (!user) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#0f172a' }}>
      <div style={{ color:'#6366f1', fontSize:'1.1rem' }}>Vérification des droits…</div>
    </div>
  );

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'#0f172a', fontFamily:'Inter,sans-serif' }}>

      {/* ── Overlay mobile ── */}
      {sideOpen && (
        <div
          onClick={() => setSideOpen(false)}
          style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.5)', zIndex:40, display:'none' }}
          className="mobile-overlay"
        />
      )}

      {/* ══════════════════════════════════════════════════
          SIDEBAR
      ══════════════════════════════════════════════════ */}
      <aside style={{
        width: 240, flexShrink: 0,
        background: '#1e293b',
        borderRight: '1px solid #334155',
        display: 'flex', flexDirection: 'column',
        position: 'sticky', top: 0, height: '100vh',
        overflowY: 'auto',
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 20px 16px', borderBottom: '1px solid #334155' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <span style={{ fontSize:'1.6rem' }}>🩺</span>
            <div>
              <div style={{ color:'#f8fafc', fontWeight:700, fontSize:'1rem', letterSpacing:'.5px' }}>
                PharmaFind
              </div>
              <div style={{
                color:'#6366f1', fontSize:'.65rem', fontWeight:600,
                textTransform:'uppercase', letterSpacing:'1px',
              }}>
                Administration
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav style={{ flex:1, padding:'12px 0' }}>
          {NAV.map(item => {
            const active = pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} style={{ textDecoration:'none' }}>
                <div style={{
                  display:'flex', alignItems:'center', gap:12,
                  padding:'11px 20px', margin:'2px 8px', borderRadius:8,
                  background: active ? 'rgba(99,102,241,.15)' : 'transparent',
                  borderLeft: active ? '3px solid #6366f1' : '3px solid transparent',
                  color: active ? '#a5b4fc' : '#94a3b8',
                  fontWeight: active ? 600 : 400,
                  fontSize:'.9rem',
                  transition:'all .15s',
                  cursor:'pointer',
                }}>
                  <span style={{ fontSize:'1.1rem', flexShrink:0 }}>{item.icon}</span>
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Profil admin */}
        <div style={{ padding:'16px 20px', borderTop:'1px solid #334155' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
            <div style={{
              width:36, height:36, borderRadius:'50%',
              background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
              display:'flex', alignItems:'center', justifyContent:'center',
              color:'#fff', fontWeight:700, fontSize:'.9rem', flexShrink:0,
            }}>
              {user.first_name?.[0] || user.username?.[0] || 'A'}
            </div>
            <div style={{ overflow:'hidden' }}>
              <div style={{ color:'#f8fafc', fontSize:'.85rem', fontWeight:600,
                whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                {user.first_name ? `${user.first_name} ${user.last_name}` : user.username}
              </div>
              <div style={{ color:'#64748b', fontSize:'.72rem' }}>Administrateur</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            style={{
              width:'100%', padding:'8px', borderRadius:6,
              background:'rgba(239,68,68,.1)', border:'1px solid rgba(239,68,68,.3)',
              color:'#f87171', fontSize:'.82rem', cursor:'pointer', fontWeight:500,
            }}
          >
            🚪 Déconnexion
          </button>
        </div>
      </aside>

      {/* ══════════════════════════════════════════════════
          MAIN CONTENT
      ══════════════════════════════════════════════════ */}
      <main style={{ flex:1, overflowX:'hidden', minWidth:0 }}>
        {/* Top bar */}
        <header style={{
          background:'#1e293b', borderBottom:'1px solid #334155',
          padding:'0 24px', height:60,
          display:'flex', alignItems:'center', justifyContent:'space-between',
          position:'sticky', top:0, zIndex:10,
        }}>
          <h2 style={{
            color:'#f1f5f9', fontSize:'1rem', fontWeight:600, margin:0,
          }}>
            {NAV.find(n => pathname.startsWith(n.href))?.label ?? 'Admin PharmaFind'}
          </h2>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <span style={{
              background:'rgba(99,102,241,.15)', color:'#a5b4fc',
              padding:'3px 10px', borderRadius:20, fontSize:'.75rem', fontWeight:600,
            }}>
              🔐 Accès Admin
            </span>
          </div>
        </header>

        <div style={{ padding:'28px 28px' }}>
          {children}
        </div>
      </main>
    </div>
  );
}
