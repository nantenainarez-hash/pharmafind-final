'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { pharmacies as pharmaciesApi, medicines as medicinesApi } from '@/lib/api';
import { isPharmacyOpen, formatDistance } from '@/lib/data';
import { Pharmacy } from '@/lib/types';

function AnimatedCounter({ target }: { target: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        const step = target / (1500 / 16);
        let cur = 0;
        const t = setInterval(() => {
          cur = Math.min(cur + step, target);
          setCount(Math.floor(cur));
          if (cur >= target) clearInterval(t);
        }, 16);
      }
    }, { threshold: 0.1 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target]);
  return <span ref={ref}>{count.toLocaleString('fr-FR')}</span>;
}

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSug, setShowSug] = useState(false);
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [pharmaciesList, setPharmaciesList] = useState<(Pharmacy & { distance?: number })[]>([]);
  const [stats, setStats] = useState({ pharmacies: 0, medicines: 0, cities: 0 });
  const [locating, setLocating] = useState(false);
  const [loadingPharm, setLoadingPharm] = useState(true);

  useEffect(() => {
    pharmaciesApi.stats().then(s => setStats(s)).catch(() => {});
    navigator.geolocation?.getCurrentPosition(
      async pos => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setUserLat(lat); setUserLng(lng);
        try {
          const res = await pharmaciesApi.nearby(lat, lng, 10);
          setPharmaciesList((res.data as Pharmacy[]).slice(0, 6));
        } catch {
          const res = await pharmaciesApi.list().catch(() => ({ results: [] }));
          setPharmaciesList((res.results as Pharmacy[]).slice(0, 6));
        } finally { setLoadingPharm(false); }
      },
      async () => {
        const res = await pharmaciesApi.list().catch(() => ({ results: [] }));
        setPharmaciesList((res.results as Pharmacy[]).slice(0, 6));
        setLoadingPharm(false);
      }
    );
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const params = new URLSearchParams({ q: query });
    if (userLat) params.set('lat', String(userLat));
    if (userLng) params.set('lng', String(userLng));
    router.push('/recherche?' + params);
  };

  const onQueryChange = async (val: string) => {
    setQuery(val);
    if (val.length >= 2) {
      try {
        const results = await medicinesApi.autocomplete(val);
        setSuggestions(results.slice(0, 6));
        setShowSug(results.length > 0);
      } catch { setShowSug(false); }
    } else setShowSug(false);
  };

  const getLocation = () => {
    setLocating(true);
    navigator.geolocation?.getCurrentPosition(
      pos => { setUserLat(pos.coords.latitude); setUserLng(pos.coords.longitude); setLocating(false); },
      () => setLocating(false)
    );
  };

  return (
    <>
      <Navbar />
      <main>

        {/* ── HERO BANNER (Woox-style full-height with overlay) ── */}
        <section style={{
          minHeight: '100vh', paddingTop: 70,
          background: 'url(https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=1920&q=80) no-repeat center/cover',
          position: 'relative', display: 'flex', alignItems: 'center',
        }}>
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(34,179,193,0.82) 0%, rgba(0,0,0,0.55) 100%)' }} />

          <div style={{ maxWidth: 1200, margin: '0 auto', width: '100%', padding: '60px 30px', position: 'relative', zIndex: 1 }}>
            <div style={{ maxWidth: 680 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: 25, padding: '7px 18px', fontSize: 13, fontWeight: 600, color: '#fff', marginBottom: 26, letterSpacing: '0.04em' }}>
                <i className="fa-solid fa-location-dot" style={{ fontSize: 11 }} /> Géolocalisation en temps réel
              </div>
              <h1 style={{ fontSize: 'clamp(2.4rem,5vw,4rem)', fontWeight: 800, color: '#fff', lineHeight: 1.1, marginBottom: 22, letterSpacing: '-0.02em' }}>
                Trouvez vos médicaments<br />
                <em style={{ fontStyle: 'italic', color: 'rgba(255,255,255,0.85)', fontWeight: 700 }}>à la pharmacie la plus proche</em>
              </h1>
              <p style={{ fontSize: 17, color: 'rgba(255,255,255,0.82)', marginBottom: 38, lineHeight: 1.7, maxWidth: 540 }}>
                Vérifiez les stocks en temps réel, comparez les prix et économisez temps et argent à Madagascar.
              </p>

              {/* Search bar */}
              <form onSubmit={handleSearch} style={{ display: 'flex', gap: 0, background: '#fff', borderRadius: 50, padding: '6px 6px 6px 22px', maxWidth: 580, boxShadow: '0 12px 40px rgba(0,0,0,0.2)', position: 'relative' }}>
                <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 22, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 15 }} />
                <div style={{ flex: 1, position: 'relative' }}>
                  <input type="text" value={query} onChange={e => onQueryChange(e.target.value)}
                    onBlur={() => setTimeout(() => setShowSug(false), 150)}
                    onFocus={() => query.length >= 2 && setShowSug(true)}
                    placeholder="Rechercher un médicament..."
                    style={{ width: '100%', padding: '14px 14px 14px 36px', background: 'transparent', border: 'none', outline: 'none', color: '#1f2937', fontFamily: 'Poppins, sans-serif', fontSize: 15, boxSizing: 'border-box' }} />
                  {showSug && (
                    <div style={{ position: 'absolute', top: '100%', left: -22, right: 0, zIndex: 200, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, marginTop: 8, overflow: 'hidden', boxShadow: '0 12px 40px rgba(0,0,0,0.12)' }}>
                      {suggestions.map(s => (
                        <div key={s} onClick={() => { setQuery(s); setShowSug(false); }}
                          style={{ padding: '11px 18px', display: 'flex', alignItems: 'center', gap: 10, color: '#374151', fontSize: 14, cursor: 'pointer' }}
                          onMouseEnter={e => (e.currentTarget.style.background = '#e0f7fa')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                          <i className="fa-solid fa-pills" style={{ color: '#22b3c1', fontSize: 12 }} />{s}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button type="button" onClick={getLocation}
                  style={{ width: 44, height: 44, borderRadius: '50%', background: '#e0f7fa', border: 'none', color: '#22b3c1', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0, margin: 'auto 4px' }}>
                  <i className={locating ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-location-crosshairs'} />
                </button>
                <button type="submit"
                  style={{ padding: '13px 26px', borderRadius: 25, background: '#22b3c1', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'Poppins, sans-serif', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, transition: 'background 0.2s' }}>
                  Rechercher <i className="fa-solid fa-arrow-right" />
                </button>
              </form>

              {/* Stats */}
              <div style={{ display: 'flex', gap: 36, marginTop: 44, flexWrap: 'wrap' }}>
                {[
                  { val: stats.pharmacies, label: 'Pharmacies partenaires' },
                  { val: stats.medicines,  label: 'Médicaments référencés' },
                  { val: stats.cities,     label: 'Villes couvertes' },
                ].map(({ val, label }) => (
                  <div key={label}>
                    <div style={{ fontSize: 32, fontWeight: 900, color: '#fff' }}><AnimatedCounter target={val} /></div>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)', fontWeight: 400, marginTop: 2 }}>{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── MORE INFO BAR (Woox-style pill bar) ── */}
        <div style={{ background: '#fff', padding: '0 30px', boxShadow: '0 4px 20px rgba(0,0,0,0.07)' }}>
          <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: 0 }}>
            {[
              { icon: 'fa-magnifying-glass', label: 'Recherche rapide', desc: 'Trouvez en 30 secondes' },
              { icon: 'fa-map-location-dot', label: 'Carte interactive', desc: 'Toutes les pharmacies' },
              { icon: 'fa-pills', label: 'Stock en direct', desc: 'Mis à jour en temps réel' },
              { icon: 'fa-triangle-exclamation', label: 'Service urgence', desc: 'Déclaration 24h/24' },
            ].map((item, i) => (
              <div key={i} style={{ flex: 1, minWidth: 200, padding: '22px 24px', display: 'flex', alignItems: 'center', gap: 14, borderRight: i < 3 ? '1px solid #f3f4f6' : 'none', cursor: 'default', transition: 'background 0.2s' }}
                onMouseEnter={e => (e.currentTarget.style.background = '#f9fafb')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(34,179,193,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: '#22b3c1', flexShrink: 0 }}>
                  <i className={`fa-solid ${item.icon}`} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#1f2937' }}>{item.label}</div>
                  <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── HOW IT WORKS ── */}
        <section style={{ padding: '90px 30px', background: '#f9fafb' }}>
          <div style={{ maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 60 }}>
              <span style={{ display: 'inline-block', fontSize: 12, fontWeight: 700, color: '#22b3c1', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 12 }}>Simple & Rapide</span>
              <h2 style={{ fontSize: 'clamp(1.8rem,3vw,2.4rem)', fontWeight: 800, color: '#1f2937', marginBottom: 12 }}>Comment ça fonctionne ?</h2>
              <p style={{ color: '#6b7280', fontSize: 15, maxWidth: 480, margin: '0 auto' }}>Quatre étapes simples pour trouver votre médicament</p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'stretch' }}>
              {[
                { icon: 'fa-magnifying-glass', num: '01', title: 'Recherchez', desc: 'Tapez le nom de votre médicament ou sa catégorie', color: '#22b3c1' },
                { icon: 'fa-location-dot', num: '02', title: 'Localisez', desc: 'Visualisez les pharmacies proches avec stock disponible', color: '#1a8d99' },
                { icon: 'fa-tag', num: '03', title: 'Comparez', desc: 'Comparez les prix et choisissez la meilleure offre', color: '#f59e0b' },
                { icon: 'fa-route', num: '04', title: 'Naviguez', desc: 'Obtenez l\'itinéraire GPS vers la pharmacie', color: '#10b981' },
              ].map((step, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'stretch', gap: 10 }}>
                  <div style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 20, padding: '32px 26px', textAlign: 'center', width: 210, transition: 'all 0.25s', cursor: 'default' }}
                    onMouseEnter={e => { const d = e.currentTarget as HTMLDivElement; d.style.transform = 'translateY(-6px)'; d.style.boxShadow = '0 16px 40px rgba(0,0,0,0.1)'; d.style.borderColor = step.color; }}
                    onMouseLeave={e => { const d = e.currentTarget as HTMLDivElement; d.style.transform = ''; d.style.boxShadow = ''; d.style.borderColor = '#e5e7eb'; }}>
                    <div style={{ width: 60, height: 60, borderRadius: '50%', background: step.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, color: step.color, margin: '0 auto 16px' }}>
                      <i className={`fa-solid ${step.icon}`} />
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: step.color, marginBottom: 8, letterSpacing: '0.1em' }}>{step.num}</div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1f2937', marginBottom: 10 }}>{step.title}</h3>
                    <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.6 }}>{step.desc}</p>
                  </div>
                  {i < 3 && <div style={{ display: 'flex', alignItems: 'center', color: '#d1d5db', fontSize: 20, alignSelf: 'center' }}><i className="fa-solid fa-chevron-right" /></div>}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── NEARBY PHARMACIES ── */}
        <section style={{ padding: '90px 30px', background: '#fff' }}>
          <div style={{ maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 48 }}>
              <div>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#22b3c1', textTransform: 'uppercase', letterSpacing: '0.12em', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'blink 2s ease-in-out infinite' }} /> Temps Réel
                </span>
                <h2 style={{ fontSize: 'clamp(1.6rem,3vw,2.2rem)', fontWeight: 800, color: '#1f2937', marginBottom: 6 }}>Pharmacies à proximité</h2>
                <p style={{ color: '#6b7280', fontSize: 14 }}>Stocks mis à jour en temps réel</p>
              </div>
              <Link href="/recherche" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 22px', borderRadius: 25, border: '1.5px solid #22b3c1', color: '#22b3c1', fontWeight: 600, fontSize: 14, textDecoration: 'none', transition: 'all 0.2s' }}
                onMouseEnter={(e: any) => { e.currentTarget.style.background = '#22b3c1'; e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={(e: any) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#22b3c1'; }}>
                Voir toutes <i className="fa-solid fa-arrow-right" style={{ fontSize: 12 }} />
              </Link>
            </div>

            {loadingPharm ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 22 }}>
                {[1,2,3].map(i => (
                  <div key={i} style={{ background: 'linear-gradient(90deg, #f3f4f6 25%, #fff 50%, #f3f4f6 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s ease infinite', borderRadius: 18, height: 260 }} />
                ))}
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 22 }}>
                {pharmaciesList.map(p => {
                  const open = isPharmacyOpen(p.opening_hours);
                  return (
                    <div key={p.id} style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 18, overflow: 'hidden', transition: 'all 0.25s', cursor: 'pointer' }}
                      onMouseEnter={e => { const d = e.currentTarget as HTMLDivElement; d.style.transform = 'translateY(-5px)'; d.style.boxShadow = '0 16px 40px rgba(0,0,0,0.1)'; d.style.borderColor = '#22b3c1'; }}
                      onMouseLeave={e => { const d = e.currentTarget as HTMLDivElement; d.style.transform = ''; d.style.boxShadow = ''; d.style.borderColor = '#e5e7eb'; }}>
                      <div style={{ height: 120, background: 'linear-gradient(135deg, #e0f7fa 0%, #d1fae5 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                        <i className="fa-solid fa-house-medical" style={{ fontSize: 40, color: '#22b3c1', opacity: 0.35 }} />
                        <span style={{ position: 'absolute', top: 12, right: 12, fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 20, background: open ? '#d1fae5' : '#fee2e2', color: open ? '#059669' : '#dc2626', display: 'flex', alignItems: 'center', gap: 5 }}>
                          <i className="fa-solid fa-circle" style={{ fontSize: 6 }} />{open ? 'Ouvert' : 'Fermé'}
                        </span>
                      </div>
                      <div style={{ padding: '20px 22px 22px' }}>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1f2937', marginBottom: 7 }}>{p.name}</h3>
                        <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <i className="fa-solid fa-map-marker-alt" style={{ color: '#22b3c1', fontSize: 11 }} />{p.address}
                        </p>
                        <div style={{ display: 'flex', gap: 16, marginBottom: 18, flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 5 }}>
                            <i className="fa-solid fa-pills" style={{ color: '#22b3c1', fontSize: 10 }} />{p.total_products} produits
                          </span>
                          {(p as any).distance !== undefined && (
                            <span style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 5 }}>
                              <i className="fa-solid fa-location-dot" style={{ color: '#22b3c1', fontSize: 10 }} />{formatDistance((p as any).distance)}
                            </span>
                          )}
                          <span style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 5 }}>
                            <i className="fa-solid fa-phone" style={{ color: '#9ca3af', fontSize: 10 }} />{p.phone}
                          </span>
                        </div>
                        <Link href={`/pharmacie/${p.id}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '10px 18px', borderRadius: 25, border: '1.5px solid #22b3c1', color: '#22b3c1', textDecoration: 'none', fontSize: 13, fontWeight: 600, transition: 'all 0.2s' }}
                          onMouseEnter={(e: any) => { e.currentTarget.style.background = '#22b3c1'; e.currentTarget.style.color = '#fff'; }}
                          onMouseLeave={(e: any) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#22b3c1'; }}>
                          Voir les stocks <i className="fa-solid fa-arrow-right" style={{ fontSize: 11 }} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ── FEATURES ── */}
        <section style={{ padding: '90px 30px', background: '#f9fafb' }}>
          <div style={{ maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
              <div style={{ background: 'linear-gradient(135deg, #22b3c1 0%, #1a8d99 100%)', borderRadius: 20, padding: '38px 34px', color: '#fff', gridColumn: 'span 1' }}>
                <div style={{ width: 58, height: 58, borderRadius: 16, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, marginBottom: 22 }}>
                  <i className="fa-solid fa-bolt" />
                </div>
                <h3 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12, lineHeight: 1.2 }}>Économisez Temps & Argent</h3>
                <p style={{ color: 'rgba(255,255,255,0.78)', marginBottom: 24, fontSize: 14, lineHeight: 1.7 }}>Ne vous déplacez plus pour rien. Vérifiez la disponibilité et comparez les prix avant de sortir.</p>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 11 }}>
                  {['Stocks mis à jour en temps réel', 'Comparaison des prix instantanée', 'Pharmacies de garde 24h/24', 'Itinéraire GPS intégré'].map(item => (
                    <li key={item} style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'rgba(255,255,255,0.88)', fontSize: 13 }}>
                      <div style={{ width: 20, height: 20, borderRadius: 6, background: 'rgba(255,255,255,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, flexShrink: 0 }}>
                        <i className="fa-solid fa-check" />
                      </div>{item}
                    </li>
                  ))}
                </ul>
              </div>
              {[
                { icon: 'fa-bell', title: 'Alertes Stock', desc: "Notifié dès qu'un médicament est disponible dans votre zone" },
                { icon: 'fa-shield-halved', title: 'Certifiées', desc: 'Toutes les pharmacies sont vérifiées et agréées officiellement' },
                { icon: 'fa-clock-rotate-left', title: 'Historique', desc: 'Retrouvez facilement vos médicaments et pharmacies favoris' },
                { icon: 'fa-comments', title: 'Avis Clients', desc: 'Évaluations et commentaires de la communauté' },
              ].map(feat => (
                <div key={feat.title} style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 20, padding: '28px 26px', transition: 'all 0.25s' }}
                  onMouseEnter={e => { const d = e.currentTarget as HTMLDivElement; d.style.transform = 'translateY(-5px)'; d.style.boxShadow = '0 12px 36px rgba(0,0,0,0.09)'; d.style.borderColor = '#22b3c1'; }}
                  onMouseLeave={e => { const d = e.currentTarget as HTMLDivElement; d.style.transform = ''; d.style.boxShadow = ''; d.style.borderColor = '#e5e7eb'; }}>
                  <div style={{ width: 52, height: 52, borderRadius: 15, background: 'rgba(34,179,193,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, color: '#22b3c1', marginBottom: 16 }}>
                    <i className={`fa-solid ${feat.icon}`} />
                  </div>
                  <h4 style={{ fontSize: 16, fontWeight: 700, color: '#1f2937', marginBottom: 9 }}>{feat.title}</h4>
                  <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.6 }}>{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA PHARMACIEN (Woox-style cta-bg) ── */}
        <section style={{
          padding: '90px 30px', textAlign: 'center', position: 'relative', overflow: 'hidden',
          background: 'url(https://images.unsplash.com/photo-1631549916768-4119b2e5f926?auto=format&fit=crop&w=1920&q=80) no-repeat center/cover',
        }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(26,141,153,0.88)' }} />
          <div style={{ maxWidth: 640, margin: '0 auto', position: 'relative', zIndex: 1 }}>
            <div style={{ width: 70, height: 70, borderRadius: 20, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#fff', margin: '0 auto 24px', border: '2px solid rgba(255,255,255,0.3)' }}>
              <i className="fa-solid fa-house-medical" />
            </div>
            <h2 style={{ fontSize: 'clamp(1.8rem,3vw,2.8rem)', fontWeight: 800, color: '#fff', marginBottom: 16, lineHeight: 1.2 }}>
              Vous êtes pharmacien ?
            </h2>
            <p style={{ color: 'rgba(255,255,255,0.82)', fontSize: 16, marginBottom: 36, lineHeight: 1.65 }}>
              Rejoignez PharmaFind et gérez votre stock en ligne. Touchez des milliers de patients dans votre ville.
            </p>
            <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/pharmacie/inscription" style={{ padding: '13px 30px', borderRadius: 25, background: '#fff', color: '#22b3c1', textDecoration: 'none', fontWeight: 700, fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8, boxShadow: '0 6px 24px rgba(0,0,0,0.2)', transition: 'all 0.2s' }}>
                <i className="fa-solid fa-plus" /> Inscrire ma pharmacie
              </Link>
              <Link href="/connexion" style={{ padding: '13px 30px', borderRadius: 25, border: '1.5px solid rgba(255,255,255,0.5)', color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8, transition: 'all 0.2s' }}>
                Se connecter
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
