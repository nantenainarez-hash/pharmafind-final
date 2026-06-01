'use client';
import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { medicines as medicinesApi, orders as ordersApi } from '@/lib/api';
import { isPharmacyOpen, formatPrice, formatDistance } from '@/lib/data';
import { useAuth } from '@/hooks/useAuth';

type SearchResult = {
  medicine_id: number;
  medicine_name: string;
  category: string;
  description: string;
  requires_prescription: boolean;
  pharmacy_id: number;
  pharmacy_name: string;
  address: string;
  phone: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  quantity: number;
  price: number;
  distance: number | null;
  updated_at: string;
};

type GroupedResult = {
  info: { name: string; category: string; desc: string; rx: boolean };
  pharmacies: SearchResult[];
};

type CartItem = {
  medicine_id: number;
  medicine_name: string;
  pharmacy_id: number;
  pharmacy_name: string;
  quantity: number;
  unit_price: number;
  requires_rx: boolean;
};

// Médicaments populaires pour suggestions
const POPULAR_MEDICINES = [
  'Doliprane', 'Efferalgan', 'Advil', 'Spasfon', 'Amoxicilline', 
  'Augmentin', 'Smecta', 'Imodium', 'Ventoline', 'Plaquenil'
];

function groupResults(results: SearchResult[]): Record<number, GroupedResult> {
  const grouped: Record<number, GroupedResult> = {};
  for (const r of results) {
    if (!grouped[r.medicine_id]) {
      grouped[r.medicine_id] = {
        info: { name: r.medicine_name, category: r.category, desc: r.description, rx: r.requires_prescription },
        pharmacies: [],
      };
    }
    grouped[r.medicine_id].pharmacies.push(r);
  }
  return grouped;
}

function SearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();

  const [inputValue, setInputValue]     = useState(searchParams.get('q') || '');
  const [query, setQuery]               = useState(searchParams.get('q') || '');
  const [suggestions, setSuggestions]   = useState<string[]>([]);
  const [showSug, setShowSug]           = useState(false);
  const [userLat, setUserLat]           = useState<number | null>(null);
  const [userLng, setUserLng]           = useState<number | null>(null);
  const [locating, setLocating]         = useState(false);
  const [allResults, setAllResults]     = useState<Record<number, GroupedResult>>({});
  const [searched, setSearched]         = useState(false);
  const [searching, setSearching]       = useState(false);
  const [searchError, setSearchError]   = useState('');
  const [filterCat, setFilterCat]       = useState('');
  const [filterOpen, setFilterOpen]     = useState(false);
  const [sortBy, setSortBy]             = useState('distance');
  const [showFilters, setShowFilters]   = useState(false);
  const [cart, setCart]                 = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen]         = useState(false);
  const [cartPharmacyId, setCartPharmacyId] = useState<number | null>(null);
  const [ordering, setOrdering]         = useState(false);
  const [orderDone, setOrderDone]       = useState(false);
  const [orderError, setOrderError]     = useState('');
  const [orderNote, setOrderNote]       = useState('');
  
  // Nouveaux états
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const cartTotal = cart.reduce((s, i) => s + i.quantity * i.unit_price, 0);
  const hasRx = cart.some(i => i.requires_rx);

  // Charger l'historique depuis localStorage
  useEffect(() => {
    const savedHistory = localStorage.getItem('searchHistory');
    if (savedHistory) {
      setSearchHistory(JSON.parse(savedHistory));
    }
  }, []);

  // Sauvegarder une recherche dans l'historique
  const saveToHistory = (searchTerm: string) => {
    if (!searchTerm.trim()) return;
    const newHistory = [searchTerm, ...searchHistory.filter(h => h !== searchTerm)].slice(0, 10);
    setSearchHistory(newHistory);
    localStorage.setItem('searchHistory', JSON.stringify(newHistory));
  };

  // Effacer l'historique
  const clearHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem('searchHistory');
  };

  // Geolocation
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      pos => { setUserLat(pos.coords.latitude); setUserLng(pos.coords.longitude); },
      () => {}
    );
  }, []);

  // Search function
  const doSearch = useCallback(async (q: string, lat: number | null, lng: number | null) => {
    if (!q.trim()) return;
    setSearching(true);
    setSearchError('');
    saveToHistory(q);
    try {
      const res = await medicinesApi.search({ q, lat: lat ?? undefined, lng: lng ?? undefined });
      const data = (res as any).data as SearchResult[];
      setAllResults(groupResults(data));
      setSearched(true);
    } catch {
      setSearchError('Impossible de contacter le serveur. Vérifiez que le backend Django est démarré.');
      setSearched(true);
    } finally {
      setSearching(false);
    }
  }, []);

  // Auto-search from URL params
  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setInputValue(q);
      setQuery(q);
      doSearch(q, userLat, userLng);
    }
  }, [searchParams, doSearch, userLat, userLng]);

  // Autocomplete
  const onInputChange = useCallback(async (val: string) => {
    setInputValue(val);
    if (val.length >= 2) {
      try {
        const res = await medicinesApi.autocomplete(val);
        setSuggestions(res.slice(0, 8));
        setShowSug(res.length > 0);
      } catch {
        setSuggestions([]);
        setShowSug(false);
      }
    } else {
      setSuggestions([]);
      setShowSug(false);
    }
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    setShowSug(false);
    setShowHistory(false);
    const params = new URLSearchParams({ q: inputValue.trim() });
    if (userLat) params.set('lat', String(userLat));
    if (userLng) params.set('lng', String(userLng));
    router.push('/recherche?' + params.toString());
  };

  const getLocation = () => {
    setLocating(true);
    navigator.geolocation?.getCurrentPosition(
      pos => { setUserLat(pos.coords.latitude); setUserLng(pos.coords.longitude); setLocating(false); },
      () => setLocating(false)
    );
  };

  // Cart functions
  const addToCart = (p: SearchResult, medId: number, medName: string, rx: boolean) => {
    if (cartPharmacyId !== null && cartPharmacyId !== p.pharmacy_id) {
      if (!confirm('Vider le panier actuel et commander chez ' + p.pharmacy_name + ' ?')) return;
      setCart([]);
      setCartPharmacyId(null);
    }
    setCart(prev => {
      const existing = prev.find(i => i.medicine_id === medId);
      if (existing) return prev.map(i => i.medicine_id === medId ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { medicine_id: medId, medicine_name: medName, pharmacy_id: p.pharmacy_id, pharmacy_name: p.pharmacy_name, quantity: 1, unit_price: p.price, requires_rx: rx }];
    });
    setCartPharmacyId(p.pharmacy_id);
    setCartOpen(true);
  };

  const removeFromCart = (medId: number) => {
    const next = cart.filter(i => i.medicine_id !== medId);
    setCart(next);
    if (!next.length) { setCartPharmacyId(null); setCartOpen(false); }
  };

  const changeQty = (medId: number, delta: number) => {
    setCart(prev => prev.map(i => i.medicine_id === medId ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i));
  };

  const placeOrder = async () => {
    if (!user) { router.push('/connexion'); return; }
    if (!cart.length || !cartPharmacyId) return;
    setOrdering(true);
    setOrderError('');
    try {
      const fd = new FormData();
      fd.append('pharmacy_id', String(cartPharmacyId));
      fd.append('items', JSON.stringify(cart.map(i => ({ medicine_id: i.medicine_id, quantity: i.quantity }))));
      fd.append('notes', orderNote);
      await ordersApi.create(fd);
      setOrderDone(true);
      setCart([]);
      setCartPharmacyId(null);
    } catch (e: any) {
      setOrderError(e.message || 'Erreur lors de la commande.');
    } finally {
      setOrdering(false);
    }
  };

  // Filter & sort
  const getFiltered = () => {
    const result: Record<number, GroupedResult> = {};
    for (const [id, g] of Object.entries(allResults)) {
      if (filterCat && g.info.category !== filterCat) continue;
      let pharmacies = filterOpen ? g.pharmacies.filter(p => isPharmacyOpen(p.opening_hours)) : [...g.pharmacies];
      pharmacies = pharmacies.sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'stock') return b.quantity - a.quantity;
        return (a.distance ?? 9999) - (b.distance ?? 9999);
      });
      if (pharmacies.length > 0) result[parseInt(id)] = { ...g, pharmacies };
    }
    return result;
  };

  const filtered = getFiltered();
  const filteredEntries = Object.entries(filtered);
  const categories = [...new Set(Object.values(allResults).map(g => g.info.category))];

  const stockColor = (qty: number) => qty <= 5 ? '#ef4444' : qty <= 20 ? '#f59e0b' : '#22b3c1';
  const stockLabel = (qty: number) => qty <= 5 ? 'Critique' : qty <= 20 ? 'Faible' : 'Disponible';
  const stockBg    = (qty: number) => qty <= 5 ? '#fee2e2' : qty <= 20 ? 'rgba(245,158,11,0.12)' : 'rgba(34,179,193,0.1)';

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '96px 24px 60px' }}>
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .result-card {
          animation: fadeIn 0.3s ease-out;
        }
        .grid-view {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
          gap: 20px;
        }
        .medicine-card {
          background: #fff;
          border-radius: 20px;
          border: 1.5px solid #f3f4f6;
          transition: all 0.3s ease;
          overflow: hidden;
        }
        .medicine-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 30px rgba(0,0,0,0.1);
          border-color: rgba(34,179,193,0.3);
        }
        .pharmacy-item {
          transition: background 0.2s ease;
        }
        .pharmacy-item:hover {
          background: #f9fafb;
        }
      `}</style>

      {/* Barre recherche */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 'clamp(1.6rem,3vw,2.2rem)', fontWeight: 800, color: '#1f2937', marginBottom: 20 }}>
          {searched && query ? (
            <span>Résultats pour <em style={{ color: '#22b3c1', fontStyle: 'italic' }}>{query}</em></span>
          ) : 'Rechercher un médicament'}
        </h1>

        <form onSubmit={handleSearch}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', background: '#fff', border: '2px solid #e5e7eb', borderRadius: 20, padding: 10, maxWidth: 800, flexWrap: 'wrap', boxShadow: '0 6px 30px rgba(0,0,0,0.06)' }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
              <i className="fa-solid fa-pills" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#22b3c1', fontSize: 14 }} />
              <input
                type="text"
                value={inputValue}
                onChange={e => onInputChange(e.target.value)}
                onFocus={() => {
                  if (inputValue.length >= 2) setShowSug(true);
                  if (searchHistory.length > 0 && !inputValue) setShowHistory(true);
                }}
                onBlur={() => setTimeout(() => { setShowSug(false); setShowHistory(false); }, 180)}
                placeholder="Paracétamol, Amoxicilline..."
                autoComplete="off"
                style={{ width: '100%', padding: '12px 14px 12px 42px', background: 'transparent', border: 'none', outline: 'none', color: '#1f2937', fontFamily: 'Poppins,sans-serif', fontSize: 15 }}
              />
              
              {/* Suggestions autocomplete */}
              {showSug && suggestions.length > 0 && (
                <div style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, zIndex: 200, background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 16, overflow: 'hidden', boxShadow: '0 16px 48px rgba(0,0,0,0.12)' }}>
                  {suggestions.map((s, i) => (
                    <div key={i} onMouseDown={() => { setInputValue(s); setShowSug(false); router.push('/recherche?q=' + encodeURIComponent(s)); }}
                      style={{ padding: '11px 16px', cursor: 'pointer', fontSize: 14, color: '#374151', display: 'flex', alignItems: 'center', gap: 10 }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f0f9ff')}
                      onMouseLeave={e => (e.currentTarget.style.background = '#fff')}>
                      <i className="fa-solid fa-magnifying-glass" style={{ color: '#22b3c1', fontSize: 12 }} />
                      {s}
                    </div>
                  ))}
                </div>
              )}

              {/* Historique des recherches */}
              {showHistory && searchHistory.length > 0 && !inputValue && (
                <div style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, zIndex: 200, background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 16, overflow: 'hidden', boxShadow: '0 16px 48px rgba(0,0,0,0.12)' }}>
                  <div style={{ padding: '10px 16px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#6b7280' }}>
                      <i className="fa-solid fa-clock" style={{ marginRight: 6 }} /> Recherches récentes
                    </span>
                    <button onClick={clearHistory} style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 11, cursor: 'pointer' }}>
                      <i className="fa-solid fa-trash-can" /> Effacer
                    </button>
                  </div>
                  {searchHistory.map((h, i) => (
                    <div key={i} onMouseDown={() => { setInputValue(h); setShowHistory(false); router.push('/recherche?q=' + encodeURIComponent(h)); }}
                      style={{ padding: '10px 16px', cursor: 'pointer', fontSize: 13, color: '#374151', display: 'flex', alignItems: 'center', gap: 10, borderBottom: i < searchHistory.length - 1 ? '1px solid #f3f4f6' : 'none' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#f0f9ff')}
                      onMouseLeave={e => (e.currentTarget.style.background = '#fff')}>
                      <i className="fa-solid fa-clock-rotate-left" style={{ color: '#9ca3af', fontSize: 12 }} />
                      {h}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="button" onClick={getLocation} title="Ma position"
              style={{ width: 46, height: 46, borderRadius: 12, background: userLat ? 'rgba(34,179,193,0.1)' : '#e0f7fa', border: '1.5px solid rgba(34,179,193,0.3)', color: '#22b3c1', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
              <i className={locating ? 'fa-solid fa-spinner fa-spin' : userLat ? 'fa-solid fa-location-dot' : 'fa-solid fa-location-crosshairs'} />
            </button>

            <button type="button" onClick={() => setShowFilters(!showFilters)}
              style={{ padding: '0 16px', height: 46, borderRadius: 12, background: filterCat || filterOpen ? 'rgba(245,158,11,0.12)' : '#f9fafb', border: '1.5px solid #e5e7eb', color: filterCat || filterOpen ? '#f59e0b' : '#6b7280', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, fontSize: 14, fontWeight: 600, fontFamily: 'Poppins,sans-serif', flexShrink: 0 }}>
              <i className="fa-solid fa-sliders" /> Filtres
            </button>

            <button type="submit"
              style={{ padding: '0 24px', height: 46, borderRadius: 12, background: 'linear-gradient(135deg,#22b3c1,#0e9eb5)', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'Poppins,sans-serif', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <i className="fa-solid fa-magnifying-glass" /> Rechercher
            </button>
          </div>
        </form>

        {/* Médicaments populaires */}
        {!searched && !searching && (
          <div style={{ marginTop: 20 }}>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 12 }}>
              <i className="fa-solid fa-fire" style={{ color: '#f59e0b', marginRight: 6 }} /> Recherches populaires :
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {POPULAR_MEDICINES.map(med => (
                <button
                  key={med}
                  onClick={() => { setInputValue(med); router.push('/recherche?q=' + encodeURIComponent(med)); }}
                  style={{ padding: '6px 14px', borderRadius: 30, background: '#f3f4f6', border: 'none', fontSize: 12, cursor: 'pointer', color: '#374151', transition: 'all 0.2s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#e0f7fa')}
                  onMouseLeave={e => (e.currentTarget.style.background = '#f3f4f6')}>
                  {med}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Filtres */}
        {showFilters && (
          <div style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 18, padding: '20px 24px', marginTop: 12, maxWidth: 800 }}>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: 6, textTransform: 'uppercase' }}>Catégorie</label>
                <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
                  style={{ padding: '8px 12px', borderRadius: 10, border: '1.5px solid #e5e7eb', fontFamily: 'Poppins,sans-serif', fontSize: 13, outline: 'none' }}>
                  <option value="">Toutes</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#6b7280', display: 'block', marginBottom: 6, textTransform: 'uppercase' }}>Trier par</label>
                <select value={sortBy} onChange={e => setSortBy(e.target.value)}
                  style={{ padding: '8px 12px', borderRadius: 10, border: '1.5px solid #e5e7eb', fontFamily: 'Poppins,sans-serif', fontSize: 13, outline: 'none' }}>
                  <option value="distance">Distance</option>
                  <option value="price_asc">Prix croissant</option>
                  <option value="price_desc">Prix décroissant</option>
                  <option value="stock">Stock disponible</option>
                </select>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: '#374151' }}>
                <input type="checkbox" checked={filterOpen} onChange={e => setFilterOpen(e.target.checked)} style={{ width: 16, height: 16, accentColor: '#22b3c1' }} />
                Ouvertes maintenant
              </label>
              {(filterCat || filterOpen) && (
                <button onClick={() => { setFilterCat(''); setFilterOpen(false); }}
                  style={{ padding: '8px 14px', borderRadius: 10, background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 12, fontFamily: 'Poppins,sans-serif' }}>
                  Réinitialiser
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Chargement */}
      {searching && (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 36, color: '#22b3c1', display: 'block', marginBottom: 16 }} />
          <p style={{ color: '#6b7280', fontWeight: 600 }}>Recherche en cours...</p>
        </div>
      )}

      {/* Erreur */}
      {searchError && (
        <div style={{ background: '#fef2f2', border: '1.5px solid #fecaca', borderRadius: 16, padding: '20px 24px', marginBottom: 24, color: '#dc2626', display: 'flex', gap: 12, alignItems: 'center' }}>
          <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: 20, flexShrink: 0 }} />
          <p style={{ margin: 0, fontSize: 14 }}>{searchError}</p>
        </div>
      )}

      {/* Pas de résultats */}
      {searched && !searching && filteredEntries.length === 0 && !searchError && (
        <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 20, padding: '60px 20px', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>😔</div>
          <p style={{ fontWeight: 700, color: '#374151', fontSize: 16, marginBottom: 8 }}>Aucun médicament trouvé pour <strong>{query}</strong></p>
          <p style={{ color: '#6b7280', fontSize: 14 }}>Essayez un autre nom ou vérifiez l&apos;orthographe.</p>
          <div style={{ marginTop: 24 }}>
            <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 10 }}>Suggestions :</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              {POPULAR_MEDICINES.slice(0, 5).map(med => (
                <button key={med} onClick={() => { setInputValue(med); router.push('/recherche?q=' + encodeURIComponent(med)); }}
                  style={{ padding: '8px 16px', borderRadius: 30, background: '#f3f4f6', border: 'none', cursor: 'pointer', fontSize: 13 }}>
                  {med}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Résultats */}
      {!searching && filteredEntries.length > 0 && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
            <p style={{ color: '#6b7280', fontSize: 14, fontWeight: 600 }}>
              <i className="fa-solid fa-list" style={{ marginRight: 6 }} />
              {filteredEntries.length} médicament{filteredEntries.length > 1 ? 's' : ''} trouvé{filteredEntries.length > 1 ? 's' : ''}
            </p>
            
            {/* Toggle vue grille/liste */}
            <div style={{ display: 'flex', gap: 8, background: '#f3f4f6', padding: 4, borderRadius: 12 }}>
              <button
                onClick={() => setViewMode('list')}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  background: viewMode === 'list' ? '#fff' : 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                  color: viewMode === 'list' ? '#22b3c1' : '#6b7280',
                  boxShadow: viewMode === 'list' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                <i className="fa-solid fa-bars" /> Liste
              </button>
              <button
                onClick={() => setViewMode('grid')}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  background: viewMode === 'grid' ? '#fff' : 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 600,
                  color: viewMode === 'grid' ? '#22b3c1' : '#6b7280',
                  boxShadow: viewMode === 'grid' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                <i className="fa-solid fa-table-cells" /> Grille
              </button>
            </div>
          </div>

          {viewMode === 'list' ? (
            /* Vue en liste */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {filteredEntries.map(([medId, group]) => (
                <div key={medId} className="result-card" style={{ background: '#fff', borderRadius: 20, border: '1.5px solid #f3f4f6', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
                  {/* Header médicament */}
                  <div style={{ padding: '18px 22px', background: 'linear-gradient(135deg,#f9fafb,#fff)', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <div style={{ width: 46, height: 46, borderRadius: 14, background: 'rgba(34,179,193,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>
                      💊
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                        <Link href={`/medicament/${medId}`} style={{ textDecoration: 'none' }}>
                          <h2 style={{ fontSize: 17, fontWeight: 800, color: '#1f2937', margin: 0, transition: 'color 0.2s' }}
                            onMouseEnter={e => (e.currentTarget.style.color = '#22b3c1')}
                            onMouseLeave={e => (e.currentTarget.style.color = '#1f2937')}>
                            {group.info.name}
                          </h2>
                        </Link>
                        <span style={{ fontSize: 11, background: 'rgba(34,179,193,0.1)', color: '#22b3c1', padding: '2px 9px', borderRadius: 20, fontWeight: 700, border: '1px solid rgba(34,179,193,0.2)' }}>
                          {group.info.category}
                        </span>
                        {group.info.rx && (
                          <span style={{ fontSize: 11, background: '#fffbeb', color: '#92400e', padding: '2px 9px', borderRadius: 20, fontWeight: 700, border: '1px solid #fde68a' }}>
                            <i className="fa-solid fa-file-prescription" style={{ marginRight: 4 }} /> Ordonnance
                          </span>
                        )}
                      </div>
                      {group.info.desc && <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>{group.info.desc}</p>}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Link href={`/medicament/${medId}`}
                        style={{ padding: '8px 14px', borderRadius: 10, background: '#f0f9ff', color: '#22b3c1', textDecoration: 'none', fontSize: 12, fontWeight: 700, border: '1px solid rgba(34,179,193,0.2)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <i className="fa-solid fa-info-circle" /> Détails
                      </Link>
                      <span style={{ fontSize: 12, color: '#6b7280', background: '#f9fafb', padding: '8px 12px', borderRadius: 10, border: '1px solid #e5e7eb', fontWeight: 600 }}>
                        <i className="fa-solid fa-shop" style={{ marginRight: 4 }} /> {group.pharmacies.length} pharmacie{group.pharmacies.length > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Table pharmacies */}
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#f9fafb', borderBottom: '1px solid #f3f4f6' }}>
                          {['Pharmacie', 'Adresse', 'Distance', 'Stock', 'Prix', 'Statut', 'Actions'].map(h => (
                            <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {group.pharmacies.map((p, idx) => {
                          const isOpen = isPharmacyOpen(p.opening_hours);
                          return (
                            <tr key={idx} className="pharmacy-item" style={{ borderBottom: '1px solid #f9fafb' }}>
                              <td style={{ padding: '14px 16px' }}>
                                <div style={{ fontWeight: 700, color: '#1f2937', fontSize: 13 }}>{p.pharmacy_name}</div>
                                <div style={{ fontSize: 11, color: '#9ca3af' }}>{p.phone}</div>
                              </td>
                              <td style={{ padding: '14px 16px', fontSize: 12, color: '#6b7280', maxWidth: 160 }}>{p.address}</td>
                              <td style={{ padding: '14px 16px', fontSize: 13, color: '#6b7280', whiteSpace: 'nowrap' }}>
                                {p.distance != null ? formatDistance(p.distance) : '—'}
                              </td>
                              <td style={{ padding: '14px 16px' }}>
                                <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: stockBg(p.quantity), color: stockColor(p.quantity) }}>
                                  {p.quantity} — {stockLabel(p.quantity)}
                                </span>
                              </td>
                              <td style={{ padding: '14px 16px', fontWeight: 800, color: '#22b3c1', fontSize: 15, whiteSpace: 'nowrap' }}>
                                {formatPrice(p.price)}
                              </td>
                              <td style={{ padding: '14px 16px' }}>
                                <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 20, background: isOpen ? 'rgba(34,179,193,0.1)' : '#fff7ed', color: isOpen ? '#22b3c1' : '#f59e0b' }}>
                                  <i className={`fa-solid fa-${isOpen ? 'door-open' : 'door-closed'}`} style={{ marginRight: 4 }} />
                                  {isOpen ? 'Ouvert' : 'Fermé'}
                                </span>
                              </td>
                              <td style={{ padding: '14px 16px' }}>
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button onClick={() => addToCart(p, parseInt(medId), group.info.name, group.info.rx)}
                                    style={{ padding: '7px 13px', borderRadius: 9, background: 'linear-gradient(135deg,#15803d,#16a34a)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', gap: 5 }}>
                                    <i className="fa-solid fa-cart-plus" /> Commander
                                  </button>
                                  <Link href={`/pharmacie/${p.pharmacy_id}`}
                                    style={{ padding: '7px 10px', borderRadius: 9, background: '#e0f7fa', color: '#22b3c1', textDecoration: 'none', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                                    <i className="fa-solid fa-arrow-right" /> Voir
                                  </Link>
                                  <Link href={`/medicament/${medId}`}
                                    style={{ padding: '7px 10px', borderRadius: 9, background: '#f0f9ff', color: '#22b3c1', textDecoration: 'none', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
                                    <i className="fa-solid fa-pills" /> Fiche
                                  </Link>
                                  <a href={'https://www.google.com/maps/dir/?api=1&destination=' + p.latitude + ',' + p.longitude} target="_blank" rel="noreferrer"
                                    style={{ padding: '7px 10px', borderRadius: 9, background: '#f9fafb', color: '#374151', textDecoration: 'none', fontSize: 12, display: 'flex', alignItems: 'center', border: '1px solid #e5e7eb' }}>
                                    <i className="fa-solid fa-route" />
                                  </a>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Vue en grille */
            <div className="grid-view">
              {filteredEntries.map(([medId, group]) => {
                const bestPrice = Math.min(...group.pharmacies.map(p => p.price));
                const bestPharmacy = group.pharmacies.find(p => p.price === bestPrice);
                const isOpen = bestPharmacy ? isPharmacyOpen(bestPharmacy.opening_hours) : false;
                
                return (
                  <div key={medId} className="medicine-card">
                    <Link href={`/medicament/${medId}`} style={{ textDecoration: 'none' }}>
                      <div style={{ padding: '20px', background: 'linear-gradient(135deg,#f9fafb,#fff)', borderBottom: '1px solid #f3f4f6', textAlign: 'center' }}>
                        <div style={{ width: 60, height: 60, borderRadius: 20, background: 'rgba(34,179,193,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', fontSize: 28 }}>
                          💊
                        </div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: '#1f2937', margin: '0 0 6px' }}>{group.info.name}</h3>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: 10, background: 'rgba(34,179,193,0.1)', color: '#22b3c1', padding: '2px 8px', borderRadius: 20 }}>
                            {group.info.category}
                          </span>
                          {group.info.rx && (
                            <span style={{ fontSize: 10, background: '#fffbeb', color: '#92400e', padding: '2px 8px', borderRadius: 20 }}>
                              Ordonnance
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                    
                    <div style={{ padding: '16px' }}>
                      {bestPharmacy && (
                        <>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
                            <span style={{ fontSize: 11, color: '#6b7280' }}>À partir de</span>
                            <span style={{ fontSize: 22, fontWeight: 800, color: '#22b3c1' }}>{formatPrice(bestPrice)}</span>
                          </div>
                          <div style={{ marginBottom: 12 }}>
                            <p style={{ fontSize: 12, color: '#6b7280', margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <i className="fa-solid fa-shop" style={{ fontSize: 11 }} /> {bestPharmacy.pharmacy_name}
                            </p>
                            <p style={{ fontSize: 11, color: '#9ca3af', margin: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <i className="fa-solid fa-location-dot" style={{ fontSize: 10 }} /> {bestPharmacy.address.split(',')[0]}
                            </p>
                          </div>
                          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                            <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 15, background: isOpen ? '#f0fdf4' : '#fff7ed', color: isOpen ? '#15803d' : '#f59e0b' }}>
                              <i className={`fa-solid fa-${isOpen ? 'door-open' : 'door-closed'}`} style={{ marginRight: 4 }} />
                              {isOpen ? 'Ouvert' : 'Fermé'}
                            </span>
                            <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 15, background: stockBg(bestPharmacy.quantity), color: stockColor(bestPharmacy.quantity) }}>
                              <i className="fa-solid fa-box" style={{ marginRight: 4 }} /> Stock: {bestPharmacy.quantity}
                            </span>
                          </div>
                        </>
                      )}
                      
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Link href={`/medicament/${medId}`}
                          style={{ flex: 1, padding: '9px', borderRadius: 12, background: '#f0f9ff', color: '#22b3c1', textDecoration: 'none', fontSize: 12, fontWeight: 600, textAlign: 'center' }}>
                          <i className="fa-solid fa-info-circle" /> Détails
                        </Link>
                        {bestPharmacy && (
                          <button onClick={() => addToCart(bestPharmacy, parseInt(medId), group.info.name, group.info.rx)}
                            style={{ flex: 1, padding: '9px', borderRadius: 12, background: 'linear-gradient(135deg,#15803d,#16a34a)', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                            <i className="fa-solid fa-cart-plus" /> Commander
                          </button>
                        )}
                      </div>
                    </div>
                    
                    <div style={{ padding: '12px 16px', background: '#f9fafb', borderTop: '1px solid #f3f4f6' }}>
                      <p style={{ fontSize: 11, color: '#6b7280', margin: 0, display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                        <i className="fa-solid fa-shop" /> {group.pharmacies.length} pharmacie{group.pharmacies.length > 1 ? 's' : ''} disponible{group.pharmacies.length > 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Historique des recherches récentes en bas de page */}
      {searched && searchHistory.length > 0 && filteredEntries.length > 0 && (
        <div style={{ marginTop: 48, paddingTop: 32, borderTop: '2px solid #e5e7eb' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: '#1f2937', display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="fa-solid fa-clock-rotate-left" style={{ color: '#22b3c1' }} /> Historique des recherches récentes
            </h3>
            <button onClick={clearHistory}
              style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
              <i className="fa-solid fa-trash-can" /> Effacer tout
            </button>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {searchHistory.map((h, i) => (
              <button
                key={i}
                onClick={() => { setInputValue(h); router.push('/recherche?q=' + encodeURIComponent(h)); }}
                style={{ padding: '8px 16px', borderRadius: 30, background: '#f3f4f6', border: 'none', cursor: 'pointer', fontSize: 13, color: '#374151', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: 6 }}
                onMouseEnter={e => (e.currentTarget.style.background = '#e0f7fa')}
                onMouseLeave={e => (e.currentTarget.style.background = '#f3f4f6')}>
                <i className="fa-solid fa-magnifying-glass" style={{ fontSize: 11, color: '#22b3c1' }} /> {h}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Panier flottant */}
      {cart.length > 0 && (
        <div style={{ position: 'fixed', bottom: 28, right: 28, zIndex: 500 }}>
          {!cartOpen && (
            <button onClick={() => setCartOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 22px', borderRadius: 50, background: 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color: '#fff', border: 'none', cursor: 'pointer', fontFamily: 'Poppins,sans-serif', fontWeight: 800, fontSize: 15, boxShadow: '0 8px 32px rgba(34,179,193,0.5)' }}>
              <i className="fa-solid fa-cart-shopping" />
              <span>{cart.length} article{cart.length > 1 ? 's' : ''}</span>
              <span style={{ background: 'rgba(255,255,255,0.25)', borderRadius: 20, padding: '2px 10px', fontSize: 13 }}>{formatPrice(cartTotal)}</span>
            </button>
          )}

          {cartOpen && (
            <div style={{ width: 360, background: '#fff', borderRadius: 24, boxShadow: '0 24px 80px rgba(0,0,0,0.18)', border: '1.5px solid #e2e8f0', overflow: 'hidden' }}>
              <div style={{ background: 'linear-gradient(135deg,#091422,#0c1f38)', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: '#fff' }}>
                    <i className="fa-solid fa-cart-shopping" style={{ marginRight: 8, color: '#22b3c1' }} />Mon panier
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>{cart[0]?.pharmacy_name}</div>
                </div>
                <button onClick={() => setCartOpen(false)}
                  style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>

              <div style={{ maxHeight: 200, overflowY: 'auto', padding: '10px 14px' }}>
                {cart.map(item => (
                  <div key={item.medicine_id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 4px', borderBottom: '1px solid #f1f5f9'}}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link href={`/medicament/${item.medicine_id}`} style={{ textDecoration: 'none' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', cursor: 'pointer', transition: 'color 0.2s' }}
                          onMouseEnter={e => (e.currentTarget.style.color = '#22b3c1')}
                          onMouseLeave={e => (e.currentTarget.style.color = '#0f172a')}>
                          {item.medicine_name}
                        </div>
                      </Link>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{formatPrice(item.unit_price)} x{item.quantity} = <strong style={{ color: '#22b3c1' }}>{formatPrice(item.unit_price * item.quantity)}</strong></div>
                      {item.requires_rx && <div style={{ fontSize: 10, color: '#f59e0b', fontWeight: 700 }}>Ordonnance requise</div>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <button onClick={() => changeQty(item.medicine_id, -1)} style={{ width: 24, height: 24, borderRadius: 7, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', fontSize: 12, color: '#374151' }}>-</button>
                      <span style={{ fontSize: 13, fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{item.quantity}</span>
                      <button onClick={() => changeQty(item.medicine_id, 1)} style={{ width: 24, height: 24, borderRadius: 7, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', fontSize: 12, color: '#374151' }}>+</button>
                      <button onClick={() => removeFromCart(item.medicine_id)} style={{ width: 24, height: 24, borderRadius: 7, border: 'none', background: '#fee2e2', cursor: 'pointer', fontSize: 10, color: '#dc2626', marginLeft: 2 }}>
                        <i className="fa-solid fa-trash" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {hasRx && (
                <div style={{ margin: '0 14px', background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 10, padding: '9px 12px', fontSize: 12, color: '#92400e' }}>
                  <i className="fa-solid fa-file-prescription" style={{ marginRight: 6 }} /> Certains médicaments nécessitent une ordonnance.
                </div>
              )}

              <div style={{ padding: '12px 16px' }}>
                {orderDone ? (
                  <div style={{ textAlign: 'center', padding: '10px 0' }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>🎉</div>
                    <div style={{ fontWeight: 800, color: '#15803d', marginBottom: 6 }}>Commande envoyée !</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => router.push('/commandes')} style={{ flex: 1, padding: '9px', borderRadius: 10, background: '#22b3c1', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 12, fontFamily: 'Poppins,sans-serif' }}>Mes commandes</button>
                      <button onClick={() => { setOrderDone(false); setCartOpen(false); }} style={{ flex: 1, padding: '9px', borderRadius: 10, background: '#f8fafc', border: '1.5px solid #e2e8f0', color: '#374151', cursor: 'pointer', fontWeight: 700, fontSize: 12, fontFamily: 'Poppins,sans-serif' }}>Fermer</button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#6b7280' }}>Note (optionnel)</span>
                      <span style={{ fontSize: 16, fontWeight: 900, color: '#22b3c1' }}>{formatPrice(cartTotal)}</span>
                    </div>
                    <textarea value={orderNote} onChange={e => setOrderNote(e.target.value)} placeholder="Note pour la pharmacie..."
                      rows={2} style={{ width: '100%', borderRadius: 10, border: '1.5px solid #e2e8f0', padding: '8px 12px', fontFamily: 'Poppins,sans-serif', fontSize: 12, resize: 'none', outline: 'none', marginBottom: 8, boxSizing: 'border-box' }} />
                    {orderError && <div style={{ fontSize: 12, color: '#dc2626', background: '#fee2e2', borderRadius: 8, padding: '6px 10px', marginBottom: 8 }}>{orderError}</div>}
                    <button onClick={placeOrder} disabled={ordering}
                      style={{ width: '100%', padding: '12px', borderRadius: 12, background: 'linear-gradient(135deg,#22b3c1,#1a9eb0)', color: '#fff', border: 'none', cursor: ordering ? 'wait' : 'pointer', fontFamily: 'Poppins,sans-serif', fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                      {ordering ? <i className="fa-solid fa-spinner fa-spin" /> : <i className="fa-solid fa-paper-plane" />}
                      {ordering ? 'Envoi...' : 'Confirmer la commande'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function RecherchePage() {
  return (
    <>
      <Navbar />
      <main style={{ background: '#f9fafb', minHeight: '100vh' }}>
        <Suspense fallback={
          <div style={{ padding: '120px 24px', textAlign: 'center' }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 32, color: '#22b3c1' }} />
          </div>
        }>
          <SearchPage />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}