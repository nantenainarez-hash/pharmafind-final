'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function PharmacyNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => { logout(); router.push('/'); setMenuOpen(false); };
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  const links = [
    { href: '/pharmacie/tableau-de-bord', label: 'Dashboard',  icon: 'fa-chart-line' },
    { href: '/pharmacie/commandes',        label: 'Commandes',  icon: 'fa-box' },
    { href: '/pharmacie/notifications',    label: 'Notifications', icon: 'fa-bell' },
    { href: '/pharmacie/parametres',       label: 'Paramètres', icon: 'fa-gear' },
  ];

  return (
    <>
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 999,
        height: 70,
        background: 'linear-gradient(135deg, #1a5c4f 0%, #15803d 100%)',
        boxShadow: scrolled ? '0 2px 16px rgba(0,0,0,0.22)' : '0 1px 4px rgba(0,0,0,0.10)',
        transition: 'box-shadow 0.3s',
        display: 'flex', alignItems: 'center',
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%', padding: '0 28px', display: 'flex', alignItems: 'center', gap: 8 }}>

          {/* Logo pharmacien */}
          <Link href="/pharmacie/tableau-de-bord" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flexShrink: 0 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: 'rgba(255,255,255,0.18)',
              border: '1.5px solid rgba(255,255,255,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 17, color: '#fff',
            }}>
              <i className="fa-solid fa-house-medical" />
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 800, color: '#fff', letterSpacing: '-0.3px', lineHeight: 1.1 }}>
                Pharma<em style={{ fontStyle: 'normal', color: 'rgba(255,255,255,0.7)' }}>Find</em>
              </div>
              <div style={{ fontSize: 10, fontWeight: 600, color: 'rgba(255,255,255,0.6)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                Espace Pharmacien
              </div>
            </div>
          </Link>

          {/* Séparateur */}
          <div style={{ width: 1, height: 28, background: 'rgba(255,255,255,0.2)', margin: '0 12px', flexShrink: 0 }} className="hidden-mobile" />

          {/* Nav liens */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }} className="hidden-mobile">
            {links.map(link => (
              <Link key={link.href} href={link.href} style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '7px 15px', borderRadius: 22,
                fontSize: 13, fontWeight: 600,
                color: isActive(link.href) ? '#15803d' : 'rgba(255,255,255,0.85)',
                background: isActive(link.href) ? '#fff' : 'transparent',
                border: isActive(link.href) ? 'none' : '1px solid transparent',
                transition: 'all 0.18s',
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
              onMouseEnter={e => {
                if (!isActive(link.href)) {
                  (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.15)';
                  (e.currentTarget as HTMLElement).style.border = '1px solid rgba(255,255,255,0.2)';
                }
              }}
              onMouseLeave={e => {
                if (!isActive(link.href)) {
                  (e.currentTarget as HTMLElement).style.background = 'transparent';
                  (e.currentTarget as HTMLElement).style.border = '1px solid transparent';
                }
              }}>
                <i className={`fa-solid ${link.icon}`} style={{ fontSize: 12 }} />
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Droite : infos utilisateur + actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto', flexShrink: 0 }}>

            {/* Badge rôle */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '5px 12px', borderRadius: 20,
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
            }} className="hidden-mobile">
              <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#4ade80', flexShrink: 0 }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>
                {user?.username || 'Pharmacien'}
              </span>
            </div>

            {/* Lien retour site client */}
            <Link href="/recherche" style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 14px', borderRadius: 20,
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: 500,
              textDecoration: 'none',
              transition: 'all 0.18s',
            }} className="hidden-mobile"
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.2)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.1)';
            }}>
              <i className="fa-solid fa-arrow-left" style={{ fontSize: 10 }} />
              Site client
            </Link>

            {/* Déconnexion */}
            <button onClick={handleLogout} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 16px', borderRadius: 20,
              background: 'rgba(239,68,68,0.15)',
              border: '1px solid rgba(239,68,68,0.35)',
              color: '#fca5a5', fontSize: 13, fontWeight: 600,
              cursor: 'pointer', fontFamily: 'Poppins, sans-serif',
              transition: 'all 0.18s',
            }} className="hidden-mobile"
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.28)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.background = 'rgba(239,68,68,0.15)';
            }}>
              <i className="fa-solid fa-right-from-bracket" style={{ fontSize: 11 }} />
              Déconnexion
            </button>

            {/* Mobile burger */}
            <button onClick={() => setMenuOpen(!menuOpen)}
              style={{ display: 'none', background: 'none', border: 'none', color: '#fff', fontSize: 20, cursor: 'pointer', padding: 4 }}
              className="show-mobile">
              <i className={`fa-solid ${menuOpen ? 'fa-xmark' : 'fa-bars'}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Menu mobile pharmacien */}
      {menuOpen && (
        <div style={{
          position: 'fixed', top: 70, left: 0, right: 0, zIndex: 998,
          background: '#fff',
          borderTop: '3px solid #15803d',
          padding: '16px 20px 24px',
          boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
        }}>
          {/* Identité */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: '#f0fdf4', borderRadius: 12, marginBottom: 12, border: '1px solid #bbf7d0' }}>
            <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 14 }}>
              <i className="fa-solid fa-user-nurse" />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#15803d' }}>{user?.username}</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>Espace Pharmacien</div>
            </div>
          </div>

          {/* Liens */}
          {links.map(link => (
            <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '12px 14px', borderRadius: 10, marginBottom: 4,
              color: isActive(link.href) ? '#15803d' : '#374151',
              background: isActive(link.href) ? '#f0fdf4' : 'transparent',
              fontWeight: 600, fontSize: 15, textDecoration: 'none',
              borderLeft: isActive(link.href) ? '3px solid #15803d' : '3px solid transparent',
            }}>
              <i className={`fa-solid ${link.icon}`} style={{ width: 18, textAlign: 'center', color: isActive(link.href) ? '#15803d' : '#9ca3af' }} />
              {link.label}
            </Link>
          ))}

          <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 14, marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Link href="/recherche" onClick={() => setMenuOpen(false)} style={{ padding: '11px 14px', borderRadius: 10, background: '#f9fafb', border: '1px solid #e5e7eb', color: '#6b7280', fontWeight: 500, fontSize: 14, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="fa-solid fa-arrow-left" /> Retour site client
            </Link>
            <button onClick={handleLogout} style={{ padding: '11px 14px', borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#ef4444', fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: 'Poppins', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="fa-solid fa-right-from-bracket" /> Déconnexion
            </button>
          </div>
        </div>
      )}

      {/* Spacer */}
      <div style={{ height: 70 }} />
    </>
  );
}
