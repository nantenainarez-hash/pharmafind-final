'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { pharmacies as pharmaciesApi } from '@/lib/api';
import { isPharmacyOpen, formatDistance, haversine } from '@/lib/data';
import { Pharmacy } from '@/lib/types';

declare global { interface Window { L: any } }

type PharmacyWithDist = Pharmacy & { distance?: number };

export default function CartePage() {
  const mapRef      = useRef<HTMLDivElement>(null);
  const mapInst     = useRef<any>(null);
  const markers     = useRef<any[]>([]);
  const userMarker  = useRef<any>(null);
  const circleRef   = useRef<any>(null);

  const [pharmacies, setPharmacies]   = useState<PharmacyWithDist[]>([]);
  const [selected,   setSelected]     = useState<PharmacyWithDist | null>(null);
  const [filter,     setFilter]       = useState<'all' | 'open' | 'verified'>('all');
  const [search,     setSearch]       = useState('');
  const [userPos,    setUserPos]      = useState<{ lat: number; lng: number } | null>(null);
  const [loading,    setLoading]      = useState(true);
  const [mapReady,   setMapReady]     = useState(false);
  const [locating,   setLocating]     = useState(false);

  // ── Chargement pharmacies ─────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        navigator.geolocation?.getCurrentPosition(
          async pos => {
            const { latitude: lat, longitude: lng } = pos.coords;
            setUserPos({ lat, lng });
            const res: any = await pharmaciesApi.nearby(lat, lng, 20);
            setPharmacies((res.data as Pharmacy[]).map(p => ({
              ...p, distance: haversine(lat, lng, p.latitude, p.longitude)
            })));
            setLoading(false);
          },
          async () => {
            const res: any = await pharmaciesApi.list();
            setPharmacies(res.results || []);
            setLoading(false);
          }
        );
      } catch { setLoading(false); }
    };
    load();
  }, []);

  // ── Init carte Leaflet via CDN (déjà chargé dans layout.tsx) ────────────
  useEffect(() => {
    if (!mapRef.current || mapInst.current) return;

    const init = () => {
      if (!window.L || !mapRef.current) return;
      const L = window.L;

      const map = L.map(mapRef.current, {
        center: [-18.9101, 47.5362],
        zoom: 13,
        zoomControl: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      L.control.zoom({ position: 'bottomright' }).addTo(map);
      mapInst.current = map;
      setMapReady(true);
    };

    if (window.L) {
      init();
    } else {
      let attempts = 0;
      const t = setInterval(() => {
        attempts++;
        if (window.L) { clearInterval(t); init(); }
        else if (attempts > 100) {
          clearInterval(t);
          // Leaflet not loaded from layout - inject it manually
          if (!document.querySelector('#leaflet-css')) {
            const link = document.createElement('link');
            link.id = 'leaflet-css';
            link.rel = 'stylesheet';
            link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
            document.head.appendChild(link);
          }
          if (!document.querySelector('#leaflet-js')) {
            const script = document.createElement('script');
            script.id = 'leaflet-js';
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.onload = () => init();
            document.head.appendChild(script);
          }
        }
      }, 80);
      return () => clearInterval(t);
    }
  }, []);

  // ── Marqueurs ─────────────────────────────────────────────────────────────
  const rebuildMarkers = useCallback(() => {
    if (!mapInst.current || !window.L) return;
    const L   = window.L;
    const map = mapInst.current;

    // Supprimer anciens
    markers.current.forEach(m => map.removeLayer(m));
    markers.current = [];
    if (circleRef.current) { map.removeLayer(circleRef.current); }

    const visible = pharmacies
      .filter(p => filter !== 'open'     || isPharmacyOpen(p.opening_hours))
      .filter(p => filter !== 'verified' || p.verified)
      .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) ||
                              p.address.toLowerCase().includes(search.toLowerCase()));

    visible.forEach(p => {
      const open  = isPharmacyOpen(p.opening_hours);
      const isSel = selected?.id === p.id;
      const color = isSel ? '#2d6a4f' : open ? '#52b788' : '#9ca3af';
      const size  = isSel ? 46 : 36;

      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width:${size}px;height:${size}px;
          background:${color};border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          border:3px solid #fff;
          box-shadow:0 4px 14px rgba(0,0,0,0.22);
          display:flex;align-items:center;justify-content:center;
        "><span style="transform:rotate(45deg);color:#fff;font-size:${isSel?16:12}px;">
          <i class="fa-solid fa-plus"></i>
        </span></div>`,
        iconSize:   [size, size],
        iconAnchor: [size / 2, size],
      });

      const m = L.marker([p.latitude, p.longitude], { icon })
        .addTo(map)
        .on('click', () => {
          setSelected(prev => prev?.id === p.id ? null : p);
          map.panTo([p.latitude, p.longitude], { animate: true, duration: 0.5 });
        });

      m.bindTooltip(`
        <div style="font-family:'Poppins',sans-serif;min-width:180px">
          <strong style="font-size:13px;color:#1a1a2e">${p.name}</strong><br/>
          <span style="font-size:11px;color:#6b7280">${p.address}</span><br/>
          <span style="font-size:11px;font-weight:700;color:${open?'#2d6a4f':'#9ca3af'}">
            ${open ? '● Ouvert' : '○ Fermé'} · ${p.opening_hours}
          </span>
        </div>
      `, { direction: 'top', offset: [0, -size + 4], className: 'pharma-tooltip' });

      markers.current.push(m);
    });

    // Marqueur position utilisateur
    if (userMarker.current) map.removeLayer(userMarker.current);
    if (userPos) {
      const uIcon = L.divIcon({
        className: '',
        html: `<div style="position:relative;width:20px;height:20px">
          <div style="position:absolute;inset:-8px;border-radius:50%;background:rgba(10,147,150,0.15);animation:pulse-ring 2s ease-out infinite"></div>
          <div style="width:20px;height:20px;background:#0a9396;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 10px rgba(10,147,150,0.5)"></div>
        </div>`,
        iconSize: [20, 20], iconAnchor: [10, 10],
      });
      userMarker.current = L.marker([userPos.lat, userPos.lng], { icon: uIcon, zIndexOffset: 1000 })
        .addTo(map)
        .bindTooltip('Vous êtes ici', { direction: 'top', permanent: false, className: 'pharma-tooltip' });
    }

    // Adapter la vue
    if (visible.length > 0 && markers.current.length > 0) {
      try {
        const group = L.featureGroup(markers.current);
        map.fitBounds(group.getBounds().pad(0.15));
      } catch {}
    }
  }, [pharmacies, filter, search, selected, userPos]);

  useEffect(() => { if (mapReady) rebuildMarkers(); }, [mapReady, rebuildMarkers]);

  // Recentrer sur sélection
  useEffect(() => {
    if (selected && mapInst.current) {
      mapInst.current.panTo([selected.latitude, selected.longitude], { animate: true, duration: 0.6 });
      mapInst.current.setZoom(Math.max(mapInst.current.getZoom(), 15));
    }
  }, [selected]);

  const locateUser = () => {
    setLocating(true);
    navigator.geolocation?.getCurrentPosition(
      pos => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setUserPos({ lat, lng });
        mapInst.current?.flyTo([lat, lng], 15, { duration: 1 });
        setLocating(false);
      },
      () => setLocating(false)
    );
  };

  const fitAll = () => {
    if (!window.L || markers.current.length === 0) return;
    try {
      const g = window.L.featureGroup(markers.current);
      mapInst.current?.fitBounds(g.getBounds().pad(0.15));
    } catch {}
  };

  const filteredList = pharmacies
    .filter(p => filter !== 'open'     || isPharmacyOpen(p.opening_hours))
    .filter(p => filter !== 'verified' || p.verified)
    .filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) ||
                            p.address.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));

  /* ── RENDER ──────────────────────────────────────────────────────────── */
  return (
    <>
      <Navbar />
      <div style={{ paddingTop: 72, height: '100vh', minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

          {/* ─── SIDEBAR ───────────────────────────────────────────────── */}
          <aside style={{ width: 370, background: '#fff', borderRight: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0, boxShadow: '4px 0 20px rgba(45,106,79,0.06)' }}>

            {/* En-tête */}
            <div style={{ padding: '18px 18px 14px', borderBottom: '1px solid #f3f4f6', background: '#f9fafb' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <i className="fa-solid fa-map-location-dot" style={{ color: '#22b3c1', fontSize: 17 }} />
                <h2 style={{ fontSize: 16, fontWeight: 800, color: '#1f2937', flex: 1 }}>Carte des Pharmacies</h2>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', background: '#f3f4f6', padding: '3px 10px', borderRadius: 20 }}>
                  {filteredList.length}
                </span>
              </div>

              {/* Recherche */}
              <div style={{ position: 'relative', marginBottom: 12 }}>
                <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 12 }} />
                <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Rechercher une pharmacie..."
                  style={{ width: '100%', padding: '10px 12px 10px 32px', borderRadius: 11, background: '#fff', border: '1.5px solid #e5e7eb', color: '#1f2937', fontSize: 13, fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box' }}
                  onFocus={e => (e.target.style.borderColor = '#22b3c1')}
                  onBlur={e => (e.target.style.borderColor = '#e5e7eb')} />
              </div>

              {/* Filtres */}
              <div style={{ display: 'flex', gap: 6 }}>
                {([
                  { k: 'all',      l: 'Toutes',    icon: 'fa-list' },
                  { k: 'open',     l: 'Ouvertes',  icon: 'fa-door-open' },
                  { k: 'verified', l: 'Certifiées',icon: 'fa-shield-halved' },
                ] as { k: 'all'|'open'|'verified'; l: string; icon: string }[]).map(f => (
                  <button key={f.k} onClick={() => setFilter(f.k)}
                    style={{ flex: 1, padding: '8px 4px', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'Poppins, sans-serif', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, transition: 'all 0.2s', background: filter === f.k ? '#22b3c1' : '#f3f4f6', color: filter === f.k ? '#fff' : '#6b7280' }}>
                    <i className={`fa-solid ${f.icon}`} style={{ fontSize: 10 }} /> {f.l}
                  </button>
                ))}
              </div>
            </div>

            {/* Liste */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} style={{ height: 90, borderRadius: 14, marginBottom: 10, background: 'linear-gradient(90deg,#f3f4f6 25%,#f9fafb 50%,#f3f4f6 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.4s ease infinite' }} />
                ))
              ) : filteredList.length === 0 ? (
                <div style={{ padding: '40px 0', textAlign: 'center', color: '#6b7280' }}>
                  <i className="fa-solid fa-box-open" style={{ fontSize: 26, marginBottom: 10, display: 'block', opacity: 0.3 }} />
                  <p style={{ fontSize: 13 }}>Aucune pharmacie trouvée</p>
                </div>
              ) : filteredList.map(p => {
                const open  = isPharmacyOpen(p.opening_hours);
                const isSel = selected?.id === p.id;
                return (
                  <div key={p.id} onClick={() => setSelected(isSel ? null : p)}
                    style={{ padding: '13px 14px', borderRadius: 14, border: `1.5px solid ${isSel ? '#22b3c1' : '#f3f4f6'}`, background: isSel ? 'rgba(34,179,193,0.1)' : '#fff', marginBottom: 9, cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={e => { if (!isSel) { const d = e.currentTarget as HTMLDivElement; d.style.borderColor = '#2ec9d8'; d.style.background = '#f9fafb'; }}}
                    onMouseLeave={e => { if (!isSel) { const d = e.currentTarget as HTMLDivElement; d.style.borderColor = '#f3f4f6'; d.style.background = '#fff'; }}}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <div style={{ width: 36, height: 36, borderRadius: 11, background: isSel ? 'rgba(45,106,79,0.15)' : '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, color: isSel ? '#22b3c1' : '#9ca3af', flexShrink: 0 }}>
                        <i className="fa-solid fa-house-medical" />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6, marginBottom: 3 }}>
                          <span style={{ fontWeight: 700, fontSize: 13, color: '#1f2937', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{p.name}</span>
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: open ? 'rgba(34,179,193,0.1)' : '#f3f4f6', color: open ? '#22b3c1' : '#9ca3af', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
                            <i className="fa-solid fa-circle" style={{ fontSize: 5 }} />{open ? 'Ouvert' : 'Fermé'}
                          </span>
                        </div>
                        <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <i className="fa-solid fa-map-marker-alt" style={{ color: '#22b3c1', fontSize: 10, marginRight: 4 }} />{p.address}
                        </p>
                        <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#6b7280' }}>
                          <span><i className="fa-solid fa-pills" style={{ color: '#22b3c1', marginRight: 3 }} />{p.total_products} produits</span>
                          {p.distance !== undefined && (
                            <span><i className="fa-solid fa-location-dot" style={{ color: '#22b3c1', marginRight: 3 }} />{formatDistance(p.distance)}</span>
                          )}
                          {p.verified && (
                            <span style={{ color: '#22b3c1' }}><i className="fa-solid fa-shield-halved" style={{ marginRight: 3 }} />Certifiée</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* ─── CARTE ─────────────────────────────────────────────────── */}
          <div style={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 0 }}>
            <div ref={mapRef} style={{ width: '100%', height: '100%', minHeight: 500 }} />

            {/* Boutons flottants */}
            <div style={{ position: 'absolute', top: 14, right: 14, zIndex: 1000, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { onClick: locateUser, icon: locating ? 'fa-spinner fa-spin' : 'fa-location-crosshairs', color: '#22b3c1', pale: '#e0f7fa', title: 'Ma position' },
                { onClick: fitAll,     icon: 'fa-expand',               color: '#22b3c1', pale: 'rgba(34,179,193,0.1)', title: 'Voir tout' },
              ].map((btn, i) => (
                <button key={i} onClick={btn.onClick} title={btn.title}
                  style={{ width: 42, height: 42, borderRadius: 11, background: '#fff', border: '1.5px solid #e5e7eb', boxShadow: '0 4px 14px rgba(0,0,0,0.1)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: btn.color, transition: 'all 0.2s' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = btn.pale; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = '#fff'; }}>
                  <i className={`fa-solid ${btn.icon}`} />
                </button>
              ))}
            </div>

            {/* Badge compteur */}
            <div style={{ position: 'absolute', top: 14, left: 14, zIndex: 1000, background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 11, padding: '7px 14px', boxShadow: '0 4px 14px rgba(0,0,0,0.08)', display: 'flex', alignItems: 'center', gap: 7 }}>
              <i className="fa-solid fa-circle live-dot" style={{ color: '#22b3c1', fontSize: 7 }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: '#1f2937' }}>{filteredList.length} pharmacies</span>
            </div>

            {/* ─── Fiche sélectionnée ─────────────────────────────────── */}
            {selected && (
              <div style={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', zIndex: 1000, background: '#fff', borderRadius: 22, padding: '20px 22px', minWidth: 320, maxWidth: 460, width: 'calc(100% - 40px)', boxShadow: '0 16px 50px rgba(45,106,79,0.2)', border: '1.5px solid #f3f4f6', animation: 'fadeInUp 0.3s ease' }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 14 }}>
                  <div style={{ width: 48, height: 48, borderRadius: 15, background: 'linear-gradient(135deg, rgba(34,179,193,0.1), #e0f7fa)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, color: '#22b3c1', flexShrink: 0 }}>
                    <i className="fa-solid fa-house-medical" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: '#1f2937' }}>{selected.name}</span>
                      {selected.verified && <i className="fa-solid fa-shield-halved" style={{ color: '#22b3c1', fontSize: 12 }} />}
                    </div>
                    <p style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <i className="fa-solid fa-map-marker-alt" style={{ color: '#22b3c1', fontSize: 10 }} />{selected.address}
                    </p>
                  </div>
                  <button onClick={() => setSelected(null)}
                    style={{ background: '#f9fafb', border: 'none', width: 30, height: 30, borderRadius: 9, cursor: 'pointer', fontSize: 13, color: '#6b7280', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <i className="fa-solid fa-xmark" />
                  </button>
                </div>

                {/* Badges infos */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                  {[
                    { icon: 'fa-circle', val: isPharmacyOpen(selected.opening_hours) ? 'Ouvert' : 'Fermé', c: isPharmacyOpen(selected.opening_hours) ? '#22b3c1' : '#9ca3af', p: isPharmacyOpen(selected.opening_hours) ? 'rgba(34,179,193,0.1)' : '#f3f4f6', sz: 6 },
                    { icon: 'fa-clock',  val: selected.opening_hours, c: '#22b3c1', p: '#e0f7fa', sz: 10 },
                    { icon: 'fa-pills',  val: `${selected.total_products} produits`, c: '#22b3c1', p: 'rgba(34,179,193,0.1)', sz: 10 },
                    ...(selected.distance !== undefined ? [{ icon: 'fa-location-dot', val: formatDistance(selected.distance!), c: '#f59e0b', p: 'rgba(245,158,11,0.12)', sz: 10 }] : []),
                  ].map((b, i) => (
                    <span key={i} style={{ fontSize: 11, fontWeight: 600, padding: '4px 11px', borderRadius: 20, background: b.p, color: b.c, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <i className={`fa-solid ${b.icon}`} style={{ fontSize: b.sz }} />{b.val}
                    </span>
                  ))}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <a href={`tel:${selected.phone}`}
                    style={{ flex: 1, padding: '10px 8px', borderRadius: 11, border: '1.5px solid #e5e7eb', color: '#374151', textDecoration: 'none', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, background: '#f9fafb', transition: 'all 0.2s' }}
                    onMouseEnter={e => { const a = e.currentTarget as HTMLAnchorElement; a.style.background='#e0f7fa'; a.style.color='#22b3c1'; a.style.borderColor='#22b3c1'; }}
                    onMouseLeave={e => { const a = e.currentTarget as HTMLAnchorElement; a.style.background='#f9fafb'; a.style.color='#374151'; a.style.borderColor='#e5e7eb'; }}>
                    <i className="fa-solid fa-phone" /> Appeler
                  </a>
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}`}
                    target="_blank" rel="noopener noreferrer"
                    style={{ flex: 1, padding: '10px 8px', borderRadius: 11, background: '#e0f7fa', border: '1.5px solid rgba(10,147,150,0.3)', color: '#22b3c1', textDecoration: 'none', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                    <i className="fa-solid fa-route" /> Itinéraire
                  </a>
                  <Link href={`/pharmacie/${selected.id}`}
                    style={{ flex: 1, padding: '10px 8px', borderRadius: 11, background: 'linear-gradient(135deg,#22b3c1,#22b3c1)', color: '#fff', textDecoration: 'none', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, boxShadow: '0 4px 12px rgba(45,106,79,0.25)' }}>
                    <i className="fa-solid fa-pills" /> Stocks
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* STYLES CORRIGÉS - utilisation de dangerouslySetInnerHTML pour éviter l'erreur d'hydratation */}
      <style dangerouslySetInnerHTML={{
        __html: `
          .pharma-tooltip {
            background: #fff !important;
            border: 1.5px solid #e8ddd0 !important;
            border-radius: 12px !important;
            padding: 8px 12px !important;
            box-shadow: 0 8px 24px rgba(45,106,79,0.12) !important;
            font-family: 'Poppins', sans-serif !important;
          }
          .pharma-tooltip::before { display: none !important; }
          .leaflet-control-zoom a {
            border-radius: 8px !important;
            border: 1.5px solid #e8ddd0 !important;
            color: #3d405b !important;
          }
          .leaflet-control-zoom a:hover { background: #d8f3dc !important; color: #2d6a4f !important; }
          .leaflet-tile-pane { filter: saturate(0.9) brightness(1.02); }
          @keyframes pulse-ring {
            0%   { transform: scale(1); opacity: 0.6; }
            100% { transform: scale(2.8); opacity: 0; }
          }
          @keyframes shimmer {
            0%   { background-position: -200% center; }
            100% { background-position: 200% center; }
          }
        `
      }} />
    </>
  );
}