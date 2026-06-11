'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function Navbar() {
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
  const isActive = (href: string) => pathname === href;

  const links = [
    { href: '/',          label: 'Accueil',    icon: 'fa-house' },
    { href: '/recherche', label: 'Rechercher', icon: 'fa-magnifying-glass' },
    { href: '/carte',     label: 'Carte',      icon: 'fa-map' },
    { href: '/urgence',   label: 'Urgence',    icon: 'fa-triangle-exclamation', urgent: true },
  ];

  return (
    <>
      <header style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 999,
        height: 70,
        background: '#22b3c1',
        boxShadow: scrolled ? '0 2px 12px rgba(0,0,0,0.18)' : 'none',
        transition: 'box-shadow 0.3s',
        display: 'flex', alignItems: 'center',
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', width: '100%', padding: '0 30px', display: 'flex', alignItems: 'center' }}>

          {/* Logo */}
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flexShrink: 0 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#fff' }}>
              <i className="fa-solid fa-plus" />
            </div>
            <span style={{ fontSize: 20, fontWeight: 800, color: '#fff', letterSpacing: '-0.5px' }}>
              Pharma<em style={{ fontStyle: 'normal', color: 'rgba(255,255,255,0.75)' }}>Find</em>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 32, flex: 1 }} className="hidden-mobile">
            {links.map(link => (
              <Link key={link.href} href={link.href} style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 16px', borderRadius: 25,
                fontSize: 14, fontWeight: 500,
                color: (link as any).urgent ? '#fff' : isActive(link.href) ? '#fff' : 'rgba(255,255,255,0.82)',
                background: (link as any).urgent
                  ? 'rgba(239,68,68,0.85)'
                  : isActive(link.href) ? 'rgba(255,255,255,0.2)' : 'transparent',
                border: (link as any).urgent ? '1px solid rgba(239,68,68,0.6)' : '1px solid transparent',
                transition: 'all 0.2s',
                textDecoration: 'none',
              }}>
                <i className={`fa-solid ${link.icon}`} style={{ fontSize: 12 }} />
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right side */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginLeft: 'auto', flexShrink: 0 }}>
            {user ? (
              <>
                {user.role === 'pharmacy' && (
                  <>
                    <Link href="/pharmacie/notifications" style={{
                      width: 36, height: 36, borderRadius: '50%',
                      background: 'rgba(255,255,255,0.2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', fontSize: 14, position: 'relative', textDecoration: 'none',
                    }}>
                      <i className="fa-solid fa-bell" />
                      <span style={{ position: 'absolute', top: -2, right: -2, width: 16, height: 16, background: '#ef4444', borderRadius: '50%', fontSize: 9, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #22b3c1' }}>3</span>
                    </Link>
                    <Link href="/pharmacie/parametres" style={{
                      width: 36, height: 36, borderRadius: '50%',
                      background: 'rgba(255,255,255,0.2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: '#fff', fontSize: 14, textDecoration: 'none',
                    }}>
                      <i className="fa-solid fa-gear" />
                    </Link>
                    <Link href="/pharmacie/tableau-de-bord" style={{
                      display: 'flex', alignItems: 'center', gap: 7,
                      padding: '7px 16px', borderRadius: 25,
                      background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)',
                      color: '#fff', fontSize: 13, fontWeight: 600, textDecoration: 'none',
                    }} className="hidden-mobile">
                      <i className="fa-solid fa-chart-line" style={{ fontSize: 12 }} /> Dashboard
                    </Link>
                  </>
                )}
                {user.role === 'client' && (
                  <>
                    <Link href="/client/tableau-de-bord" style={{
                      display: 'flex', alignItems: 'center', gap: 7,
                      padding: '7px 16px', borderRadius: 25,
                      background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.28)',
                      color: '#fff', fontSize: 13, fontWeight: 600, textDecoration: 'none',
                    }} className="hidden-mobile">
                      <i className="fa-solid fa-gauge" style={{ fontSize: 12 }} /> Tableau de bord
                    </Link>
                    <Link href="/commandes" style={{
                      display: 'flex', alignItems: 'center', gap: 7,
                      padding: '7px 16px', borderRadius: 25,
                      background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)',
                      color: '#fff', fontSize: 13, fontWeight: 600, textDecoration: 'none',
                    }} className="hidden-mobile">
                      <i className="fa-solid fa-bag-shopping" style={{ fontSize: 12 }} /> Commandes
                    </Link>
                  </>
                )}
                <Link href="/profil" style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '6px 14px 6px 8px', borderRadius: 25,
                  background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.22)',
                  color: '#fff', fontSize: 13, fontWeight: 600, textDecoration: 'none',
                }} className="hidden-mobile">
                  <div style={{ width:26, height:26, borderRadius:'50%', background:'linear-gradient(135deg,#22b3c1,#1a8d99)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:900, color:'#fff' }}>
                    {user.username?.[0]?.toUpperCase()}
                  </div>
                  {user.username}
                </Link>
                <button onClick={handleLogout} style={{
                  padding: '7px 16px', borderRadius: 25,
                  background: 'transparent', border: '1px solid rgba(255,255,255,0.35)',
                  color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: 500,
                  cursor: 'pointer', fontFamily: 'Poppins, sans-serif',
                  display: 'flex', alignItems: 'center', gap: 6,
                }} className="hidden-mobile">
                  <i className="fa-solid fa-arrow-right-from-bracket" style={{ fontSize: 11 }} /> Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link href="/connexion" style={{
                  padding: '7px 18px', borderRadius: 25,
                  background: 'transparent', border: '1px solid rgba(255,255,255,0.4)',
                  color: '#fff', fontSize: 14, fontWeight: 500, textDecoration: 'none',
                }} className="hidden-mobile">
                  Connexion
                </Link>
                <Link href="/inscription" style={{
                  padding: '7px 18px', borderRadius: 25,
                  background: '#fff', border: '1px solid #fff',
                  color: '#22b3c1', fontSize: 14, fontWeight: 700, textDecoration: 'none',
                }} className="hidden-mobile">
                  S'inscrire
                </Link>
              </>
            )}

            {/* Mobile burger */}
            <button onClick={() => setMenuOpen(!menuOpen)}
              style={{ display: 'none', background: 'none', border: 'none', color: '#fff', fontSize: 20, cursor: 'pointer' }}
              className="show-mobile">
              <i className={`fa-solid ${menuOpen ? 'fa-xmark' : 'fa-bars'}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {menuOpen && (
        <div style={{
          position: 'fixed', top: 70, left: 0, right: 0, zIndex: 998,
          background: '#fff', borderTop: '3px solid #22b3c1',
          padding: '16px 20px 24px',
          boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
        }}>
          {links.map(link => (
            <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '12px 14px', borderRadius: 10, marginBottom: 4,
              color: (link as any).urgent ? '#ef4444' : isActive(link.href) ? '#22b3c1' : '#374151',
              background: (link as any).urgent ? 'rgba(239,68,68,0.08)' : isActive(link.href) ? 'rgba(34,179,193,0.1)' : 'transparent',
              fontWeight: 600, fontSize: 15, textDecoration: 'none',
            }}>
              <i className={`fa-solid ${link.icon}`} style={{ width: 18, textAlign: 'center' }} />
              {link.label}
            </Link>
          ))}
          <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 14, marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {user ? (
              <>
                {user.role === 'pharmacy' && (
                  <Link href="/pharmacie/tableau-de-bord" onClick={() => setMenuOpen(false)} style={{ padding: '11px 14px', borderRadius: 10, background: 'rgba(34,179,193,0.1)', color: '#22b3c1', fontWeight: 600, fontSize: 14, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <i className="fa-solid fa-chart-line" /> Dashboard pharmacie
                  </Link>
                )}
                {user.role === 'client' && (
                  <>
                    <Link href="/client/tableau-de-bord" onClick={() => setMenuOpen(false)} style={{ padding: '11px 14px', borderRadius: 10, background: 'rgba(34,179,193,0.1)', color: '#22b3c1', fontWeight: 600, fontSize: 14, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <i className="fa-solid fa-gauge" /> Mon tableau de bord
                    </Link>
                    <Link href="/commandes" onClick={() => setMenuOpen(false)} style={{ padding: '11px 14px', borderRadius: 10, background: '#f8fafc', color: '#374151', fontWeight: 600, fontSize: 14, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <i className="fa-solid fa-bag-shopping" /> Mes commandes
                    </Link>
                  </>
                )}
                <button onClick={handleLogout} style={{ padding: '11px 14px', borderRadius: 10, background: 'none', border: '1px solid #e5e7eb', color: '#6b7280', fontWeight: 500, fontSize: 14, cursor: 'pointer', fontFamily: 'Poppins', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className="fa-solid fa-arrow-right-from-bracket" /> Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link href="/connexion" onClick={() => setMenuOpen(false)} style={{ padding: '12px 14px', textAlign: 'center', borderRadius: 25, border: '1.5px solid #22b3c1', color: '#22b3c1', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>
                  Connexion
                </Link>
                <Link href="/inscription" onClick={() => setMenuOpen(false)} style={{ padding: '12px 14px', textAlign: 'center', borderRadius: 25, background: '#22b3c1', color: '#fff', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
                  S'inscrire
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
