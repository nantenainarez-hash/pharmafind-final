import Link from 'next/link';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer style={{ background: '#1f2937', color: '#fff', padding: '60px 24px 28px', marginTop: 0 }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 40, marginBottom: 44 }}>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: '#22b3c1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#fff' }}>
                <i className="fa-solid fa-plus" />
              </div>
              <span style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>
                Pharma<em style={{ fontStyle: 'normal', color: '#22b3c1' }}>Find</em>
              </span>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, lineHeight: 1.7, maxWidth: 230 }}>
              La plateforme qui connecte les patients aux pharmacies en temps réel à Madagascar.
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
              {['fa-facebook', 'fa-twitter', 'fa-instagram'].map(icon => (
                <div key={icon} style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'background 0.2s' }}>
                  <i className={`fa-brands ${icon}`} style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14 }} />
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 style={{ color: '#22b3c1', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 18 }}>Navigation</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[['Accueil', '/'], ['Rechercher', '/recherche'], ['Carte', '/carte'], ['Urgence', '/urgence'], ['Inscription Pharmacie', '/pharmacie/inscription']].map(([label, href]) => (
                <li key={href}><Link href={href} style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, textDecoration: 'none', transition: 'color 0.2s', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <i className="fa-solid fa-chevron-right" style={{ fontSize: 9, color: '#22b3c1', opacity: 0.7 }} />{label}
                </Link></li>
              ))}
            </ul>
          </div>

          <div>
            <h4 style={{ color: '#22b3c1', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 18 }}>Compte</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[['Connexion', '/connexion'], ["S'inscrire", '/inscription'], ['Espace Pharmacie', '/pharmacie/inscription']].map(([label, href]) => (
                <li key={href}><Link href={href} style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <i className="fa-solid fa-chevron-right" style={{ fontSize: 9, color: '#22b3c1', opacity: 0.7 }} />{label}
                </Link></li>
              ))}
            </ul>
          </div>

          <div>
            <h4 style={{ color: '#22b3c1', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 18 }}>Contact</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              {[
                ['fa-envelope', 'contact@pharmafind.mg'],
                ['fa-phone', '+261 20 XX XXX XX'],
                ['fa-map-pin', 'Antananarivo, Madagascar'],
              ].map(([icon, text]) => (
                <p key={text} style={{ color: 'rgba(255,255,255,0.55)', fontSize: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
                  <i className={`fa-solid ${icon}`} style={{ color: '#22b3c1', width: 16 }} />{text}
                </p>
              ))}
            </div>
            {/* Urgence CTA */}
            <Link href="/urgence" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 18, padding: '9px 18px', borderRadius: 25, background: '#ef4444', color: '#fff', fontSize: 13, fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 14px rgba(239,68,68,0.4)' }}>
              <i className="fa-solid fa-triangle-exclamation" /> Déclarer une urgence
            </Link>
          </div>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>© {year} PharmaFind Madagascar. Tous droits réservés.</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'blink 2s ease-in-out infinite' }} />
            Tous les services opérationnels
          </div>
        </div>
      </div>
    </footer>
  );
}
