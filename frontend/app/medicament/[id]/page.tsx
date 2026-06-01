'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { formatPrice, isPharmacyOpen } from '@/lib/data';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const CAT_ICONS: Record<string,string> = {
  'Analgésique':'fa-solid fa-tablets',
  'Antibiotique':'fa-solid fa-biohazard',
  'Anti-inflammatoire':'fa-solid fa-fire',
  'Antidiabétique':'fa-solid fa-droplet',
  'Gastro-entérologie':'fa-solid fa-stomach',
  'Vitamines':'fa-solid fa-leaf',
  'Antihistaminique':'fa-solid fa-allergies',
  'Cardiovasculaire':'fa-solid fa-heartbeat',
  'Dermatologie':'fa-solid fa-hand',
  'Autre':'fa-solid fa-capsules',
};

const CAT_COLORS: Record<string,{bg:string;color:string;border:string}> = {
  'Analgésique':{bg:'#eff6ff',color:'#1d4ed8',border:'#bfdbfe'},
  'Antibiotique':{bg:'#f0fdf4',color:'#15803d',border:'#bbf7d0'},
  'Anti-inflammatoire':{bg:'#fff7ed',color:'#c2410c',border:'#fed7aa'},
  'Antidiabétique':{bg:'#fef2f2',color:'#dc2626',border:'#fecaca'},
  'Gastro-entérologie':{bg:'#faf5ff',color:'#7e22ce',border:'#e9d5ff'},
  'Vitamines':{bg:'#f0fdf4',color:'#16a34a',border:'#bbf7d0'},
  'Antihistaminique':{bg:'#fdf2f8',color:'#9d174d',border:'#fbcfe8'},
  'Cardiovasculaire':{bg:'#fef2f2',color:'#be123c',border:'#fecaca'},
  'Dermatologie':{bg:'#fffbeb',color:'#92400e',border:'#fde68a'},
  'Autre':{bg:'#f9fafb',color:'#374151',border:'#e5e7eb'},
};

// Informations médicales par défaut pour les médicaments courants
const MEDICAL_INFO: Record<string, any> = {
  'paracétamol': {
    substance: 'Paracétamol',
    dosage: '500mg à 1000mg toutes les 4 à 6 heures',
    max_daily: 'Maximum 3g par jour (4g avec avis médical)',
    indications: 'Douleurs légères à modérées, fièvre',
    contraindications: 'Insuffisance hépatique sévère, allergie au paracétamol',
    side_effects: 'Rares aux doses normales. Surdosage dangereux pour le foie',
    pregnancy: 'Possible à doses normales, paracétamol = référence',
    duration: 'Sans avis médical : 3 jours pour la fièvre, 5 jours pour la douleur'
  },
  'ibuprofène': {
    substance: 'Ibuprofène',
    dosage: '200mg à 400mg toutes les 6-8 heures',
    max_daily: 'Maximum 1200mg par jour',
    indications: 'Douleurs, fièvre, inflammations articulaires',
    contraindications: 'Ulcère gastrique, insuffisance rénale sévère, 3ème trimestre grossesse',
    side_effects: 'Maux d\'estomac, nausées, risque hémorragique',
    pregnancy: 'Déconseillé après 20 semaines de grossesse',
    duration: 'Sans avis médical : 3 jours'
  },
  'aspirine': {
    substance: 'Acide acétylsalicylique',
    dosage: '500mg à 1000mg toutes les 4-6 heures',
    max_daily: 'Maximum 3g par jour',
    indications: 'Douleurs, fièvre, prévention cardiovasculaire (faible dose)',
    contraindications: 'Ulcère, hémophilie, asthme, enfant < 16 ans (syndrome de Reye)',
    side_effects: 'Irritation gastrique, risque hémorragique',
    pregnancy: 'Formellement déconseillé après 24 semaines',
    duration: 'Sans avis médical : 3 jours'
  },
  'amoxicilline': {
    substance: 'Amoxicilline (pénicilline A)',
    dosage: '250mg à 500mg toutes les 8 heures',
    max_daily: 'Selon prescription médicale',
    indications: 'Infections bactériennes (angine, bronchite, otite, sinusite, infection urinaire)',
    contraindications: 'Allergie aux pénicillines, mononucléose infectieuse',
    side_effects: 'Diarrhée, éruptions cutanées, nausées, candidose',
    pregnancy: 'Possible sous contrôle médical',
    duration: 'Traitement complet selon prescription (généralement 5-7 jours)'
  },
  'doliprane': {
    substance: 'Paracétamol',
    dosage: '500mg à 1000mg toutes les 4 à 6 heures',
    max_daily: 'Maximum 3g par jour',
    indications: 'Douleurs, fièvre',
    contraindications: 'Insuffisance hépatique sévère',
    side_effects: 'Rares aux doses normales',
    pregnancy: 'Possible à doses normales',
    duration: '3 jours pour fièvre, 5 jours pour douleur'
  },
  'spasfon': {
    substance: 'Phloroglucinol',
    dosage: '2 comprimés par prise, à renouveler toutes les 6 heures',
    max_daily: 'Maximum 6 comprimés par jour',
    indications: 'Spasmes digestifs, douleurs abdominales, règles douloureuses',
    contraindications: 'Aucune connue',
    side_effects: 'Rares : réaction allergique',
    pregnancy: 'Possible à toutes les étapes de la grossesse',
    duration: 'À la demande, selon avis médical'
  }
};

export default function MedicineDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [medicine, setMedicine] = useState<any>(null);
  const [stocks, setStocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'pharmacies' | 'info' | 'reviews'>('pharmacies');
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLng, setUserLng] = useState<number | null>(null);
  const [addedToFav, setAddedToFav] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [compareList, setCompareList] = useState<number[]>([]);
  const [imgError, setImgError] = useState(false);

  // Géolocalisation
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      pos => { setUserLat(pos.coords.latitude); setUserLng(pos.coords.longitude); },
      () => {}
    );
  }, []);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true); setError('');
      try {
        const medRes = await fetch(`${BASE_URL}/medicines/${id}/`);
        if (!medRes.ok) throw new Error('Médicament introuvable');
        const med = await medRes.json();
        setMedicine(med);
        setImgError(false);

        const stockRes = await fetch(`${BASE_URL}/medicines/search/?q=${encodeURIComponent(med.name)}`);
        const stockData = await stockRes.json();
        const items = (stockData.data || []).filter((s: any) => s.medicine_id === parseInt(id));
        
        // Calculer la distance pour chaque pharmacie
        const itemsWithDistance = items.map((item: any) => {
          if (userLat && userLng && item.latitude && item.longitude) {
            const distance = calculateDistance(userLat, userLng, item.latitude, item.longitude);
            return { ...item, distance };
          }
          return { ...item, distance: null };
        });
        
        setStocks(itemsWithDistance.sort((a: any, b: any) => (a.distance ?? 9999) - (b.distance ?? 9999)));
      } catch (e: any) {
        setError(e.message || 'Erreur de chargement');
      } finally { setLoading(false); }
    };
    load();
  }, [id, userLat, userLng]);

  // Calcul de distance (formule de Haversine)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const formatDistance = (dist: number | null) => {
    if (dist === null) return '—';
    if (dist < 1) return `${Math.round(dist * 1000)} m`;
    return `${dist.toFixed(1)} km`;
  };

  // Ajouter aux favoris
  const addToFavorites = () => {
    const favorites = JSON.parse(localStorage.getItem('favorites_medicines') || '[]');
    if (!favorites.includes(id)) {
      favorites.push(id);
      localStorage.setItem('favorites_medicines', JSON.stringify(favorites));
      setAddedToFav(true);
      setTimeout(() => setAddedToFav(false), 2000);
    }
  };

  // Partager
  const shareMedicine = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: medicine.name,
          text: `Découvrez ${medicine.name} sur PharmaFind`,
          url: window.location.href,
        });
      } catch (e) { setShowShare(false); }
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Lien copié dans le presse-papier !');
    }
    setShowShare(false);
  };

  // Comparer les prix
  const toggleCompare = (pharmacyId: number) => {
    if (compareList.includes(pharmacyId)) {
      setCompareList(compareList.filter(id => id !== pharmacyId));
    } else if (compareList.length < 3) {
      setCompareList([...compareList, pharmacyId]);
    } else {
      alert('Vous ne pouvez comparer que 3 pharmacies maximum');
    }
  };

  const comparedPharmacies = stocks.filter(s => compareList.includes(s.pharmacy_id));

  // Récupérer les informations médicales du médicament
  const getMedicalInfo = () => {
    if (!medicine) return null;
    const lowerName = medicine.name.toLowerCase();
    for (const [key, info] of Object.entries(MEDICAL_INFO)) {
      if (lowerName.includes(key)) {
        return info;
      }
    }
    return null;
  };

  const medicalInfo = getMedicalInfo();

  // Obtenir l'URL de l'image
  const getImageUrl = () => {
    if (medicine?.image_url) return medicine.image_url;
    if (medicine?.image) return medicine.image;
    return null;
  };

  const imageUrl = getImageUrl();

  if (loading) return (
    <>
      <Navbar />
      <div style={{ minHeight:'100vh', background:'linear-gradient(135deg, #e0f7fa 0%, #b2ebf2 100%)', display:'flex', alignItems:'center', justifyContent:'center' }}>
        <div style={{ textAlign:'center', background:'rgba(255,255,255,0.95)', padding:40, borderRadius:30 }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 48, color: '#22b3c1' }} />
          <p style={{ color:'#374151', fontWeight:600, marginTop:16 }}>Chargement du médicament...</p>
        </div>
      </div>
      <Footer />
    </>
  );

  if (error || !medicine) return (
    <>
      <Navbar />
      <div style={{ minHeight:'100vh', background:'linear-gradient(135deg, #e0f7fa 0%, #b2ebf2 100%)', display:'flex', alignItems:'center', justifyContent:'center' }}>
        <div style={{ textAlign:'center', background:'rgba(255,255,255,0.95)', padding:'40px 24px', borderRadius:30, maxWidth:400 }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 48, color: '#dc2626', marginBottom: 14 }} />
          <p style={{ color:'#dc2626', fontWeight:600, marginBottom:20 }}>{error || 'Médicament introuvable'}</p>
          <div style={{ display:'flex', gap:12, justifyContent:'center' }}>
            <button onClick={() => router.back()} style={{ padding:'12px 24px', borderRadius:12, background:'#22b3c1', color:'#fff', border:'none', cursor:'pointer', fontWeight:700 }}>
              <i className="fa-solid fa-arrow-left" style={{ marginRight: 8 }} /> Retour
            </button>
            <Link href="/recherche" style={{ padding:'12px 24px', borderRadius:12, background:'#6b7280', color:'#fff', textDecoration:'none', fontWeight:700 }}>
              <i className="fa-solid fa-magnifying-glass" style={{ marginRight: 8 }} /> Rechercher
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );

  const cat = medicine.category || 'Autre';
  const cc = CAT_COLORS[cat] || CAT_COLORS['Autre'];
  const icon = CAT_ICONS[cat] || 'fa-solid fa-capsules';
  const prices = stocks.map((s:any) => s.price).filter((p:any) => typeof p === 'number');
  const minPrice = prices.length ? Math.min(...prices) : null;

  return (
    <>
      <Navbar />
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" />
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeInUp 0.5s ease-out;
        }
      `}</style>
      
      <div style={{ 
        minHeight:'100vh', 
        backgroundImage: 'url("https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1600")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        position: 'relative'
      }}>
        {/* Overlay médical */}
        <div style={{ 
          position: 'absolute', 
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.88) 0%, rgba(30, 58, 138, 0.82) 100%)'
        }} />

        <div style={{ position: 'relative', zIndex: 1, paddingBottom: 60 }}>

          {/* Breadcrumb */}
          <div style={{ background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(10px)', borderBottom: '1px solid rgba(0,0,0,0.05)', padding: '12px 24px' }}>
            <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#6b7280', flexWrap: 'wrap' }}>
              <Link href="/" style={{ color: '#6b7280', textDecoration: 'none' }}><i className="fa-solid fa-house" style={{ marginRight: 6 }} /> Accueil</Link>
              <span><i className="fa-solid fa-chevron-right" style={{ fontSize: 10 }} /></span>
              <Link href="/recherche" style={{ color: '#6b7280', textDecoration: 'none' }}><i className="fa-solid fa-magnifying-glass" style={{ marginRight: 6 }} /> Recherche</Link>
              <span><i className="fa-solid fa-chevron-right" style={{ fontSize: 10 }} /></span>
              <span style={{ color: '#22b3c1', fontWeight: 600 }}>{medicine.name}</span>
            </div>
          </div>

          <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 20px' }} className="animate-fade-in">

            {/* Fiche médicament */}
            <div style={{ background: 'rgba(255,255,255,0.98)', borderRadius: 32, boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', overflow: 'hidden', marginBottom: 28 }}>

              {/* Header avec PHOTO corrigée */}
              <div style={{ background: `linear-gradient(135deg, ${cc.bg} 0%, #fff 100%)`, padding: '28px 32px', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                <div style={{ display: 'flex', gap: 28, alignItems: 'flex-start', flexWrap: 'wrap' }}>

                  {/* Photo du médicament - CORRIGÉE */}
                  <div style={{ 
                    width: 130, height: 130, borderRadius: 24, background: '#fff', 
                    border: `3px solid ${cc.border}`, display: 'flex', alignItems: 'center', 
                    justifyContent: 'center', overflow: 'hidden', flexShrink: 0, 
                    boxShadow: '0 15px 30px -10px rgba(0,0,0,0.15)'
                  }}>
                    {imageUrl && !imgError ? (
                      <img 
                        src={imageUrl} 
                        alt={medicine.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={() => setImgError(true)}
                      />
                    ) : (
                      <i className={icon} style={{ fontSize: 50, color: cc.color }} />
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                      <span style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'6px 16px', borderRadius:30, fontSize:12, fontWeight:700, background:cc.bg, color:cc.color, border:`2px solid ${cc.border}` }}>
                        <i className={icon} style={{ fontSize: 12 }} /> {cat}
                      </span>
                      {medicine.requires_prescription && (
                        <span style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'6px 16px', borderRadius:30, fontSize:12, fontWeight:700, background:'#fffbeb', color:'#92400e', border:'2px solid #fde68a' }}>
                          <i className="fa-solid fa-file-prescription" /> Ordonnance requise
                        </span>
                      )}
                      {minPrice && (
                        <span style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'6px 16px', borderRadius:30, fontSize:12, fontWeight:700, background:'#f0fdf4', color:'#15803d', border:'2px solid #bbf7d0' }}>
                          <i className="fa-solid fa-tag" /> Dès {formatPrice(minPrice)}
                        </span>
                      )}
                    </div>

                    <h1 style={{ fontSize: 'clamp(26px,4vw,36px)', fontWeight: 800, color: '#1f2937', margin: '0 0 12px', lineHeight: 1.2 }}>
                      {medicine.name}
                    </h1>

                    {medicine.description && (
                      <p style={{ color: '#4b5563', fontSize: 14, lineHeight: 1.5, margin: 0, maxWidth: 600 }}>
                        {medicine.description}
                      </p>
                    )}
                  </div>

                  {/* Boutons d'action */}
                  <div style={{ display: 'flex', gap: 8, flexDirection: 'column', alignItems: 'flex-end' }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={addToFavorites}
                        style={{ padding: '10px 18px', borderRadius: 40, background: addedToFav ? '#22b3c1' : '#fff', border: '1px solid #e5e7eb', cursor: 'pointer', fontWeight: 500, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', color: addedToFav ? '#fff' : '#374151' }}>
                        <i className={`fa-${addedToFav ? 'solid' : 'regular'} fa-heart`} /> {addedToFav ? 'Ajouté' : 'Favoris'}
                      </button>
                      <div style={{ position: 'relative' }}>
                        <button onClick={() => setShowShare(!showShare)}
                          style={{ padding: '10px 18px', borderRadius: 40, background: '#fff', border: '1px solid #e5e7eb', cursor: 'pointer', fontWeight: 500, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                          <i className="fa-solid fa-share-nodes" /> Partager
                        </button>
                        {showShare && (
                          <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 8, background: '#fff', borderRadius: 16, boxShadow: '0 10px 40px rgba(0,0,0,0.15)', padding: 8, zIndex: 20, minWidth: 180 }}>
                            <button onClick={shareMedicine} style={{ width: '100%', padding: '10px 16px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', borderRadius: 10, fontSize: 13, display: 'flex', gap: 10, alignItems: 'center' }}>
                              <i className="fa-solid fa-link" style={{ width: 20 }} /> Copier le lien
                            </button>
                            <button onClick={() => { navigator.clipboard.writeText(medicine.name); setShowShare(false); }} style={{ width: '100%', padding: '10px 16px', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', borderRadius: 10, fontSize: 13, display: 'flex', gap: 10, alignItems: 'center' }}>
                              <i className="fa-solid fa-copy" style={{ width: 20 }} /> Copier le nom
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <Link href="/recherche" style={{ padding: '8px 16px', borderRadius: 40, background: '#f3f4f6', color: '#374151', textDecoration: 'none', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <i className="fa-solid fa-arrow-left" /> Retour
                    </Link>
                  </div>
                </div>
              </div>

              {/* Statistiques médicales importantes */}
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                background: '#fff',
                borderBottom: '1px solid #f3f4f6'
              }}>
                {[
                  { label: 'Substance active', value: medicalInfo?.substance || 'Consulter notice', icon: 'fa-flask', color: '#22b3c1', tooltip: 'Principe actif du médicament' },
                  { label: 'Disponibilité', value: `${stocks.length} pharmacie${stocks.length>1?'s':''}`, icon: 'fa-shop', color: '#22b3c1', tooltip: 'Nombre de pharmacies' },
                  { label: 'Statut', value: medicine.requires_prescription ? 'Prescription requise' : 'Vente libre', icon: 'fa-prescription-bottle', color: medicine.requires_prescription ? '#dc2626' : '#15803d', tooltip: medicine.requires_prescription ? 'Médicament sur ordonnance' : 'Médicament sans ordonnance' },
                  { label: 'Classe thérapeutique', value: cat, icon: 'fa-chart-simple', color: '#f59e0b', tooltip: 'Catégorie médicale' },
                ].map((info, i) => (
                  <div key={i} style={{ padding:'18px 20px', textAlign:'center', borderRight:i<2?'1px solid #f3f4f6':'none', borderBottom: i<2 ? 'none' : '1px solid #f3f4f6', position: 'relative' }} title={info.tooltip}>
                    <i className={`fa-solid ${info.icon}`} style={{ fontSize: 28, color: info.color, marginBottom: 8, display: 'block' }} />
                    <div style={{ fontSize: 15, fontWeight: 700, color: info.color, marginBottom: 4 }}>{info.value}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af', fontWeight: 500 }}>{info.label}</div>
                  </div>
                ))}
              </div>

              {/* Onglets */}
              <div style={{ display: 'flex', gap: 4, padding: '0 24px', background: '#fff', borderBottom: '1px solid #f3f4f6' }}>
                {[
                  { id: 'pharmacies', label: 'Pharmacies', icon: 'fa-shop', count: stocks.length },
                  { id: 'info', label: 'Info médicale', icon: 'fa-circle-info', count: null },
                  { id: 'reviews', label: 'Avis', icon: 'fa-star', count: null }
                ].map(tab => (
                  <button key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    style={{
                      padding: '14px 24px',
                      background: 'none',
                      border: 'none',
                      borderBottom: activeTab === tab.id ? '3px solid #22b3c1' : '3px solid transparent',
                      cursor: 'pointer',
                      fontWeight: activeTab === tab.id ? 700 : 500,
                      color: activeTab === tab.id ? '#22b3c1' : '#6b7280',
                      fontSize: 14,
                      transition: 'all 0.2s',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8
                    }}>
                    <i className={`fa-solid ${tab.icon}`} />
                    {tab.label} {tab.count !== null && `(${tab.count})`}
                  </button>
                ))}
              </div>

              {/* Contenu Pharmacies */}
              <div style={{ padding: '24px' }}>
                {activeTab === 'pharmacies' && (
                  <div>
                    {compareMode && comparedPharmacies.length > 0 && (
                      <div style={{ marginBottom: 24, background: '#f0f9ff', borderRadius: 16, padding: '16px 20px', border: '1px solid #22b3c1' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <div>
                            <i className="fa-solid fa-chart-simple" style={{ color: '#22b3c1', marginRight: 8 }} />
                            <strong style={{ color: '#1f2937' }}>Comparaison des prix ({comparedPharmacies.length} pharmacie{comparedPharmacies.length>1?'s':''})</strong>
                          </div>
                          <button onClick={() => { setCompareMode(false); setCompareList([]); }} style={{ padding: '4px 12px', borderRadius: 20, background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontSize: 12 }}>
                            <i className="fa-solid fa-xmark" /> Fermer
                          </button>
                        </div>
                        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                          {comparedPharmacies.map(p => (
                            <div key={p.pharmacy_id} style={{ flex: 1, minWidth: 180, background: '#fff', borderRadius: 12, padding: 12, textAlign: 'center', border: '1px solid #e5e7eb' }}>
                              <div style={{ fontWeight: 700, fontSize: 13 }}>{p.pharmacy_name}</div>
                              <div style={{ fontSize: 22, fontWeight: 900, color: '#22b3c1', margin: '8px 0' }}>{formatPrice(p.price)}</div>
                              <div style={{ fontSize: 11, color: p.quantity <= 5 ? '#ef4444' : '#6b7280' }}>
                                <i className="fa-solid fa-boxes-stacked" /> Stock: {p.quantity}
                              </div>
                              <Link href={`/commande?pharmacy_id=${p.pharmacy_id}&medicine_id=${p.medicine_id}`} style={{ display: 'inline-block', marginTop: 8, padding: '6px 12px', background: '#22b3c1', color: '#fff', borderRadius: 8, textDecoration: 'none', fontSize: 11 }}>
                                <i className="fa-solid fa-cart-shopping" /> Commander
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {stocks.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                        <i className="fa-solid fa-face-frown" style={{ fontSize: 48, color: '#9ca3af', marginBottom: 16 }} />
                        <p style={{ fontWeight: 700, color: '#374151', fontSize: 16, marginBottom: 8 }}>Aucune pharmacie ne propose ce médicament actuellement.</p>
                        <Link href="/recherche" style={{ display: 'inline-block', padding: '12px 24px', borderRadius: 14, background: 'linear-gradient(135deg,#22b3c1,#0e9eb5)', color: '#fff', textDecoration: 'none', fontWeight: 700, marginTop: 12 }}>
                          <i className="fa-solid fa-magnifying-glass" style={{ marginRight: 8 }} /> Nouvelle recherche
                        </Link>
                      </div>
                    ) : (
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                          <p style={{ fontSize: 13, color: '#6b7280' }}>
                            <i className="fa-solid fa-shop" style={{ marginRight: 6 }} /> {stocks.length} pharmacie{stocks.length > 1 ? 's' : ''} disponible{stocks.length > 1 ? 's' : ''}
                            {userLat && <span style={{ marginLeft: 12 }}><i className="fa-solid fa-location-dot" style={{ color: '#22b3c1', marginRight: 4 }} /> Tri par distance</span>}
                          </p>
                          <button onClick={() => setCompareMode(!compareMode)}
                            style={{ padding: '8px 16px', borderRadius: 40, background: compareMode ? '#22b3c1' : '#f3f4f6', color: compareMode ? '#fff' : '#374151', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>
                            <i className={`fa-solid fa-${compareMode ? 'check' : 'chart-line'}`} style={{ marginRight: 6 }} />
                            {compareMode ? 'Mode comparaison actif' : 'Comparer les prix'}
                          </button>
                        </div>

                        {stocks.map((stock: any, idx: number) => {
                          const isOpen = isPharmacyOpen(stock.opening_hours);
                          const isCheapest = stock.price === minPrice && stocks.length > 1;
                          const isCompared = compareList.includes(stock.pharmacy_id);
                          const distance = stock.distance !== undefined ? stock.distance : null;
                          
                          return (
                            <div key={idx} style={{ 
                              background: '#fff', 
                              borderRadius: 20, 
                              border: isCheapest ? '2px solid #22b3c1' : (isCompared ? '2px solid #f59e0b' : '1px solid #e5e7eb'),
                              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                              marginBottom: 16,
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.1)'; }}
                            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; }}>
                              <div style={{ padding: '20px 24px' }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
                                  {/* Icône pharmacie */}
                                  <div style={{ width: 52, height: 52, borderRadius: 16, background: '#e0f7fa', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <i className="fa-solid fa-shop" style={{ fontSize: 24, color: '#22b3c1' }} />
                                  </div>

                                  {/* Infos pharmacie */}
                                  <div style={{ flex: 2, minWidth: 200 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                                      <Link href={`/pharmacie/${stock.pharmacy_id}`} style={{ textDecoration: 'none' }}>
                                        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1f2937', margin: 0 }}>
                                          {stock.pharmacy_name}
                                        </h3>
                                      </Link>
                                      <span style={{ fontSize: 11, fontWeight: 600, padding: '4px 12px', borderRadius: 20, background: isOpen ? '#f0fdf4' : '#fff7ed', color: isOpen ? '#15803d' : '#f59e0b', border: `1px solid ${isOpen ? '#bbf7d0' : '#fde68a'}` }}>
                                        <i className={`fa-solid fa-${isOpen ? 'door-open' : 'door-closed'}`} style={{ marginRight: 4 }} />
                                        {isOpen ? 'Ouvert' : 'Fermé'}
                                      </span>
                                      {isCheapest && (
                                        <span style={{ fontSize: 11, fontWeight: 600, padding: '4px 12px', borderRadius: 20, background: 'linear-gradient(135deg,#22b3c1,#0e9eb5)', color: '#fff' }}>
                                          <i className="fa-solid fa-trophy" style={{ marginRight: 4 }} /> Meilleur prix
                                        </span>
                                      )}
                                    </div>
                                    <p style={{ color: '#6b7280', fontSize: 13, margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                                      <span><i className="fa-solid fa-location-dot" style={{ marginRight: 4 }} /> {stock.address}</span>
                                      {stock.phone && <span><i className="fa-solid fa-phone" style={{ marginRight: 4 }} /> {stock.phone}</span>}
                                      {distance !== null && <span><i className="fa-solid fa-road" style={{ marginRight: 4 }} /> {formatDistance(distance)}</span>}
                                    </p>
                                    <p style={{ color: '#6b7280', fontSize: 12, margin: 0 }}>
                                      <i className="fa-regular fa-clock" style={{ marginRight: 4 }} /> {stock.opening_hours}
                                    </p>
                                    {compareMode && (
                                      <button onClick={() => toggleCompare(stock.pharmacy_id)}
                                        style={{ marginTop: 12, padding: '5px 12px', borderRadius: 20, background: isCompared ? '#f59e0b' : '#f3f4f6', color: isCompared ? '#fff' : '#6b7280', border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 500 }}>
                                        <i className={`fa-solid fa-${isCompared ? 'minus' : 'plus'}`} style={{ marginRight: 4 }} />
                                        {isCompared ? 'Retirer' : 'Comparer'}
                                      </button>
                                    )}
                                  </div>

                                  {/* Prix et actions */}
                                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                    <div style={{ fontSize: 26, fontWeight: 800, color: '#22b3c1', lineHeight: 1 }}>
                                      {formatPrice(stock.price)}
                                    </div>
                                    <div style={{ fontSize: 12, color: stock.quantity <= 5 ? '#ef4444' : (stock.quantity <= 20 ? '#f59e0b' : '#6b7280'), fontWeight: 500, margin: '8px 0 16px' }}>
                                      <i className={`fa-solid fa-${stock.quantity <= 5 ? 'triangle-exclamation' : 'box'}`} style={{ marginRight: 4 }} />
                                      {stock.quantity <= 5 ? `Stock critique (${stock.quantity})` : `${stock.quantity} en stock`}
                                    </div>
                                    <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                      <Link href={`/commande?pharmacy_id=${stock.pharmacy_id}&pharmacy_name=${encodeURIComponent(stock.pharmacy_name)}&medicine_id=${stock.medicine_id}&medicine_name=${encodeURIComponent(stock.medicine_name)}&price=${stock.price}&rx=${stock.requires_prescription}`}
                                        style={{ padding: '10px 20px', borderRadius: 14, background: 'linear-gradient(135deg,#15803d,#16a34a)', color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <i className="fa-solid fa-cart-shopping" /> Commander
                                      </Link>
                                      <Link href={`/pharmacie/${stock.pharmacy_id}`}
                                        style={{ padding: '10px 16px', borderRadius: 14, background: '#f0f9ff', color: '#22b3c1', textDecoration: 'none', fontWeight: 500, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <i className="fa-solid fa-arrow-right" /> Voir
                                      </Link>
                                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${stock.latitude},${stock.longitude}`}
                                        target="_blank" rel="noopener noreferrer"
                                        style={{ padding: '10px 14px', borderRadius: 14, background: '#f9fafb', color: '#374151', textDecoration: 'none', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <i className="fa-solid fa-route" />
                                      </a>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Barre de stock */}
                              <div style={{ height: 4, background: '#f3f4f6' }}>
                                <div style={{ 
                                  width: `${Math.min(100, (stock.quantity / 100) * 100)}%`, 
                                  height: '100%', 
                                  background: stock.quantity <= 5 ? '#ef4444' : (stock.quantity <= 20 ? '#f59e0b' : '#22b3c1'),
                                  borderRadius: '0 0 0 4px'
                                }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Contenu Info médicale */}
                {activeTab === 'info' && (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 20 }}>
                      
                      {/* Carte Substance active */}
                      <div style={{ background: '#f8fafc', borderRadius: 20, padding: 20, border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 14, background: '#e0f7fa', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-flask" style={{ fontSize: 22, color: '#22b3c1' }} />
                          </div>
                          <div>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1f2937', margin: 0 }}>Substance active</h3>
                            <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>Principe actif du médicament</p>
                          </div>
                        </div>
                        <p style={{ fontSize: 18, fontWeight: 700, color: '#22b3c1', margin: 0 }}>{medicalInfo?.substance || 'Consulter la notice'}</p>
                      </div>

                      {/* Carte Posologie */}
                      <div style={{ background: '#f8fafc', borderRadius: 20, padding: 20, border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 14, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-clock" style={{ fontSize: 22, color: '#f59e0b' }} />
                          </div>
                          <div>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1f2937', margin: 0 }}>Posologie</h3>
                            <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>Dosage recommandé</p>
                          </div>
                        </div>
                        <p style={{ fontSize: 14, fontWeight: 600, color: '#374151', margin: '0 0 8px' }}>{medicalInfo?.dosage || 'Suivre les recommandations médicales'}</p>
                        {medicalInfo?.max_daily && (
                          <p style={{ fontSize: 12, color: '#dc2626', margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <i className="fa-solid fa-ban" /> Maximum : {medicalInfo.max_daily}
                          </p>
                        )}
                      </div>

                      {/* Carte Indications */}
                      <div style={{ background: '#f8fafc', borderRadius: 20, padding: 20, border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 14, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-stethoscope" style={{ fontSize: 22, color: '#15803d' }} />
                          </div>
                          <div>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1f2937', margin: 0 }}>Indications</h3>
                            <p style={{ fontSize: 12, color: '#6b7280', margin: 0 }}>Utilisations principales</p>
                          </div>
                        </div>
                        <p style={{ fontSize: 13, color: '#374151', margin: 0, lineHeight: 1.5 }}>{medicalInfo?.indications || 'Consulter votre médecin ou pharmacien'}</p>
                      </div>

                      {/* Carte Contre-indications */}
                      <div style={{ background: '#fef2f2', borderRadius: 20, padding: 20, border: '1px solid #fecaca' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 14, background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-circle-exclamation" style={{ fontSize: 22, color: '#dc2626' }} />
                          </div>
                          <div>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#991b1b', margin: 0 }}>Contre-indications</h3>
                            <p style={{ fontSize: 12, color: '#7f1d1d', margin: 0 }}>Situations à risque</p>
                          </div>
                        </div>
                        <p style={{ fontSize: 13, color: '#991b1b', margin: 0, lineHeight: 1.5 }}>{medicalInfo?.contraindications || 'Consulter votre médecin avant utilisation'}</p>
                      </div>

                      {/* Carte Effets secondaires */}
                      <div style={{ background: '#fffbeb', borderRadius: 20, padding: 20, border: '1px solid #fde68a' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 14, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-chart-line" style={{ fontSize: 22, color: '#d97706' }} />
                          </div>
                          <div>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#92400e', margin: 0 }}>Effets secondaires</h3>
                            <p style={{ fontSize: 12, color: '#78350f', margin: 0 }}>Réactions possibles</p>
                          </div>
                        </div>
                        <p style={{ fontSize: 13, color: '#92400e', margin: 0, lineHeight: 1.5 }}>{medicalInfo?.side_effects || 'Consulter la notice pour la liste complète'}</p>
                      </div>

                      {/* Carte Grossesse */}
                      <div style={{ background: '#fdf4ff', borderRadius: 20, padding: 20, border: '1px solid #f3e8ff' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 14, background: '#f3e8ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-baby" style={{ fontSize: 22, color: '#9333ea' }} />
                          </div>
                          <div>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#6b21a5', margin: 0 }}>Grossesse & Allaitement</h3>
                            <p style={{ fontSize: 12, color: '#4c1d95', margin: 0 }}>Précautions particulières</p>
                          </div>
                        </div>
                        <p style={{ fontSize: 13, color: '#6b21a5', margin: 0, lineHeight: 1.5 }}>{medicalInfo?.pregnancy || 'Consulter votre médecin en cas de grossesse ou allaitement'}</p>
                      </div>

                      {/* Carte Durée de traitement */}
                      <div style={{ background: '#f0fdf4', borderRadius: 20, padding: 20, border: '1px solid #bbf7d0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 14, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <i className="fa-solid fa-calendar-week" style={{ fontSize: 22, color: '#15803d' }} />
                          </div>
                          <div>
                            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#166534', margin: 0 }}>Durée conseillée</h3>
                            <p style={{ fontSize: 12, color: '#14532d', margin: 0 }}>Sans avis médical</p>
                          </div>
                        </div>
                        <p style={{ fontSize: 14, fontWeight: 600, color: '#15803d', margin: 0 }}>{medicalInfo?.duration || 'Suivre les recommandations médicales'}</p>
                      </div>
                    </div>

                    {/* Avertissement */}
                    <div style={{ marginTop: 24, background: '#fffbeb', borderRadius: 20, padding: 20, border: '1px solid #fde68a' }}>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 24, color: '#d97706' }} />
                        <div>
                          <h4 style={{ fontWeight: 700, color: '#92400e', margin: '0 0 6px', fontSize: 14 }}>
                            <i className="fa-solid fa-info-circle" style={{ marginRight: 6 }} /> Information importante
                          </h4>
                          <p style={{ color: '#78350f', fontSize: 13, margin: 0, lineHeight: 1.5 }}>
                            Ces informations sont fournies à titre indicatif. Ne remplacez jamais l'avis de votre médecin ou pharmacien.
                            En cas de doute, consultez un professionnel de santé. En cas de persistance des symptômes, consultez votre médecin.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Bouton notice */}
                    <div style={{ marginTop: 20, textAlign: 'center' }}>
                      <a href={`https://base-donnees-publique.medicaments.gouv.fr/affichageDoc.php?specid=0&typedoc=N&search=${encodeURIComponent(medicine.name)}`}
                        target="_blank" rel="noopener noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 24px', background: '#f3f4f6', color: '#374151', textDecoration: 'none', borderRadius: 40, fontWeight: 500 }}>
                        <i className="fa-solid fa-file-pdf" style={{ color: '#dc2626' }} /> Consulter la notice complète
                      </a>
                    </div>
                  </div>
                )}

                {/* Contenu Avis */}
                {activeTab === 'reviews' && (
                  <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <i className="fa-regular fa-star" style={{ fontSize: 48, color: '#f59e0b', marginBottom: 16, display: 'block' }} />
                    <h3 style={{ fontSize: 18, fontWeight: 700, color: '#1f2937', marginBottom: 8 }}>
                      Avis des utilisateurs
                    </h3>
                    <p style={{ color: '#6b7280', marginBottom: 24 }}>
                      Donnez votre avis sur ce médicament pour aider la communauté
                    </p>
                    <button style={{ padding: '12px 28px', borderRadius: 40, background: 'linear-gradient(135deg,#22b3c1,#0e9eb5)', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600 }}>
                      <i className="fa-solid fa-pen" style={{ marginRight: 8 }} /> Donner mon avis
                    </button>
                    <div style={{ marginTop: 32, color: '#9ca3af', fontSize: 13 }}>
                      <i className="fa-regular fa-comment-dots" style={{ marginRight: 6 }} /> Les avis seront bientôt disponibles
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Médicaments similaires */}
            <div style={{ background: 'rgba(255,255,255,0.95)', borderRadius: 24, padding: '24px 28px', backdropFilter: 'blur(10px)' }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: '#1f2937', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <i className="fa-regular fa-lightbulb" style={{ color: '#f59e0b' }} /> Vous pourriez aussi être intéressé par
              </h3>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link href={`/recherche?q=${encodeURIComponent(cat)}`}
                  style={{ padding: '10px 20px', borderRadius: 40, background: cc.bg, color: cc.color, textDecoration: 'none', fontWeight: 500, fontSize: 13, border: `1px solid ${cc.border}` }}>
                  <i className={icon} style={{ marginRight: 8 }} /> Tous les {cat}s
                </Link>
                <Link href="/recherche"
                  style={{ padding: '10px 20px', borderRadius: 40, background: '#f3f4f6', color: '#374151', textDecoration: 'none', fontWeight: 500, fontSize: 13 }}>
                  <i className="fa-solid fa-magnifying-glass" style={{ marginRight: 8 }} /> Nouvelle recherche
                </Link>
                <Link href="/carte"
                  style={{ padding: '10px 20px', borderRadius: 40, background: '#f3f4f6', color: '#374151', textDecoration: 'none', fontWeight: 500, fontSize: 13 }}>
                  <i className="fa-solid fa-map" style={{ marginRight: 8 }} /> Carte des pharmacies
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}