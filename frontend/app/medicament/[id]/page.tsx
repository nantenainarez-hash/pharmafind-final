'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { formatPrice, isPharmacyOpen, formatDistance } from '@/lib/data';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const CATEGORY_ICONS: Record<string, string> = {
  'Analgésique':        '💊',
  'Antibiotique':       '🦠',
  'Anti-inflammatoire': '🔥',
  'Antidiabétique':     '🩸',
  'Gastro-entérologie': '🫁',
  'Vitamines':          '🌿',
  'Antihistaminique':   '🌸',
  'Cardiovasculaire':   '❤️',
  'Dermatologie':       '🧴',
  'Autre':              '💉',
};

const CATEGORY_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  'Analgésique':        { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  'Antibiotique':       { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  'Anti-inflammatoire': { bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' },
  'Antidiabétique':     { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  'Gastro-entérologie': { bg: '#faf5ff', color: '#7e22ce', border: '#e9d5ff' },
  'Vitamines':          { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  'Antihistaminique':   { bg: '#fdf2f8', color: '#9d174d', border: '#fbcfe8' },
  'Cardiovasculaire':   { bg: '#fef2f2', color: '#be123c', border: '#fecaca' },
  'Dermatologie':       { bg: '#fffbeb', color: '#92400e', border: '#fde68a' },
  'Autre':              { bg: '#f9fafb', color: '#374151', border: '#e5e7eb' },
};

export default function MedicineDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [medicine, setMedicine]   = useState<any>(null);
  const [stocks, setStocks]       = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [userPos, setUserPos]     = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    // Géolocalisation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        // Charger les infos du médicament
        const medRes = await fetch(`${BASE_URL}/medicines/${id}/`);
        if (!medRes.ok) throw new Error('Médicament introuvable');
        const med = await medRes.json();
        setMedicine(med);

        // Charger les pharmacies qui ont ce médicament en stock
        const stockRes = await fetch(`${BASE_URL}/medicines/search/?q=${encodeURIComponent(med.name)}`);
        const stockData = await stockRes.json();
        // Filtrer pour avoir uniquement ce médicament exact
        const filtered = (stockData.data || []).filter(
          (s: any) => s.medicine_id === parseInt(id)
        );
        setStocks(filtered);
      } catch (e: any) {
        setError(e.message || 'Erreur de chargement');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const catColor = medicine ? (CATEGORY_COLORS[medicine.category] || CATEGORY_COLORS['Autre']) : CATEGORY_COLORS['Autre'];
  const catIcon  = medicine ? (CATEGORY_ICONS[medicine.category]  || '💊') : '💊';
  const minPrice = stocks.length > 0 ? Math.min(...stocks.map((s: any) => s.price)) : null;
  const maxPrice = stocks.length > 0 ? Math.max(...stocks.map((s: any) => s.price)) : null;

  return (
    <>
      <Navbar />
      <div style={{ minHeight: '100vh', background: '#f9fafb', paddingBottom: 60 }}>

        {/* Breadcrumb */}
        <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '12px 24px' }}>
          <div style={{ maxWidth: 1000, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#6b7280' }}>
            <Link href="/" style={{ color: '#6b7280', textDecoration: 'none' }}>Accueil</Link>
            <span>›</span>
            <Link href="/recherche" style={{ color: '#6b7280', textDecoration: 'none' }}>Recherche</Link>
            <span>›</span>
            <span style={{ color: '#1f2937', fontWeight: 600 }}>{medicine?.name || 'Médicament'}</span>
          </div>
        </div>

        <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 20px' }}>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '80px 0' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>💊</div>
              <p style={{ color: '#6b7280', fontWeight: 600 }}>Chargement...</p>
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '80px 0' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
              <p style={{ color: '#dc2626', fontWeight: 600, marginBottom: 16 }}>{error}</p>
              <button onClick={() => router.back()} style={{ padding: '10px 20px', borderRadius: 12, background: '#22b3c1', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 700, fontFamily: 'Poppins,sans-serif' }}>
                ← Retour
              </button>
            </div>
          ) : medicine && (
            <>
              {/* ── Fiche médicament ── */}
              <div style={{ background: '#fff', borderRadius: 24, border: '1.5px solid #f3f4f6', boxShadow: '0 4px 20px rgba(0,0,0,0.07)', overflow: 'hidden', marginBottom: 24 }}>

                {/* Header coloré */}
                <div style={{ background: `linear-gradient(135deg, ${catColor.bg}, #fff)`, padding: '32px 32px 24px', borderBottom: '1px solid #f3f4f6' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>

                    {/* Icône grande */}
                    <div style={{ width: 90, height: 90, borderRadius: 22, background: '#fff', border: `2px solid ${catColor.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 42, flexShrink: 0, boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }}>
                      {catIcon}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      {/* Badges */}
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: catColor.bg, color: catColor.color, border: `1.5px solid ${catColor.border}` }}>
                          {catIcon} {medicine.category}
                        </span>
                        {medicine.requires_prescription && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: '#fffbeb', color: '#92400e', border: '1.5px solid #fde68a' }}>
                            📄 Ordonnance requise
                          </span>
                        )}
                      </div>

                      {/* Nom */}
                      <h1 style={{ fontSize: 28, fontWeight: 900, color: '#1f2937', margin: '0 0 8px', lineHeight: 1.2 }}>
                        {medicine.name}
                      </h1>

                      {/* Description */}
                      {medicine.description && (
                        <p style={{ color: '#6b7280', fontSize: 15, lineHeight: 1.6, margin: 0 }}>
                          {medicine.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Infos rapides */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px,1fr))', gap: 0, borderBottom: '1px solid #f3f4f6' }}>
                  {[
                    { label: 'Disponible dans', value: `${stocks.length} pharmacie${stocks.length !== 1 ? 's' : ''}`, icon: '🏪' },
                    { label: 'Prix minimum', value: minPrice !== null ? formatPrice(minPrice) : '—', icon: '💰' },
                    { label: 'Prix maximum', value: maxPrice !== null ? formatPrice(maxPrice) : '—', icon: '📊' },
                    { label: 'Ordonnance', value: medicine.requires_prescription ? 'Requise' : 'Non requise', icon: '📋' },
                  ].map((info, i) => (
                    <div key={i} style={{ padding: '20px 24px', borderRight: i < 3 ? '1px solid #f3f4f6' : 'none' }}>
                      <div style={{ fontSize: 20, marginBottom: 6 }}>{info.icon}</div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: '#1f2937' }}>{info.value}</div>
                      <div style={{ fontSize: 12, color: '#9ca3af', fontWeight: 500, marginTop: 2 }}>{info.label}</div>
                    </div>
                  ))}
                </div>

                {/* Ordonnance warning */}
                {medicine.requires_prescription && (
                  <div style={{ padding: '16px 24px', background: '#fffbeb', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: 22 }}>⚠️</span>
                    <div>
                      <p style={{ fontWeight: 700, color: '#92400e', fontSize: 14, margin: 0 }}>Ce médicament nécessite une ordonnance médicale</p>
                      <p style={{ color: '#92400e', fontSize: 13, margin: '2px 0 0', opacity: 0.8 }}>
                        Vous devrez présenter une ordonnance valide lors de la commande ou au retrait en pharmacie.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Pharmacies disponibles ── */}
              <div style={{ marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <h2 style={{ fontSize: 20, fontWeight: 800, color: '#1f2937', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  🏪 Pharmacies qui proposent ce médicament
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#6b7280', background: '#f3f4f6', padding: '3px 10px', borderRadius: 20 }}>
                    {stocks.length}
                  </span>
                </h2>
                <Link href="/recherche" style={{ fontSize: 13, color: '#22b3c1', fontWeight: 600, textDecoration: 'none' }}>
                  ← Retour à la recherche
                </Link>
              </div>

              {stocks.length === 0 ? (
                <div style={{ background: '#fff', borderRadius: 20, border: '1.5px solid #f3f4f6', padding: '60px 20px', textAlign: 'center' }}>
                  <div style={{ fontSize: 48, marginBottom: 12 }}>😔</div>
                  <p style={{ fontWeight: 700, color: '#374151', fontSize: 16, marginBottom: 8 }}>
                    Aucune pharmacie ne propose ce médicament actuellement.
                  </p>
                  <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 20 }}>
                    Essayez de chercher un médicament similaire ou revenez plus tard.
                  </p>
                  <Link href="/recherche" style={{ padding: '12px 24px', borderRadius: 14, background: 'linear-gradient(135deg,#22b3c1,#0e9eb5)', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
                    🔍 Nouvelle recherche
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {stocks
                    .sort((a: any, b: any) => a.price - b.price)
                    .map((stock: any, idx: number) => {
                      const open = isPharmacyOpen(stock.opening_hours);
                      const isCheapest = stock.price === minPrice;
                      return (
                        <div key={idx} style={{ background: '#fff', borderRadius: 20, border: isCheapest ? '2px solid #22b3c1' : '1.5px solid #f3f4f6', boxShadow: isCheapest ? '0 4px 20px rgba(34,179,193,0.15)' : '0 2px 10px rgba(0,0,0,0.05)', overflow: 'hidden', position: 'relative' }}>

                          {/* Badge meilleur prix */}
                          {isCheapest && stocks.length > 1 && (
                            <div style={{ position: 'absolute', top: 16, right: 16, background: 'linear-gradient(135deg,#22b3c1,#0e9eb5)', color: '#fff', fontSize: 11, fontWeight: 800, padding: '4px 12px', borderRadius: 20, zIndex: 1 }}>
                              💰 Meilleur prix
                            </div>
                          )}

                          <div style={{ padding: '20px 24px' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>

                              {/* Icône pharmacie */}
                              <div style={{ width: 52, height: 52, borderRadius: 16, background: 'linear-gradient(135deg,rgba(34,179,193,0.1),#e0f7fa)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                                🏪
                              </div>

                              {/* Infos pharmacie */}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                                  <h3 style={{ fontSize: 16, fontWeight: 800, color: '#1f2937', margin: 0 }}>{stock.pharmacy_name}</h3>
                                  <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: open ? '#f0fdf4' : '#fef2f2', color: open ? '#15803d' : '#dc2626', border: `1px solid ${open ? '#bbf7d0' : '#fecaca'}` }}>
                                    {open ? '🟢 Ouvert' : '🔴 Fermé'}
                                  </span>
                                </div>
                                <p style={{ color: '#6b7280', fontSize: 13, margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 5 }}>
                                  <span>📍</span> {stock.address}
                                </p>
                                <p style={{ color: '#6b7280', fontSize: 13, margin: 0, display: 'flex', alignItems: 'center', gap: 5 }}>
                                  <span>🕐</span> {stock.opening_hours}
                                  {stock.phone && <><span style={{ margin: '0 6px' }}>·</span><span>📞</span> {stock.phone}</>}
                                </p>
                              </div>

                              {/* Prix + stock + actions */}
                              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                <div style={{ fontSize: 26, fontWeight: 900, color: '#22b3c1', lineHeight: 1 }}>
                                  {formatPrice(stock.price)}
                                </div>
                                <div style={{ fontSize: 12, color: stock.quantity <= 5 ? '#ef4444' : '#6b7280', fontWeight: 600, margin: '4px 0 12px' }}>
                                  {stock.quantity <= 5 ? `⚠️ Plus que ${stock.quantity} en stock` : `✅ ${stock.quantity} en stock`}
                                </div>
                                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                  {/* Commander */}
                                  <Link
                                    href={`/commande?pharmacy_id=${stock.pharmacy_id}&pharmacy_name=${encodeURIComponent(stock.pharmacy_name)}&medicine_id=${stock.medicine_id}&medicine_name=${encodeURIComponent(stock.medicine_name)}&price=${stock.price}&rx=${stock.requires_prescription}`}
                                    style={{ padding: '10px 18px', borderRadius: 12, background: 'linear-gradient(135deg,#15803d,#16a34a)', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 7, boxShadow: '0 3px 10px rgba(21,128,61,0.25)' }}>
                                    🛒 Commander
                                  </Link>
                                  {/* Voir pharmacie */}
                                  <Link
                                    href={`/pharmacie/${stock.pharmacy_id}`}
                                    style={{ padding: '10px 14px', borderRadius: 12, background: '#f0f9ff', color: '#22b3c1', textDecoration: 'none', fontWeight: 700, fontSize: 13, border: '1.5px solid #bae6fd', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    🏪 Voir
                                  </Link>
                                  {/* Itinéraire */}
                                  <a
                                    href={`https://www.google.com/maps/dir/?api=1&destination=${stock.latitude},${stock.longitude}`}
                                    target="_blank" rel="noopener noreferrer"
                                    style={{ padding: '10px 14px', borderRadius: 12, background: '#f9fafb', color: '#374151', textDecoration: 'none', fontWeight: 700, fontSize: 13, border: '1.5px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 6 }}>
                                    🗺️ Itinéraire
                                  </a>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}

              {/* ── Médicaments similaires ── */}
              <div style={{ marginTop: 32, background: '#fff', borderRadius: 20, border: '1.5px solid #f3f4f6', padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, color: '#1f2937', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  🔍 Rechercher un médicament similaire
                </h3>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <Link href={`/recherche?q=${encodeURIComponent(medicine.category)}`}
                    style={{ padding: '9px 18px', borderRadius: 20, background: catColor.bg, color: catColor.color, textDecoration: 'none', fontWeight: 600, fontSize: 13, border: `1.5px solid ${catColor.border}` }}>
                    {catIcon} Tous les {medicine.category}s
                  </Link>
                  <Link href="/recherche"
                    style={{ padding: '9px 18px', borderRadius: 20, background: '#f9fafb', color: '#374151', textDecoration: 'none', fontWeight: 600, fontSize: 13, border: '1.5px solid #e5e7eb' }}>
                    🔍 Nouvelle recherche
                  </Link>
                  <Link href="/carte"
                    style={{ padding: '9px 18px', borderRadius: 20, background: '#f9fafb', color: '#374151', textDecoration: 'none', fontWeight: 600, fontSize: 13, border: '1.5px solid #e5e7eb' }}>
                    🗺️ Voir la carte
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}