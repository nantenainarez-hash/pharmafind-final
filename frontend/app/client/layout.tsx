'use client';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useState, useEffect } from 'react';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', h);
    return () => window.removeEventListener('scroll', h);
  }, []);

  // Redirection si non authentifié ou mauvais rôle
  useEffect(() => {
    if (!loading && (!user || user.role !== 'client')) {
      router.push('/connexion');
    }
  }, [user, loading, router]);

  const navItems = [
    { href: '/client/tableau-de-bord', icon: 'fa-gauge',          label: 'Tableau de bord' },
    { href: '/commandes',              icon: 'fa-bag-shopping',    label: 'Mes commandes'   },
    { href: '/recherche',              icon: 'fa-magnifying-glass', label: 'Rechercher'     },
    { href: '/carte',                  icon: 'fa-map-location-dot', label: 'Carte'          },
    { href: '/profil',                 icon: 'fa-user-circle',      label: 'Mon profil'     },
  ];

  const isActive = (href: string) => pathname === href;

  if (loading || !user || user.role !== 'client') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8' }}>
        <div style={{ textAlign: 'center', color: '#94a3b8' }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 28, marginBottom: 12, display: 'block' }} />
          <p style={{ margin: 0, fontSize: 14 }}>Chargement…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        .cl-nav-link { transition: all .18s; }
        .cl-nav-link:hover { background: rgba(255,255,255,0.16) !important; }
        .cl-logout { transition: all .18s; cursor: pointer; }
        .cl-logout:hover { background: rgba(239,68,68,0.2) !important; color: #fca5a5 !important; }
        @media(max-width:700px){
          .cl-desk { display:none!important; }
          .cl-mob-btn { display:flex!important; }
        }
        @media(min-width:701px){
          .cl-mob-btn { display:none!important; }
        }
      `}</style>

      {/* ── Top navbar ────────────────────────────────────────────────────── */}
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 999,
        height: 64,
        background: scrolled
          ? 'rgba(15,60,70,0.97)'
          : 'linear-gradient(90deg, #0f3c46 0%, #145f6e 100%)',
        backdropFilter: 'blur(14px)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        boxShadow: scrolled ? '0 4px 24px rgba(0,0,0,0.3)' : 'none',
        transition: 'all .3s',
        display: 'flex', alignItems: 'center',
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', width: '100%', padding: '0 28px', display: 'flex', alignItems: 'center', gap: 0 }}>

          {/* Logo */}
          <Link href="/client/tableau-de-bord" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flexShrink: 0, marginRight: 24 }}>
            <div style={{ width: 36, height: 36, borderRadius: 11, background: 'linear-gradient(135deg,#22b3c1,#1a8d99)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, color: '#fff', boxShadow: '0 4px 14px rgba(34,179,193,0.45)' }}>
              <i className="fa-solid fa-plus" />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#fff', lineHeight: 1, letterSpacing: '-0.03em' }}>
                Pharma<span style={{ color: '#22b3c1' }}>Find</span>
              </div>
              <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.35)', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', marginTop: 1 }}>Espace Client</div>
            </div>
          </Link>

          <div style={{ width: 1, height: 28, background: 'rgba(255,255,255,0.1)', marginRight: 24, flexShrink: 0 }} />

          {/* Desktop nav */}
          <nav className="cl-desk" style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
            {navItems.map(item => (
              <Link key={item.href} href={item.href} className="cl-nav-link"
                style={{
                  display: 'flex', alignItems: 'center', gap: 7,
                  padding: '7px 15px', borderRadius: 25,
                  fontSize: 13, fontWeight: isActive(item.href) ? 700 : 500,
                  color: isActive(item.href) ? '#fff' : 'rgba(255,255,255,0.58)',
                  background: isActive(item.href) ? 'rgba(34,179,193,0.22)' : 'transparent',
                  border: isActive(item.href) ? '1px solid rgba(34,179,193,0.35)' : '1px solid transparent',
                  textDecoration: 'none',
                }}>
                <i className={`fa-solid ${item.icon}`} style={{ fontSize: 11 }} />
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto', flexShrink: 0 }}>
            {/* User badge */}
            <div className="cl-desk" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 13px', borderRadius: 25, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ width: 26, height: 26, borderRadius: 8, background: 'rgba(34,179,193,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa-solid fa-user" style={{ color: '#22b3c1', fontSize: 11 }} />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#fff', lineHeight: 1 }}>{user.first_name || user.username}</div>
                <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>Client</div>
              </div>
            </div>

            {/* Logout */}
            <button
              onClick={async () => { await logout(); router.push('/'); }}
              className="cl-logout cl-desk"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 15px', borderRadius: 25, background: 'transparent', border: '1px solid rgba(255,255,255,0.14)', color: 'rgba(255,255,255,0.5)', fontSize: 12.5, fontFamily: 'Poppins,sans-serif', cursor: 'pointer' }}>
              <i className="fa-solid fa-arrow-right-from-bracket" style={{ fontSize: 11 }} /> Déconnexion
            </button>

            {/* Mobile burger */}
            <button className="cl-mob-btn" onClick={() => setMobileOpen(!mobileOpen)}
              style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', cursor: 'pointer', alignItems: 'center', justifyContent: 'center', fontSize: 16, display: 'none' }}>
              <i className={`fa-solid ${mobileOpen ? 'fa-xmark' : 'fa-bars'}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div style={{ position: 'fixed', top: 64, left: 0, right: 0, zIndex: 998, background: '#0f3c46', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '12px 20px 20px', boxShadow: '0 16px 40px rgba(0,0,0,0.4)' }}>
          {/* User info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', marginBottom: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(34,179,193,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <i className="fa-solid fa-user" style={{ color: '#22b3c1', fontSize: 14 }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#fff' }}>{user.first_name || user.username}</p>
              <p style={{ margin: 0, fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>{user.email}</p>
            </div>
          </div>

          {navItems.map(item => (
            <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 12, marginBottom: 4, color: isActive(item.href) ? '#22b3c1' : 'rgba(255,255,255,0.65)', background: isActive(item.href) ? 'rgba(34,179,193,0.12)' : 'transparent', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>
              <i className={`fa-solid ${item.icon}`} style={{ width: 18, textAlign: 'center' }} />
              {item.label}
            </Link>
          ))}

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12, marginTop: 8 }}>
            <button onClick={async () => { await logout(); router.push('/'); }}
              style={{ width: '100%', padding: '11px 14px', borderRadius: 12, background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)', fontFamily: 'Poppins', fontSize: 13, cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="fa-solid fa-arrow-right-from-bracket" /> Déconnexion
            </button>
          </div>
        </div>
      )}

      {/* Page content */}
      <div style={{ paddingTop: 64 }}>
        {children}
      </div>
    </>
  );
}
