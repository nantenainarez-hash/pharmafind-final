'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { pharmacies as pharmaciesApi, medicines as medicinesApi } from '@/lib/api';
import { isPharmacyOpen, formatPrice, formatTime, getStockStatus } from '@/lib/data';

// ✅ CORRECTION : params dans les props, PAS useParams()
export default function PharmacyDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const id = params.id; // ← L'ID vient des props

  const [pharmacy, setPharmacy] = useState<any>(null);
  const [stock, setStock] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');

  useEffect(() => {
    console.log('🔍 ID pharmacie reçu:', id);
    
    if (!id) {
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const [ph, stockRes] = await Promise.all([
          pharmaciesApi.get(parseInt(id)),
          medicinesApi.getStock(parseInt(id)),
        ]);
        setPharmacy(ph);
        setStock(Array.isArray(stockRes) ? stockRes : (stockRes as any).results || []);
      } catch (err) { 
        console.error(err); 
      } finally { 
        setLoading(false); 
      }
    };
    load();
  }, [id]);

  const categories = [...new Set(stock.map((s: any) => s.category))];
  const filtered = stock.filter((item: any) => {
    const matchQ = !filter || item.medicine_name.toLowerCase().includes(filter.toLowerCase());
    const matchCat = !catFilter || item.category === catFilter;
    return matchQ && matchCat;
  });

  const stockColors: Record<string, string> = { high: '#22b3c1', medium: '#f59e0b', low: '#dc2626' };
  const stockPale: Record<string, string> = { high: 'rgba(34,179,193,0.1)', medium: 'rgba(245,158,11,0.12)', low: '#fee2e2' };
  const stockLabels: Record<string, string> = { high: 'Disponible', medium: 'Faible', low: 'Critique' };

  if (loading) return (
    <>
      <Navbar />
      <div style={{ paddingTop: 72, minHeight: '100vh', background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 36, color: '#22b3c1' }} />
        <p style={{ marginLeft: 12 }}>Chargement ID: {id}...</p>
      </div>
    </>
  );

  if (!pharmacy) return (
    <>
      <Navbar />
      <div style={{ paddingTop: 100, textAlign: 'center', color: '#6b7280' }}>
        <p>Pharmacie introuvable.</p>
        <Link href="/" style={{ color: '#22b3c1', fontWeight: 700, textDecoration: 'none' }}>Retour à l&apos;accueil</Link>
      </div>
      <Footer />
    </>
  );

  const isOpen = isPharmacyOpen(pharmacy.opening_hours);

  return (
    <>
      <Navbar />
      <div style={{ paddingTop: 72, minHeight: '100vh', background: '#f9fafb' }}>
        {/* Hero pharmacie */}
        <div style={{ background: 'linear-gradient(135deg, #22b3c1, #22b3c1)', padding: '48px 24px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: -60, right: -60, width: 300, height: 300, borderRadius: '50%', background: 'rgba(255,255,255,0.07)' }} />
          <div style={{ position: 'absolute', bottom: -40, left: 100, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
          <div style={{ maxWidth: 1200, margin: '0 auto', position: 'relative', zIndex: 1 }}>
            <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 20 }}>
              <i className="fa-solid fa-arrow-left" /> Retour
            </Link>
            <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ width: 72, height: 72, borderRadius: 22, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, color: '#fff', flexShrink: 0 }}>
                <i className="fa-solid fa-house-medical" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                  <h1 style={{ fontSize: 28, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>{pharmacy.name}</h1>
                  <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 20, background: isOpen ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)', color: '#fff', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <i className="fa-solid fa-circle" style={{ fontSize: 6 }} /> {isOpen ? 'Ouvert' : 'Fermé'}
                  </span>
                  {pharmacy.verified && (
                    <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 20, background: 'rgba(255,255,255,0.15)', color: '#fff', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <i className="fa-solid fa-shield-halved" /> Vérifiée
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 20, color: 'rgba(255,255,255,0.8)', fontSize: 14, flexWrap: 'wrap' }}>
                  <span><i className="fa-solid fa-map-marker-alt" style={{ marginRight: 6 }} />{pharmacy.address}</span>
                  <span><i className="fa-solid fa-phone" style={{ marginRight: 6 }} />{pharmacy.phone}</span>
                  <span><i className="fa-solid fa-clock" style={{ marginRight: 6 }} />{pharmacy.opening_hours}</span>
                </div>
              </div>
              <a href={`https://www.google.com/maps/search/?api=1&query=${pharmacy.latitude},${pharmacy.longitude}`} target="_blank" rel="noreferrer"
                style={{ padding: '11px 22px', borderRadius: 14, background: 'rgba(255,255,255,0.2)', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, border: '1.5px solid rgba(255,255,255,0.3)', backdropFilter: 'blur(8px)' }}>
                <i className="fa-solid fa-map" /> Itinéraire
              </a>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '36px 24px' }}>
          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 32 }}>
            {[
              { icon: 'fa-pills', val: pharmacy.total_products || stock.length, label: 'Médicaments', color: '#22b3c1', pale: 'rgba(34,179,193,0.1)' },
              { icon: 'fa-boxes-stacked', val: stock.reduce((s: number, i: any) => s + i.quantity, 0), label: 'Total unités', color: '#22b3c1', pale: '#e0f7fa' },
              { icon: 'fa-clock', val: pharmacy.opening_hours, label: 'Horaires', color: '#f59e0b', pale: 'rgba(245,158,11,0.12)' },
              { icon: 'fa-city', val: pharmacy.city, label: 'Ville', color: '#22b3c1', pale: 'rgba(34,179,193,0.1)' },
            ].map(({ icon, val, label, color, pale }) => (
              <div key={label} style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 18, padding: '18px 20px', display: 'flex', gap: 14, alignItems: 'center' }}>
                <div style={{ width: 44, height: 44, borderRadius: 14, background: pale, display: 'flex', alignItems: 'center', justifyContent: 'center', color, fontSize: 18, flexShrink: 0 }}>
                  <i className={`fa-solid ${icon}`} />
                </div>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#1f2937' }}>{val}</div>
                  <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 500 }}>{label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Filtre stock */}
          <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 22, overflow: 'hidden', boxShadow: '0 4px 20px rgba(45,106,79,0.06)' }}>
            <div style={{ padding: '18px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', background: '#f9fafb' }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1f2937', display: 'flex', alignItems: 'center', gap: 10, marginRight: 'auto' }}>
                <i className="fa-solid fa-list" style={{ color: '#22b3c1' }} /> Médicaments disponibles
              </h2>
              <div style={{ position: 'relative' }}>
                <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 12 }} />
                <input type="text" value={filter} onChange={e => setFilter(e.target.value)} placeholder="Rechercher..."
                  style={{ padding: '9px 14px 9px 34px', borderRadius: 10, background: '#fff', border: '1.5px solid #e5e7eb', color: '#1f2937', fontSize: 14, fontFamily: 'Poppins, sans-serif', outline: 'none', width: 180 }} />
              </div>
              <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
                style={{ padding: '9px 14px', borderRadius: 10, background: '#fff', border: '1.5px solid #e5e7eb', color: catFilter ? '#1f2937' : '#9ca3af', fontSize: 14, fontFamily: 'Poppins, sans-serif', outline: 'none' }}>
                <option value="">Toutes catégories</option>
                {categories.map(c => <option key={c as string} value={c as string}>{c as string}</option>)}
              </select>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1.5px solid #f3f4f6', background: '#f9fafb' }}>
                    {['Médicament', 'Catégorie', 'Quantité', 'Prix', 'Statut', 'Mis à jour'].map(h => (
                      <th key={h} style={{ padding: '13px 20px', textAlign: 'left', fontSize: 12, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item: any) => {
                    const sObj = getStockStatus(item.quantity); 
                    const s = sObj.status === 'out' ? 'low' : sObj.status;
                    return (
                      <tr key={item.id} style={{ borderBottom: '1px solid #f3f4f6', transition: 'background 0.15s' }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#f9fafb')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ fontWeight: 700, color: '#1f2937', fontSize: 14 }}>{item.medicine_name}</div>
                          {item.requires_prescription && <span style={{ fontSize: 11, color: '#f59e0b', fontWeight: 600 }}><i className="fa-solid fa-file-prescription" style={{ marginRight: 4 }} />Ordonnance</span>}
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <span style={{ fontSize: 12, fontWeight: 600, color: '#22b3c1', background: '#e0f7fa', padding: '3px 10px', borderRadius: 20 }}>{item.category}</span>
                        </td>
                        <td style={{ padding: '14px 20px', fontWeight: 800, color: stockColors[s], fontSize: 16 }}>{item.quantity}</td>
                        <td style={{ padding: '14px 20px', fontWeight: 700, color: '#22b3c1', fontSize: 16 }}>{formatPrice(item.price)}</td>
                        <td style={{ padding: '14px 20px' }}>
                          <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 11px', borderRadius: 20, background: stockPale[s], color: stockColors[s] }}>{stockLabels[s]}</span>
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: 12, color: '#9ca3af' }}>{formatTime(item.updated_at)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div style={{ padding: '40px', textAlign: 'center', color: '#6b7280' }}>
                  <i className="fa-solid fa-box-open" style={{ fontSize: 32, marginBottom: 10, display: 'block', opacity: 0.3 }} />
                  Aucun médicament trouvé.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}