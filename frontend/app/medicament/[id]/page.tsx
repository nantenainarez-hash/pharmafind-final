'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { medicines as medicinesApi, orders as ordersApi } from '@/lib/api';
import { isPharmacyOpen, formatPrice, formatDistance, formatTime } from '@/lib/data';
import { useAuth } from '@/hooks/useAuth';

interface MedicineDetail {
  id: number;
  name: string;
  generic_name: string;
  category: string;
  description: string;
  composition: string;
  indications: string;
  contraindications: string;
  side_effects: string;
  dosage: string;
  storage: string;
  requires_prescription: boolean;
  form: string;
  dosage_strength: string;
  laboratory: string;
  amm_number: string;
  photo: string | null;
  created_at: string;
}

interface StockInfo {
  pharmacy_id: number;
  pharmacy_name: string;
  address: string;
  phone: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  verified: boolean;
  quantity: number;
  price: number;
  distance: number | null;
  updated_at: string;
}

interface CartItem {
  medicine_id: number;
  medicine_name: string;
  pharmacy_id: number;
  pharmacy_name: string;
  quantity: number;
  unit_price: number;
  requires_rx: boolean;
}

const TABS = [
  { key: 'overview',   label: 'Vue générale',        icon: 'fa-circle-info' },
  { key: 'usage',      label: 'Utilisation',          icon: 'fa-stethoscope' },
  { key: 'safety',     label: 'Sécurité',             icon: 'fa-shield-halved' },
  { key: 'pharmacies', label: 'Pharmacies & Prix',    icon: 'fa-store' },
];

export default function MedicamentDetailPage() {
  const { id } = useParams();
  const router  = useRouter();
  const { user } = useAuth();

  const [medicine, setMedicine]   = useState<MedicineDetail | null>(null);
  const [stocks, setStocks]       = useState<StockInfo[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [tab, setTab]             = useState('overview');
  const [imgError, setImgError]   = useState(false);
  const [cart, setCart]           = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen]   = useState(false);
  const [cartPharmId, setCartPharmId] = useState<number | null>(null);
  const [ordering, setOrdering]   = useState(false);
  const [orderDone, setOrderDone] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [toast, setToast]         = useState<string | null>(null);
  const [zoom, setZoom]           = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [med, stk] = await Promise.all([
          medicinesApi.getDetail(Number(id)),
          medicinesApi.getStock(Number(id)),
        ]);
        setMedicine(med as any);
        // sort by price asc by default
        const arr = Array.isArray(stk) ? stk : (stk as any).results || [];
        setStocks(arr.sort((a: StockInfo, b: StockInfo) => a.price - b.price));
      } catch {
        setError('Médicament introuvable.');
      } finally {
        setLoading(false);
      }
    };
    if (id) load();
  }, [id]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const addToCart = (s: StockInfo) => {
    if (!medicine) return;
    if (cartPharmId !== null && cartPharmId !== s.pharmacy_id) {
      if (!confirm('Vider le panier et commander chez ' + s.pharmacy_name + ' ?')) return;
      setCart([]); setCartPharmId(null);
    }
    setCart(prev => {
      const ex = prev.find(i => i.medicine_id === medicine.id);
      if (ex) return prev.map(i => i.medicine_id === medicine.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { medicine_id: medicine.id, medicine_name: medicine.name, pharmacy_id: s.pharmacy_id, pharmacy_name: s.pharmacy_name, quantity: 1, unit_price: s.price, requires_rx: medicine.requires_prescription }];
    });
    setCartPharmId(s.pharmacy_id);
    setCartOpen(true);
    showToast('Ajouté au panier !');
  };

  const removeFromCart = (medId: number) => {
    const next = cart.filter(i => i.medicine_id !== medId);
    setCart(next);
    if (!next.length) { setCartPharmId(null); setCartOpen(false); }
  };

  const changeQty = (medId: number, d: number) =>
    setCart(prev => prev.map(i => i.medicine_id === medId ? { ...i, quantity: Math.max(1, i.quantity + d) } : i));

  const placeOrder = async () => {
    if (!user) { router.push('/connexion'); return; }
    setOrdering(true); setOrderError('');
    try {
      await ordersApi.createOrder({ pharmacy_id: cartPharmId!, items: cart.map(i => ({ medicine_id: i.medicine_id, quantity: i.quantity })), note: orderNote });
      setOrderDone(true); setCart([]); setCartPharmId(null);
    } catch (e: any) { setOrderError(e.message || 'Erreur.'); }
    finally { setOrdering(false); }
  };

  const cartTotal = cart.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  const hasRx = cart.some(i => i.requires_rx);
  const minPrice = stocks.length ? Math.min(...stocks.map(s => s.price)) : null;
  const maxPrice = stocks.length ? Math.max(...stocks.map(s => s.price)) : null;
  const totalStock = stocks.reduce((s, i) => s + i.quantity, 0);

  const stockColor = (q: number) => q === 0 ? '#ef4444' : q <= 5 ? '#f59e0b' : '#22b3c1';
  const stockLabel = (q: number) => q === 0 ? 'Rupture' : q <= 5 ? 'Critique' : q <= 20 ? 'Faible' : 'Disponible';
  const stockBg    = (q: number) => q === 0 ? '#fef2f2' : q <= 5 ? '#fef9ec' : 'rgba(34,179,193,.09)';

  const CATEGORY_COLORS: Record<string, string> = {
    'Analgésique': '#ef4444', 'Antibiotique': '#f59e0b', 'Anti-inflammatoire': '#f97316',
    'Antidiabétique': '#8b5cf6', 'Gastro-entérologie': '#10b981', 'Vitamines': '#22b3c1',
    'Antihistaminique': '#0891b2', 'Cardiovasculaire': '#dc2626', 'Dermatologie': '#ec4899', 'Autre': '#64748b',
  };
  const catColor = medicine ? (CATEGORY_COLORS[medicine.category] || '#22b3c1') : '#22b3c1';

  if (loading) return (
    <>
      <Navbar />
      <main style={{ minHeight: '100vh', background: '#f8fafc', paddingTop: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 40, color: '#22b3c1', display: 'block', marginBottom: 16 }} />
          <p style={{ color: '#64748b', fontWeight: 600 }}>Chargement...</p>
        </div>
      </main>
      <Footer />
    </>
  );

  if (error || !medicine) return (
    <>
      <Navbar />
      <main style={{ minHeight: '100vh', background: '#f8fafc', paddingTop: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: 40 }}>
          <i className="fa-solid fa-circle-xmark" style={{ fontSize: 52, color: '#ef4444', display: 'block', marginBottom: 20 }} />
          <h2 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginBottom: 10 }}>Médicament introuvable</h2>
          <Link href="/recherche" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 24px', borderRadius: 50, background: '#22b3c1', color: '#fff', textDecoration: 'none', fontWeight: 700 }}>
            <i className="fa-solid fa-arrow-left" /> Retour à la recherche
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );

  return (
    <>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes slide-toast{from{opacity:0;transform:translateY(-16px) scale(.95)}to{opacity:1;transform:translateY(0) scale(1)}}
        @keyframes ldot{0%,100%{opacity:1}50%{opacity:.3}}
        @keyframes zoom-in{from{opacity:0;transform:scale(.88)}to{opacity:1;transform:scale(1)}}
        .tab-btn{transition:all .2s;cursor:pointer}
        .tab-btn:hover{color:#22b3c1!important}
        .stock-row{transition:background .15s}
        .stock-row:hover{background:#f8fafc!important}
        .add-btn{transition:all .25s}
        .add-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 10px 28px rgba(34,179,193,.45)!important}
        .med-card{animation:fadeUp .5s ease both}
      `}</style>

      <Navbar />

      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', top: 80, right: 24, zIndex: 9999, padding: '12px 20px', borderRadius: 14, background: 'linear-gradient(135deg,#059669,#047857)', color: '#fff', fontWeight: 700, fontSize: 14, boxShadow: '0 12px 32px rgba(0,0,0,.2)', animation: 'slide-toast .3s ease', display: 'flex', alignItems: 'center', gap: 9 }}>
          <i className="fa-solid fa-circle-check" style={{ fontSize: 15 }} /> {toast}
        </div>
      )}

      {/* Zoom image modal */}
      {zoom && medicine.photo && (
        <div onClick={() => setZoom(false)} style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'zoom-out', animation: 'zoom-in .25s ease' }}>
          <img src={medicine.photo} alt={medicine.name} style={{ maxWidth: '88vw', maxHeight: '88vh', objectFit: 'contain', borderRadius: 18, boxShadow: '0 40px 100px rgba(0,0,0,.6)' }} />
          <button onClick={() => setZoom(false)} style={{ position: 'absolute', top: 24, right: 24, width: 44, height: 44, borderRadius: 14, background: 'rgba(255,255,255,.12)', border: 'none', color: '#fff', fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
      )}

      <main style={{ minHeight: '100vh', background: 'linear-gradient(180deg,#f0f9ff 0%,#f8fafc 100%)', paddingTop: 78 }}>

        {/* ── HERO BANNER ── */}
        <div style={{ background: `linear-gradient(145deg,#060d18 0%,${catColor}22 50%,#0c1f38 100%)`, paddingBottom: 80, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, opacity: .018, backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)', backgroundSize: '52px 52px', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: catColor + '12', top: -200, right: -100, filter: 'blur(80px)', pointerEvents: 'none' }} />

          <div style={{ maxWidth: 1200, margin: '0 auto', padding: '44px 28px 0', position: 'relative', zIndex: 1 }}>
            {/* Breadcrumb */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 36, flexWrap: 'wrap' }}>
              <Link href="/" style={{ fontSize: 12.5, color: 'rgba(255,255,255,.38)', textDecoration: 'none', fontWeight: 600 }}>Accueil</Link>
              <i className="fa-solid fa-chevron-right" style={{ fontSize: 9, color: 'rgba(255,255,255,.22)' }} />
              <Link href="/recherche" style={{ fontSize: 12.5, color: 'rgba(255,255,255,.38)', textDecoration: 'none', fontWeight: 600 }}>Recherche</Link>
              <i className="fa-solid fa-chevron-right" style={{ fontSize: 9, color: 'rgba(255,255,255,.22)' }} />
              <span style={{ fontSize: 12.5, color: 'rgba(255,255,255,.7)', fontWeight: 700 }}>{medicine.name}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 40, alignItems: 'center' }}>
              {/* Photo */}
              <div className="med-card" style={{ flexShrink: 0 }}>
                {medicine.photo && !imgError ? (
                  <div onClick={() => setZoom(true)} style={{ width: 180, height: 180, borderRadius: 28, overflow: 'hidden', cursor: 'zoom-in', boxShadow: '0 24px 60px rgba(0,0,0,.5)', border: '3px solid rgba(255,255,255,.15)', position: 'relative' }}>
                    <img src={medicine.photo} alt={medicine.name} onError={() => setImgError(true)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background .2s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(0,0,0,.28)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'rgba(0,0,0,0)')}>
                      <i className="fa-solid fa-magnifying-glass-plus" style={{ color: '#fff', fontSize: 28, opacity: 0, transition: 'opacity .2s' }} />
                    </div>
                  </div>
                ) : (
                  <div style={{ width: 180, height: 180, borderRadius: 28, background: `linear-gradient(135deg,${catColor}22,${catColor}10)`, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${catColor}30`, boxShadow: '0 24px 60px rgba(0,0,0,.35)' }}>
                    <i className="fa-solid fa-pills" style={{ fontSize: 72, color: catColor, opacity: .7 }} />
                  </div>
                )}
                {medicine.photo && !imgError && (
                  <div style={{ textAlign: 'center', marginTop: 8 }}>
                    <span style={{ fontSize: 10, color: 'rgba(255,255,255,.28)', fontWeight: 600 }}>Cliquer pour agrandir</span>
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="med-card" style={{ animationDelay: '.1s' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, padding: '5px 14px', borderRadius: 50, background: catColor + '22', color: catColor, border: '1px solid ' + catColor + '35' }}>
                    {medicine.category}
                  </span>
                  {medicine.requires_prescription && (
                    <span style={{ fontSize: 11.5, fontWeight: 800, padding: '5px 14px', borderRadius: 50, background: 'rgba(245,158,11,.15)', color: '#f59e0b', border: '1px solid rgba(245,158,11,.25)', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <i className="fa-solid fa-file-prescription" style={{ fontSize: 10 }} /> Ordonnance requise
                    </span>
                  )}
                  {medicine.form && (
                    <span style={{ fontSize: 11.5, fontWeight: 700, padding: '5px 14px', borderRadius: 50, background: 'rgba(255,255,255,.08)', color: 'rgba(255,255,255,.6)', border: '1px solid rgba(255,255,255,.12)' }}>
                      {medicine.form}
                    </span>
                  )}
                </div>

                <h1 style={{ fontSize: 'clamp(1.8rem,3.5vw,2.8rem)', fontWeight: 900, color: '#fff', letterSpacing: '-0.04em', marginBottom: 6, lineHeight: 1.1 }}>
                  {medicine.name}
                </h1>
                {medicine.dosage_strength && (
                  <div style={{ fontSize: 18, fontWeight: 600, color: catColor, marginBottom: 10 }}>{medicine.dosage_strength}</div>
                )}
                {medicine.generic_name && (
                  <div style={{ fontSize: 14, color: 'rgba(255,255,255,.45)', marginBottom: 14 }}>
                    <i className="fa-solid fa-atom" style={{ marginRight: 7, fontSize: 11, color: catColor }} />
                    DCI : {medicine.generic_name}
                  </div>
                )}
                {medicine.laboratory && (
                  <div style={{ fontSize: 13.5, color: 'rgba(255,255,255,.4)', marginBottom: 20 }}>
                    <i className="fa-solid fa-industry" style={{ marginRight: 7, fontSize: 11 }} />
                    {medicine.laboratory}
                  </div>
                )}
                {medicine.description && (
                  <p style={{ fontSize: 14.5, color: 'rgba(255,255,255,.52)', lineHeight: 1.78, maxWidth: 580, marginBottom: 28 }}>{medicine.description}</p>
                )}

                {/* Quick stats */}
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  {stocks.length > 0 && (
                    <>
                      <div style={{ background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 16, padding: '12px 20px', textAlign: 'center' }}>
                        <div style={{ fontSize: 22, fontWeight: 900, color: catColor }}>{stocks.length}</div>
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,.38)', fontWeight: 600, marginTop: 3 }}>Pharmacies</div>
                      </div>
                      {minPrice !== null && (
                        <div style={{ background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 16, padding: '12px 20px', textAlign: 'center' }}>
                          <div style={{ fontSize: 19, fontWeight: 900, color: '#10b981' }}>{formatPrice(minPrice)}</div>
                          <div style={{ fontSize: 11, color: 'rgba(255,255,255,.38)', fontWeight: 600, marginTop: 3 }}>Prix min</div>
                        </div>
                      )}
                      {maxPrice !== null && minPrice !== maxPrice && (
                        <div style={{ background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 16, padding: '12px 20px', textAlign: 'center' }}>
                          <div style={{ fontSize: 19, fontWeight: 900, color: '#f59e0b' }}>{formatPrice(maxPrice)}</div>
                          <div style={{ fontSize: 11, color: 'rgba(255,255,255,.38)', fontWeight: 600, marginTop: 3 }}>Prix max</div>
                        </div>
                      )}
                      <div style={{ background: 'rgba(255,255,255,.07)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 16, padding: '12px 20px', textAlign: 'center' }}>
                        <div style={{ fontSize: 22, fontWeight: 900, color: '#a78bfa' }}>{totalStock}</div>
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,.38)', fontWeight: 600, marginTop: 3 }}>Total unités</div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── CONTENT ── */}
        <div style={{ maxWidth: 1200, margin: '-56px auto 0', padding: '0 28px 80px', position: 'relative', zIndex: 2 }}>

          {/* Tabs */}
          <div style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 22, overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,.07)', marginBottom: 28 }}>
            <div style={{ display: 'flex', borderBottom: '1px solid #f1f5f9', overflowX: 'auto' }}>
              {TABS.map(t => (
                <button key={t.key} className="tab-btn" onClick={() => setTab(t.key)}
                  style={{ flex: 1, minWidth: 140, padding: '18px 16px', border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'Poppins,sans-serif', fontWeight: tab === t.key ? 800 : 500, fontSize: 13.5, color: tab === t.key ? '#22b3c1' : '#64748b', borderBottom: tab === t.key ? '3px solid #22b3c1' : '3px solid transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all .2s', whiteSpace: 'nowrap' }}>
                  <i className={'fa-solid ' + t.icon} style={{ fontSize: 12 }} />
                  {t.label}
                  {t.key === 'pharmacies' && stocks.length > 0 && (
                    <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 20, background: tab === 'pharmacies' ? 'rgba(34,179,193,.15)' : '#f1f5f9', color: tab === 'pharmacies' ? '#22b3c1' : '#94a3b8' }}>{stocks.length}</span>
                  )}
                </button>
              ))}
            </div>

            <div style={{ padding: '28px 32px' }}>

              {/* ─── OVERVIEW ─── */}
              {tab === 'overview' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 24 }}>
                  {[
                    { label: 'Composition', value: medicine.composition, icon: 'fa-flask', color: catColor },
                    { label: 'Forme pharmaceutique', value: medicine.form, icon: 'fa-capsules', color: '#7c3aed' },
                    { label: 'Dosage', value: medicine.dosage_strength, icon: 'fa-weight-scale', color: '#0891b2' },
                    { label: 'Laboratoire', value: medicine.laboratory, icon: 'fa-industry', color: '#059669' },
                    { label: 'Conservation', value: medicine.storage, icon: 'fa-temperature-low', color: '#f59e0b' },
                    { label: 'Numéro AMM', value: medicine.amm_number, icon: 'fa-hashtag', color: '#6366f1' },
                  ].filter(item => item.value).map((item, i) => (
                    <div key={i} style={{ background: '#f8fafc', borderRadius: 18, padding: '20px 22px', border: '1px solid #f1f5f9' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 11, background: item.color + '14', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <i className={'fa-solid ' + item.icon} style={{ color: item.color, fontSize: 14 }} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase' as const, letterSpacing: '.1em' }}>{item.label}</span>
                      </div>
                      <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, margin: 0 }}>{item.value}</p>
                    </div>
                  ))}

                  {!medicine.composition && !medicine.form && !medicine.laboratory && (
                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                      <i className="fa-solid fa-circle-info" style={{ fontSize: 36, display: 'block', marginBottom: 12, opacity: .4 }} />
                      <p style={{ fontSize: 14, fontWeight: 500 }}>Informations complémentaires non disponibles</p>
                    </div>
                  )}
                </div>
              )}

              {/* ─── USAGE ─── */}
              {tab === 'usage' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {[
                    { label: 'Indications thérapeutiques', value: medicine.indications, icon: 'fa-stethoscope', color: '#22b3c1' },
                    { label: 'Posologie et mode d\'emploi', value: medicine.dosage, icon: 'fa-clock', color: '#059669' },
                  ].map((item, i) => (
                    item.value ? (
                      <div key={i} style={{ background: '#f8fafc', borderRadius: 20, padding: '24px 26px', border: '1px solid #f1f5f9' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                          <div style={{ width: 42, height: 42, borderRadius: 13, background: item.color + '12', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className={'fa-solid ' + item.icon} style={{ color: item.color, fontSize: 17 }} />
                          </div>
                          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>{item.label}</h3>
                        </div>
                        <p style={{ fontSize: 14.5, color: '#374151', lineHeight: 1.85, margin: 0, whiteSpace: 'pre-wrap' }}>{item.value}</p>
                      </div>
                    ) : null
                  ))}

                  {medicine.requires_prescription && (
                    <div style={{ background: 'rgba(245,158,11,.06)', border: '1.5px solid rgba(245,158,11,.25)', borderRadius: 18, padding: '18px 22px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                      <i className="fa-solid fa-triangle-exclamation" style={{ color: '#f59e0b', fontSize: 20, flexShrink: 0, marginTop: 2 }} />
                      <div>
                        <div style={{ fontWeight: 800, color: '#d97706', fontSize: 15, marginBottom: 6 }}>Médicament sur ordonnance</div>
                        <p style={{ fontSize: 13.5, color: '#92400e', lineHeight: 1.7, margin: 0 }}>Ce médicament ne peut être délivré que sur présentation d&apos;une ordonnance médicale valide. Consultez votre médecin avant toute utilisation.</p>
                      </div>
                    </div>
                  )}

                  {!medicine.indications && !medicine.dosage && (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                      <i className="fa-solid fa-stethoscope" style={{ fontSize: 36, display: 'block', marginBottom: 12, opacity: .4 }} />
                      <p style={{ fontSize: 14 }}>Informations d&apos;utilisation non disponibles</p>
                    </div>
                  )}
                </div>
              )}

              {/* ─── SAFETY ─── */}
              {tab === 'safety' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {[
                    { label: 'Contre-indications', value: medicine.contraindications, icon: 'fa-ban', color: '#ef4444', bg: 'rgba(239,68,68,.06)', border: 'rgba(239,68,68,.2)' },
                    { label: 'Effets indésirables', value: medicine.side_effects, icon: 'fa-circle-exclamation', color: '#f59e0b', bg: 'rgba(245,158,11,.06)', border: 'rgba(245,158,11,.2)' },
                  ].map((item, i) => (
                    item.value ? (
                      <div key={i} style={{ background: item.bg, border: '1.5px solid ' + item.border, borderRadius: 20, padding: '24px 26px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                          <div style={{ width: 42, height: 42, borderRadius: 13, background: item.color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className={'fa-solid ' + item.icon} style={{ color: item.color, fontSize: 17 }} />
                          </div>
                          <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>{item.label}</h3>
                        </div>
                        <p style={{ fontSize: 14.5, color: '#374151', lineHeight: 1.85, margin: 0, whiteSpace: 'pre-wrap' }}>{item.value}</p>
                      </div>
                    ) : null
                  ))}

                  <div style={{ background: '#f0f9ff', border: '1.5px solid rgba(34,179,193,.2)', borderRadius: 18, padding: '18px 22px', display: 'flex', gap: 14 }}>
                    <i className="fa-solid fa-info-circle" style={{ color: '#22b3c1', fontSize: 18, flexShrink: 0, marginTop: 2 }} />
                    <p style={{ fontSize: 13.5, color: '#0e7490', lineHeight: 1.72, margin: 0 }}>
                      Les informations présentées sont à titre indicatif. Consultez toujours un professionnel de santé avant de prendre un médicament. En cas de doute, parlez-en à votre pharmacien.
                    </p>
                  </div>

                  {!medicine.contraindications && !medicine.side_effects && (
                    <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
                      <i className="fa-solid fa-shield-halved" style={{ fontSize: 36, display: 'block', marginBottom: 12, opacity: .4 }} />
                      <p style={{ fontSize: 14 }}>Informations de sécurité non disponibles</p>
                    </div>
                  )}
                </div>
              )}

              {/* ─── PHARMACIES ─── */}
              {tab === 'pharmacies' && (
                <div>
                  {stocks.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                      <i className="fa-solid fa-store-slash" style={{ fontSize: 48, color: '#cbd5e1', display: 'block', marginBottom: 16 }} />
                      <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Indisponible en pharmacie</h3>
                      <p style={{ color: '#64748b', fontSize: 14 }}>Aucune pharmacie partenaire ne dispose de ce médicament pour le moment.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      {stocks.map((s, i) => {
                        const open = isPharmacyOpen(s.opening_hours);
                        const inCart = cart.some(c => c.medicine_id === medicine.id && c.pharmacy_id === s.pharmacy_id);
                        return (
                          <div key={i} className="stock-row" style={{ background: inCart ? 'rgba(34,179,193,.04)' : '#fff', border: '1.5px solid ' + (inCart ? 'rgba(34,179,193,.3)' : '#e2e8f0'), borderRadius: 20, padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' as const, position: 'relative', overflow: 'hidden' }}>

                            {i === 0 && (
                              <div style={{ position: 'absolute', top: 12, right: 16, fontSize: 10, fontWeight: 800, color: '#fff', background: '#10b981', padding: '3px 10px', borderRadius: 20 }}>
                                Meilleur prix ✓
                              </div>
                            )}

                            {/* Pharmacy icon */}
                            <div style={{ width: 52, height: 52, borderRadius: 16, background: 'rgba(34,179,193,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1.5px solid rgba(34,179,193,.18)' }}>
                              <i className="fa-solid fa-house-medical" style={{ fontSize: 22, color: '#22b3c1' }} />
                            </div>

                            {/* Info */}
                            <div style={{ flex: 1, minWidth: 180 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 15.5, fontWeight: 800, color: '#0f172a' }}>{s.pharmacy_name}</span>
                                {s.verified && <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 9px', borderRadius: 50, background: '#e0f7fa', color: '#22b3c1' }}>✓ Vérifié</span>}
                                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 50, background: open ? 'rgba(34,179,193,.1)' : '#fef9ec', color: open ? '#22b3c1' : '#d97706' }}>
                                  {open ? 'Ouvert' : 'Fermé'}
                                </span>
                              </div>
                              <div style={{ fontSize: 12.5, color: '#64748b', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                                <span><i className="fa-solid fa-map-marker-alt" style={{ color: '#22b3c1', marginRight: 5, fontSize: 10 }} />{s.address}</span>
                                <span><i className="fa-solid fa-phone" style={{ marginRight: 5, fontSize: 10 }} />{s.phone}</span>
                                <span><i className="fa-solid fa-clock" style={{ marginRight: 5, fontSize: 10 }} />{s.opening_hours}</span>
                                {s.distance != null && <span style={{ color: '#22b3c1', fontWeight: 700 }}><i className="fa-solid fa-location-dot" style={{ marginRight: 5, fontSize: 10 }} />{formatDistance(s.distance)}</span>}
                              </div>
                            </div>

                            {/* Stock */}
                            <div style={{ textAlign: 'center', minWidth: 110 }}>
                              <span style={{ fontSize: 12, fontWeight: 700, padding: '5px 14px', borderRadius: 50, background: stockBg(s.quantity), color: stockColor(s.quantity), display: 'inline-block', marginBottom: 5 }}>{s.quantity} unités</span>
                              <div style={{ fontSize: 11, color: stockColor(s.quantity), fontWeight: 600 }}>{stockLabel(s.quantity)}</div>
                            </div>

                            {/* Price */}
                            <div style={{ textAlign: 'center', minWidth: 100 }}>
                              <div style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.03em', lineHeight: 1 }}>{formatPrice(s.price)}</div>
                              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>Mis à jour {formatTime(s.updated_at)}</div>
                            </div>

                            {/* Actions */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
                              <button onClick={() => addToCart(s)} disabled={s.quantity === 0} className="add-btn"
                                style={{ padding: '11px 20px', borderRadius: 13, background: s.quantity === 0 ? '#e2e8f0' : inCart ? '#d1fae5' : 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color: s.quantity === 0 ? '#94a3b8' : inCart ? '#059669' : '#fff', border: 'none', cursor: s.quantity === 0 ? 'not-allowed' : 'pointer', fontFamily: 'Poppins,sans-serif', fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', gap: 7, boxShadow: s.quantity > 0 && !inCart ? '0 4px 14px rgba(34,179,193,.4)' : 'none', whiteSpace: 'nowrap' as const }}>
                                <i className={'fa-solid ' + (s.quantity === 0 ? 'fa-ban' : inCart ? 'fa-check' : 'fa-cart-plus')} />
                                {s.quantity === 0 ? 'Indisponible' : inCart ? 'Dans le panier' : 'Commander'}
                              </button>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <Link href={'/pharmacie/' + s.pharmacy_id} style={{ flex: 1, padding: '8px 12px', borderRadius: 11, background: '#f0f9ff', color: '#22b3c1', textDecoration: 'none', fontSize: 12, fontWeight: 700, border: '1px solid rgba(34,179,193,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                                  <i className="fa-solid fa-store" /> Voir
                                </Link>
                                <a href={'https://www.google.com/maps/dir/?api=1&destination=' + s.latitude + ',' + s.longitude} target="_blank" rel="noreferrer"
                                  style={{ flex: 1, padding: '8px 12px', borderRadius: 11, background: '#f8fafc', color: '#64748b', textDecoration: 'none', fontSize: 12, fontWeight: 700, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                                  <i className="fa-solid fa-route" /> GPS
                                </a>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

      {/* ── FLOATING CART ── */}
      {cart.length > 0 && (
        <div style={{ position: 'fixed', bottom: 28, right: 28, zIndex: 500 }}>
          {!cartOpen && (
            <button onClick={() => setCartOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 22px', borderRadius: 50, background: 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'Poppins,sans-serif', fontWeight: 800, fontSize: 15, boxShadow: '0 8px 32px rgba(34,179,193,.52)' }}>
              <i className="fa-solid fa-cart-shopping" />
              <span>{cart.length} article{cart.length > 1 ? 's' : ''}</span>
              <span style={{ background: 'rgba(255,255,255,.25)', borderRadius: 20, padding: '2px 10px', fontSize: 13 }}>{formatPrice(cartTotal)}</span>
            </button>
          )}
          {cartOpen && (
            <div style={{ width: 380, background: '#fff', borderRadius: 24, boxShadow: '0 24px 80px rgba(0,0,0,.18)', border: '1.5px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ background: 'linear-gradient(135deg,#091422,#0c1f38)', padding: '18px 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#fff' }}><i className="fa-solid fa-cart-shopping" style={{ marginRight: 8, color: '#22b3c1' }} />Mon panier</div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,.45)', marginTop: 3 }}>{cart[0]?.pharmacy_name}</div>
                </div>
                <button onClick={() => setCartOpen(false)} style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(255,255,255,.1)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>
              <div style={{ maxHeight: 220, overflowY: 'auto', padding: '12px 16px' }}>
                {cart.map(item => (
                  <div key={item.medicine_id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 6px', borderBottom: '1px solid #f1f5f9' }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(34,179,193,.09)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className="fa-solid fa-pills" style={{ color: '#22b3c1', fontSize: 13 }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.medicine_name}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{formatPrice(item.unit_price)} × {item.quantity} = <strong style={{ color: '#22b3c1' }}>{formatPrice(item.unit_price * item.quantity)}</strong></div>
                      {item.requires_rx && <div style={{ fontSize: 10, color: '#f59e0b', fontWeight: 700 }}>Ordonnance requise</div>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      <button onClick={() => changeQty(item.medicine_id, -1)} style={{ width: 24, height: 24, borderRadius: 7, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', fontSize: 12 }}>−</button>
                      <span style={{ fontSize: 13, fontWeight: 700, minWidth: 22, textAlign: 'center' }}>{item.quantity}</span>
                      <button onClick={() => changeQty(item.medicine_id, 1)} style={{ width: 24, height: 24, borderRadius: 7, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', fontSize: 12 }}>+</button>
                      <button onClick={() => removeFromCart(item.medicine_id)} style={{ width: 24, height: 24, borderRadius: 7, border: 'none', background: '#fee2e2', cursor: 'pointer', fontSize: 10, color: '#dc2626', marginLeft: 2 }}>
                        <i className="fa-solid fa-trash" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {hasRx && (
                <div style={{ margin: '0 16px 8px', background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 12, padding: '10px 14px', fontSize: 12, color: '#92400e', display: 'flex', gap: 8 }}>
                  <i className="fa-solid fa-triangle-exclamation" style={{ color: '#d97706', flexShrink: 0, marginTop: 1 }} />
                  Ordonnance requise — à uploader après commande.
                </div>
              )}
              {orderDone ? (
                <div style={{ padding: '20px 18px', textAlign: 'center' }}>
                  <div style={{ fontSize: 22, marginBottom: 10 }}>🎉</div>
                  <div style={{ fontWeight: 800, color: '#059669', marginBottom: 8 }}>Commande envoyée !</div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => router.push('/commandes')} style={{ flex: 1, padding: '10px', borderRadius: 12, background: 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13, fontFamily: 'Poppins,sans-serif' }}>Mes commandes</button>
                    <button onClick={() => { setOrderDone(false); setCartOpen(false); }} style={{ flex: 1, padding: '10px', borderRadius: 12, background: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#374151', cursor: 'pointer', fontWeight: 700, fontSize: 13, fontFamily: 'Poppins,sans-serif' }}>Fermer</button>
                  </div>
                </div>
              ) : (
                <div style={{ padding: '14px 18px 18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>Note (optionnel)</span>
                    <span style={{ fontSize: 17, fontWeight: 900, color: '#22b3c1' }}>{formatPrice(cartTotal)}</span>
                  </div>
                  <textarea value={orderNote} onChange={e => setOrderNote(e.target.value)} placeholder="Note pour la pharmacie..." rows={2}
                    style={{ width: '100%', borderRadius: 12, border: '1.5px solid #e2e8f0', padding: '10px 14px', fontFamily: 'Poppins,sans-serif', fontSize: 13, resize: 'none', outline: 'none', marginBottom: 10, boxSizing: 'border-box' }} />
                  {orderError && <div style={{ fontSize: 12, color: '#dc2626', background: '#fee2e2', borderRadius: 10, padding: '8px 12px', marginBottom: 10 }}>{orderError}</div>}
                  <button onClick={placeOrder} disabled={ordering}
                    style={{ width: '100%', padding: '13px', borderRadius: 14, background: 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color: '#fff', border: 'none', cursor: ordering ? 'wait' : 'pointer', fontFamily: 'Poppins,sans-serif', fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9, boxShadow: '0 6px 20px rgba(34,179,193,.42)' }}>
                    {ordering ? <i className="fa-solid fa-spinner fa-spin" /> : <i className="fa-solid fa-paper-plane" />}
                    {ordering ? 'Envoi...' : 'Confirmer la commande'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <Footer />
    </>
  );
}
