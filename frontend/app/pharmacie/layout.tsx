'use client';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useState, useEffect } from 'react';

export default function PharmacieLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Pages publiques dans /pharmacie/* (pas besoin de header pharmacien)
  const isPublic = pathname.startsWith('/pharmacie/inscription') || pathname.match(/^\/pharmacie\/\d+/);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', h);
    return () => window.removeEventListener('scroll', h);
  }, []);

  const navItems = [
    { href: '/pharmacie/tableau-de-bord', icon: 'fa-chart-line',      label: 'Tableau de bord' },
    { href: '/pharmacie/commandes',       icon: 'fa-bag-shopping',     label: 'Commandes',       badge: 0 },
    { href: '/pharmacie/notifications',   icon: 'fa-bell',             label: 'Notifications',   badge: 3 },
    { href: '/pharmacie/parametres',      icon: 'fa-gear',             label: 'Paramètres' },
  ];

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  // Pour les pages publiques ou si l'user n'est pas pharmacien → pas de header spécial
  if (isPublic || !user || user.role !== 'pharmacy') {
    return <>{children}</>;
  }

  return (
    <>
      <style>{`
        .pharm-nav-link { transition: all .18s; }
        .pharm-nav-link:hover { background: rgba(255,255,255,0.14) !important; }
        .pharm-logout { transition: all .18s; cursor: pointer; }
        .pharm-logout:hover { background: rgba(239,68,68,0.18) !important; color: #fca5a5 !important; }
        @media(max-width:700px){.pharm-desk{display:none!important}.pharm-mob-btn{display:flex!important}}
        @media(min-width:701px){.pharm-mob-btn{display:none!important}}
      `}</style>

      {/* ── PHARMACY HEADER ── */}
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 999,
        height: 66,
        background: scrolled
          ? 'rgba(9,20,36,0.96)'
          : 'linear-gradient(90deg,#091422 0%,#0c1f38 100%)',
        backdropFilter: 'blur(14px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        boxShadow: scrolled ? '0 4px 24px rgba(0,0,0,0.32)' : 'none',
        transition: 'all .3s',
        display: 'flex', alignItems: 'center',
      }}>
        <div style={{ maxWidth: 1320, margin: '0 auto', width: '100%', padding: '0 32px', display: 'flex', alignItems: 'center', gap: 0 }}>

          {/* Logo */}
          <Link href="/pharmacie/tableau-de-bord" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flexShrink: 0, marginRight: 28 }}>
            <div style={{ width: 36, height: 36, borderRadius: 11, background: 'linear-gradient(135deg,#22b3c1,#1a8d99)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, color: '#fff', boxShadow: '0 4px 14px rgba(34,179,193,0.45)' }}>
              <i className="fa-solid fa-plus" />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 900, color: '#fff', lineHeight: 1, letterSpacing: '-0.03em' }}>
                Pharma<span style={{ color: '#22b3c1' }}>Find</span>
              </div>
              <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.32)', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', marginTop: 1 }}>Espace Pharmacien</div>
            </div>
          </Link>

          {/* Separator */}
          <div style={{ width: 1, height: 28, background: 'rgba(255,255,255,0.1)', marginRight: 28, flexShrink: 0 }} />

          {/* Nav links — desktop */}
          <nav className="pharm-desk" style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
            {navItems.map(item => (
              <Link key={item.href} href={item.href} className="pharm-nav-link"
                style={{
                  display: 'flex', alignItems: 'center', gap: 7,
                  padding: '8px 16px', borderRadius: 25,
                  fontSize: 13.5, fontWeight: isActive(item.href) ? 700 : 500,
                  color: isActive(item.href) ? '#fff' : 'rgba(255,255,255,0.58)',
                  background: isActive(item.href) ? 'rgba(34,179,193,0.22)' : 'transparent',
                  border: isActive(item.href) ? '1px solid rgba(34,179,193,0.35)' : '1px solid transparent',
                  textDecoration: 'none', position: 'relative',
                }}>
                <i className={`fa-solid ${item.icon}`} style={{ fontSize: 12 }} />
                {item.label}
                {item.badge && (
                  <span style={{ width: 17, height: 17, borderRadius: '50%', background: '#ef4444', color: '#fff', fontSize: 9, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: 2 }}>
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}

            {/* Back to site */}
            <Link href="/" className="pharm-nav-link"
              style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px', borderRadius: 25, fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.38)', border: '1px solid transparent', textDecoration: 'none', marginLeft: 8 }}>
              <i className="fa-solid fa-arrow-left" style={{ fontSize: 11 }} /> Site public
            </Link>
          </nav>

          {/* Right side */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto', flexShrink: 0 }}>

            {/* Pharmacy name badge */}
            <div className="pharm-desk" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 14px', borderRadius: 25, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ width: 26, height: 26, borderRadius: 8, background: 'rgba(34,179,193,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <i className="fa-solid fa-house-medical" style={{ color: '#22b3c1', fontSize: 11 }} />
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#fff', lineHeight: 1 }}>{user.username}</div>
                <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>Pharmacien</div>
              </div>
            </div>

            {/* Logout */}
            <button onClick={async () => { await logout(); router.push('/'); }}
              className="pharm-logout pharm-desk"
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 25, background: 'transparent', border: '1px solid rgba(255,255,255,0.14)', color: 'rgba(255,255,255,0.5)', fontSize: 13, fontFamily: 'Poppins,sans-serif' }}>
              <i className="fa-solid fa-arrow-right-from-bracket" style={{ fontSize: 11 }} /> Déconnexion
            </button>

            {/* Mobile menu button */}
            <button className="pharm-mob-btn" onClick={() => setMobileOpen(!mobileOpen)}
              style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', cursor: 'pointer', alignItems: 'center', justifyContent: 'center', fontSize: 16, display: 'none' }}>
              <i className={`fa-solid ${mobileOpen ? 'fa-xmark' : 'fa-bars'}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <div style={{ position: 'fixed', top: 66, left: 0, right: 0, zIndex: 998, background: '#0c1f38', borderBottom: '1px solid rgba(255,255,255,0.1)', padding: '12px 20px 20px', boxShadow: '0 16px 40px rgba(0,0,0,0.5)' }}>
          {navItems.map(item => (
            <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 12, marginBottom: 4, color: isActive(item.href) ? '#22b3c1' : 'rgba(255,255,255,0.65)', background: isActive(item.href) ? 'rgba(34,179,193,0.12)' : 'transparent', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>
              <i className={`fa-solid ${item.icon}`} style={{ width: 18, textAlign: 'center' }} />
              {item.label}
              {item.badge && <span style={{ marginLeft: 'auto', width: 19, height: 19, borderRadius: '50%', background: '#ef4444', color: '#fff', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{item.badge}</span>}
            </Link>
          ))}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12, marginTop: 8 }}>
            <Link href="/" onClick={() => setMobileOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 14px', borderRadius: 12, color: 'rgba(255,255,255,0.38)', fontSize: 13, textDecoration: 'none' }}>
              <i className="fa-solid fa-arrow-left" /> Retour au site
            </Link>
            <button onClick={async () => { await logout(); router.push('/'); }}
              style={{ width: '100%', padding: '11px 14px', borderRadius: 12, background: 'none', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)', fontFamily: 'Poppins', fontSize: 13, cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <i className="fa-solid fa-arrow-right-from-bracket" /> Déconnexion
            </button>
          </div>
        </div>
      )}

      {/* Page content with top padding for fixed header */}
      <div style={{ paddingTop: 66 }}>
        {children}
      </div>
    </>
  );
}
