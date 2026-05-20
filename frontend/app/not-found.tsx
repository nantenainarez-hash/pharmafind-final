import Link from 'next/link';
import Navbar from '@/components/Navbar';

export default function NotFound() {
  return (
    <>
      <Navbar />
      <div style={{ minHeight: '100vh', background: 'var(--cream)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 24px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -100, right: -100, width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, var(--sage-pale), transparent 70%)', opacity: 0.7 }} />
        <div style={{ position: 'absolute', bottom: -80, left: -80, width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, var(--amber-pale), transparent 70%)', opacity: 0.6 }} />
        <div style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <div style={{ fontSize: 120, fontWeight: 800, fontFamily: 'Fraunces, serif', color: 'var(--border)', marginBottom: 0, lineHeight: 1, letterSpacing: '-0.05em' }}>404</div>
          <div style={{ width: 80, height: 80, borderRadius: 24, background: 'linear-gradient(135deg, var(--sage-pale), var(--amber-pale))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, color: 'var(--sage)', margin: '-16px auto 28px' }}>
            <i className="fa-solid fa-pills" />
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 800, color: 'var(--ink)', marginBottom: 12, letterSpacing: '-0.02em' }}>Page introuvable</h2>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 36, fontSize: 16, maxWidth: 360, margin: '0 auto 36px', lineHeight: 1.65 }}>
            Cette page n&apos;existe pas ou a été déplacée. Revenez à l&apos;accueil pour continuer votre recherche.
          </p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/" style={{ padding: '13px 26px', borderRadius: 14, background: 'linear-gradient(135deg, var(--sage), var(--teal))', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 6px 20px rgba(45,106,79,0.28)' }}>
              <i className="fa-solid fa-house" /> Accueil
            </Link>
            <Link href="/recherche" style={{ padding: '13px 26px', borderRadius: 14, border: '1.5px solid var(--border)', color: 'var(--ink-soft)', textDecoration: 'none', fontWeight: 600, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, background: '#fff' }}>
              <i className="fa-solid fa-magnifying-glass" /> Rechercher
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
