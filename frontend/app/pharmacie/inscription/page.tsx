'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { pharmacies as pharmaciesApi } from '@/lib/api';

export default function PharmacieInscriptionPage() {
  const router = useRouter();
  const mapRef   = useRef<HTMLDivElement>(null);
  const markerRef = useRef<any>(null);
  const mapObjRef = useRef<any>(null);

  const [step, setStep]       = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const [form, setForm] = useState({
    name: '', address: '', city: 'Antananarivo', phone: '',
    opening_hours: '', latitude: -18.9149, longitude: 47.5362,
  });

  const set = (k: string, v: any) => { setForm(p => ({ ...p, [k]: v })); setError(''); };

  // ── Charger Leaflet ──────────────────────────────────────────────────────
  useEffect(() => {
    const initMap = () => {
      if (!mapRef.current || mapObjRef.current) return;
      const L = (window as any).L;
      if (!L) return;

      const map = L.map(mapRef.current, {
        center: [form.latitude, form.longitude],
        zoom: 14,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      // Icône personnalisée
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:36px;height:36px;border-radius:50% 50% 50% 0;background:linear-gradient(135deg,#22b3c1,#0e9eb5);transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 4px 14px rgba(34,179,193,0.6)"></div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
      });

      const marker = L.marker([form.latitude, form.longitude], {
        icon, draggable: true,
      }).addTo(map);

      // Maj coordonnées quand on déplace le marker
      marker.on('dragend', (e: any) => {
        const { lat, lng } = e.target.getLatLng();
        setForm(p => ({ ...p, latitude: parseFloat(lat.toFixed(6)), longitude: parseFloat(lng.toFixed(6)) }));
        reverseGeocode(lat, lng);
      });

      // Clic sur carte = déplacer marker
      map.on('click', (e: any) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        setForm(p => ({ ...p, latitude: parseFloat(lat.toFixed(6)), longitude: parseFloat(lng.toFixed(6)) }));
        reverseGeocode(lat, lng);
      });

      markerRef.current = marker;
      mapObjRef.current = map;
      setMapReady(true);
    };

    if ((window as any).L) {
      initMap();
    } else {
      // Injecter Leaflet si absent
      if (!document.querySelector('#lf-css')) {
        const css = document.createElement('link');
        css.id = 'lf-css'; css.rel = 'stylesheet';
        css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(css);
      }
      if (!document.querySelector('#lf-js')) {
        const js = document.createElement('script');
        js.id = 'lf-js';
        js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        js.onload = initMap;
        document.head.appendChild(js);
      } else {
        const t = setInterval(() => { if ((window as any).L) { clearInterval(t); initMap(); } }, 100);
      }
    }
    return () => { if (mapObjRef.current) { mapObjRef.current.remove(); mapObjRef.current = null; } };
  }, []);

  // Maj marker quand coordonnées changent programmatiquement
  useEffect(() => {
    if (markerRef.current && mapObjRef.current) {
      markerRef.current.setLatLng([form.latitude, form.longitude]);
      mapObjRef.current.setView([form.latitude, form.longitude], 16, { animate: true });
    }
  }, [form.latitude, form.longitude]);

  // Géolocalisation précise GPS
  const getLocation = () => {
    setLocating(true);
    setError('');
    if (!navigator.geolocation) {
      setError('La géolocalisation n\'est pas supportée par votre navigateur.');
      setLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = parseFloat(pos.coords.latitude.toFixed(6));
        const lng = parseFloat(pos.coords.longitude.toFixed(6));
        setForm(p => ({ ...p, latitude: lat, longitude: lng }));
        reverseGeocode(lat, lng);
        setLocating(false);
      },
      err => {
        let msg = 'Impossible d\'obtenir votre position.';
        if (err.code === 1) msg = 'Accès à la géolocalisation refusé. Autorisez-la dans votre navigateur.';
        if (err.code === 2) msg = 'Position indisponible. Vérifiez votre GPS.';
        if (err.code === 3) msg = 'Délai dépassé. Réessayez.';
        setError(msg);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  // Geocodage inverse pour remplir l'adresse
  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=fr`);
      const data = await res.json();
      if (data.display_name) {
        const addr = data.address;
        const street = [addr.road, addr.house_number].filter(Boolean).join(' ');
        const city = addr.city || addr.town || addr.village || 'Antananarivo';
        if (street) setForm(p => ({ ...p, address: street, city }));
      }
    } catch {}
  };

  // Recherche d'adresse
  const searchAddress = async (query: string) => {
    if (!query.trim()) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ', Antananarivo, Madagascar')}&limit=1&accept-language=fr`);
      const data = await res.json();
      if (data[0]) {
        const lat = parseFloat(parseFloat(data[0].lat).toFixed(6));
        const lng = parseFloat(parseFloat(data[0].lon).toFixed(6));
        setForm(p => ({ ...p, latitude: lat, longitude: lng }));
      }
    } catch {}
  };

  const validateStep1 = () => {
    if (!form.name.trim())          { setError('Le nom de la pharmacie est requis.'); return false; }
    if (!form.phone.trim())         { setError('Le téléphone est requis.'); return false; }
    if (!form.opening_hours.trim()) { setError('Les horaires sont requis.'); return false; }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (validateStep1()) { setStep(2); setError(''); }
      return;
    }
    // Step 2 — vérification position
    if (form.latitude === -18.9149 && form.longitude === 47.5362) {
      setError('Veuillez confirmer la position de votre pharmacie sur la carte.');
      return;
    }
    setLoading(true); setError('');
    try {
      await pharmaciesApi.register({
        name:          form.name,
        address:       form.address || 'Antananarivo',
        city:          form.city,
        phone:         form.phone,
        latitude:      form.latitude,
        longitude:     form.longitude,
        opening_hours: form.opening_hours,
      });
      setSuccess(true);
      setTimeout(() => router.push('/pharmacie/tableau-de-bord'), 2500);
    } catch (err: any) {
      let msg = 'Erreur lors de l\'inscription.';
      try {
        const p = JSON.parse(err.message);
        msg = Object.values(p).flat().join(' ') || msg;
      } catch { msg = err.message || msg; }
      setError(msg);
    } finally { setLoading(false); }
  };

  const inp = (name: string, extra?: React.CSSProperties): React.CSSProperties => ({
    width: '100%', padding: '12px 14px 12px 42px', borderRadius: 12,
    background: focused === name ? '#fff' : '#f8fafc',
    border: `1.5px solid ${focused === name ? '#22b3c1' : '#e2e8f0'}`,
    color: '#0f172a', fontSize: 14, fontFamily: 'Poppins,sans-serif',
    outline: 'none', boxSizing: 'border-box' as const,
    boxShadow: focused === name ? '0 0 0 3px rgba(34,179,193,0.12)' : 'none',
    transition: 'all .2s', ...extra,
  });
  const lbl: React.CSSProperties = { display:'block', fontSize:11, fontWeight:800, color:'#475569', textTransform:'uppercase' as const, letterSpacing:'.08em', marginBottom:7 };

  if (success) return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(145deg,#060d18,#0c1f38)', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div style={{ background:'#fff', borderRadius:28, padding:'48px 40px', textAlign:'center', maxWidth:420, width:'100%', boxShadow:'0 40px 100px rgba(0,0,0,.4)' }}>
        <div style={{ width:72, height:72, borderRadius:22, background:'linear-gradient(135deg,#22b3c1,#10b981)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:32, color:'#fff', margin:'0 auto 20px' }}>
          <i className="fa-solid fa-house-medical" />
        </div>
        <h2 style={{ fontSize:22, fontWeight:900, color:'#0f172a', marginBottom:10 }}>Pharmacie inscrite !</h2>
        <p style={{ color:'#64748b', fontSize:14, lineHeight:1.7, marginBottom:20 }}>
          Votre pharmacie a été enregistrée. Vous serez redirigé vers votre tableau de bord.
        </p>
        <div style={{ width:'100%', height:4, background:'#f1f5f9', borderRadius:2, overflow:'hidden' }}>
          <div style={{ height:'100%', background:'linear-gradient(90deg,#22b3c1,#10b981)', borderRadius:2, animation:'progress 2.5s linear forwards' }} />
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: '@keyframes progress{from{width:0}to{width:100%}}' }} />
    </div>
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        .pharm-reg{animation:fadeUp .6s cubic-bezier(.16,1,.3,1) both}
        .leaflet-container{font-family:Poppins,sans-serif!important}
      ` }} />

      <div style={{ minHeight:'100vh', background:'linear-gradient(145deg,#060d18 0%,#0c1f38 60%,#091220 100%)', display:'flex', alignItems:'center', justifyContent:'center', padding:'40px 20px', position:'relative', overflow:'hidden' }}>

        <div style={{ position:'absolute', width:500, height:500, borderRadius:'50%', background:'rgba(34,179,193,.07)', top:-150, right:-150, filter:'blur(80px)', pointerEvents:'none' }} />

        <div className="pharm-reg" style={{ width:'100%', maxWidth:680 }}>

          {/* Logo */}
          <div style={{ textAlign:'center', marginBottom:24 }}>
            <Link href="/" style={{ display:'inline-flex', alignItems:'center', gap:10, textDecoration:'none' }}>
              <div style={{ width:38, height:38, borderRadius:12, background:'linear-gradient(135deg,#22b3c1,#1a8d99)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, color:'#fff' }}>
                <i className="fa-solid fa-plus" />
              </div>
              <span style={{ fontSize:18, fontWeight:900, color:'#fff' }}>Pharma<span style={{ color:'#22b3c1' }}>Find</span></span>
            </Link>
          </div>

          <div style={{ background:'rgba(255,255,255,.97)', borderRadius:28, padding:'40px 36px', boxShadow:'0 40px 100px rgba(0,0,0,.4)' }}>

            {/* Header */}
            <div style={{ textAlign:'center', marginBottom:28 }}>
              <div style={{ width:56, height:56, borderRadius:18, background:'linear-gradient(135deg,#22b3c1,#0e9eb5)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, color:'#fff', margin:'0 auto 14px', boxShadow:'0 8px 22px rgba(34,179,193,.4)' }}>
                <i className="fa-solid fa-house-medical" />
              </div>
              <h1 style={{ fontSize:22, fontWeight:900, color:'#0f172a', marginBottom:6 }}>Inscrire ma pharmacie</h1>
              <p style={{ color:'#64748b', fontSize:14 }}>Rejoignez le réseau PharmaFind</p>
            </div>

            {/* Progress */}
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:28 }}>
              {[
                { n:1, label:'Informations' },
                { n:2, label:'Localisation' },
              ].map((s, i) => (
                <div key={s.n} style={{ display:'flex', alignItems:'center', gap:8, flex:1 }}>
                  <div style={{ width:30, height:30, borderRadius:'50%', background:step>=s.n?'#22b3c1':'#e2e8f0', color:step>=s.n?'#fff':'#94a3b8', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, flexShrink:0, transition:'all .2s' }}>
                    {step>s.n ? <i className="fa-solid fa-check" style={{ fontSize:11 }} /> : s.n}
                  </div>
                  <span style={{ fontSize:12, fontWeight:600, color:step>=s.n?'#22b3c1':'#94a3b8' }}>{s.label}</span>
                  {i===0 && <div style={{ flex:1, height:2, background:step>1?'#22b3c1':'#e2e8f0', borderRadius:1, transition:'all .3s' }} />}
                </div>
              ))}
            </div>

            {/* Erreur */}
            {error && (
              <div style={{ background:'#fef2f2', border:'1.5px solid #fecaca', borderRadius:12, padding:'12px 14px', marginBottom:18, display:'flex', gap:9, alignItems:'flex-start' }}>
                <i className="fa-solid fa-circle-xmark" style={{ color:'#ef4444', fontSize:14, marginTop:1, flexShrink:0 }} />
                <span style={{ fontSize:13, color:'#dc2626', lineHeight:1.5 }}>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* ── ÉTAPE 1 : Informations ── */}
              {step === 1 && (
                <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
                  <div>
                    <label style={lbl}>Nom de la pharmacie *</label>
                    <div style={{ position:'relative' }}>
                      <i className="fa-solid fa-house-medical" style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:focused==='name'?'#22b3c1':'#cbd5e1', fontSize:13 }} />
                      <input type="text" value={form.name} onChange={e=>set('name',e.target.value)}
                        onFocus={()=>setFocused('name')} onBlur={()=>setFocused(null)}
                        placeholder="Pharmacie Centrale" style={inp('name')} />
                    </div>
                  </div>

                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                    <div>
                      <label style={lbl}>Téléphone *</label>
                      <div style={{ position:'relative' }}>
                        <i className="fa-solid fa-phone" style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:focused==='phone'?'#22b3c1':'#cbd5e1', fontSize:13 }} />
                        <input type="tel" value={form.phone} onChange={e=>set('phone',e.target.value)}
                          onFocus={()=>setFocused('phone')} onBlur={()=>setFocused(null)}
                          placeholder="+261 34 00 000 00" style={inp('phone')} />
                      </div>
                    </div>
                    <div>
                      <label style={lbl}>Ville</label>
                      <div style={{ position:'relative' }}>
                        <i className="fa-solid fa-city" style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:focused==='city'?'#22b3c1':'#cbd5e1', fontSize:13 }} />
                        <input type="text" value={form.city} onChange={e=>set('city',e.target.value)}
                          onFocus={()=>setFocused('city')} onBlur={()=>setFocused(null)}
                          placeholder="Antananarivo" style={inp('city')} />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label style={lbl}>Horaires d&apos;ouverture *</label>
                    <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8, marginBottom:10 }}>
                      {['08:00-20:00','07:00-22:00','24h/24','08:00-18:00','07:00-19:00'].map(h => (
                        <button key={h} type="button"
                          onClick={() => set('opening_hours', h)}
                          style={{ padding:'8px 4px', borderRadius:10, fontSize:12, fontWeight:600, fontFamily:'Poppins,sans-serif', cursor:'pointer', border:`1.5px solid ${form.opening_hours===h?'#22b3c1':'#e2e8f0'}`, background:form.opening_hours===h?'rgba(34,179,193,0.1)':'#f8fafc', color:form.opening_hours===h?'#22b3c1':'#475569', transition:'all .15s' }}>
                          {h}
                        </button>
                      ))}
                    </div>
                    <div style={{ position:'relative' }}>
                      <i className="fa-solid fa-clock" style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:focused==='opening_hours'?'#22b3c1':'#cbd5e1', fontSize:13 }} />
                      <input type="text" value={form.opening_hours} onChange={e=>set('opening_hours',e.target.value)}
                        onFocus={()=>setFocused('opening_hours')} onBlur={()=>setFocused(null)}
                        placeholder="Ex: 08:00-20:00 ou 24h/24" style={inp('opening_hours')} />
                    </div>
                  </div>

                  <button type="submit"
                    style={{ padding:'14px', borderRadius:14, background:'linear-gradient(135deg,#22b3c1,#1a9eb0)', color:'#fff', border:'none', cursor:'pointer', fontFamily:'Poppins,sans-serif', fontWeight:800, fontSize:15, display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginTop:4, boxShadow:'0 8px 20px rgba(34,179,193,.4)' }}>
                    Continuer — Localisation <i className="fa-solid fa-arrow-right" />
                  </button>
                </div>
              )}

              {/* ── ÉTAPE 2 : Localisation ── */}
              {step === 2 && (
                <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
                  <div style={{ background:'#f0f9ff', borderRadius:12, padding:'12px 14px', display:'flex', alignItems:'center', gap:10 }}>
                    <i className="fa-solid fa-circle-info" style={{ color:'#22b3c1', fontSize:14, flexShrink:0 }} />
                    <span style={{ fontSize:13, color:'#0369a1', lineHeight:1.5 }}>
                      Cliquez sur la carte pour placer votre pharmacie ou utilisez le GPS pour une position précise.
                    </span>
                  </div>

                  {/* Bouton GPS */}
                  <button type="button" onClick={getLocation} disabled={locating}
                    style={{ padding:'12px 16px', borderRadius:12, background:locating?'#f1f5f9':'linear-gradient(135deg,#22b3c1,#0e9eb5)', color:locating?'#94a3b8':'#fff', border:`1.5px solid ${locating?'#e2e8f0':'transparent'}`, cursor:locating?'not-allowed':'pointer', fontFamily:'Poppins,sans-serif', fontWeight:700, fontSize:14, display:'flex', alignItems:'center', justifyContent:'center', gap:9, boxShadow:locating?'none':'0 4px 14px rgba(34,179,193,.35)', transition:'all .2s' }}>
                    {locating
                      ? <><i className="fa-solid fa-spinner" style={{ animation:'spin 1s linear infinite' }} /> Localisation en cours...</>
                      : <><i className="fa-solid fa-location-crosshairs" /> Utiliser ma position GPS précise</>}
                  </button>

                  {/* Recherche d'adresse */}
                  <div>
                    <label style={lbl}>Adresse de la pharmacie</label>
                    <div style={{ display:'flex', gap:8 }}>
                      <div style={{ position:'relative', flex:1 }}>
                        <i className="fa-solid fa-map-marker-alt" style={{ position:'absolute', left:13, top:'50%', transform:'translateY(-50%)', color:focused==='address'?'#22b3c1':'#cbd5e1', fontSize:13 }} />
                        <input type="text" value={form.address} onChange={e=>set('address',e.target.value)}
                          onFocus={()=>setFocused('address')} onBlur={()=>setFocused(null)}
                          placeholder="Rue Ravoninahitriniarivo, Analakely" style={inp('address')} />
                      </div>
                      <button type="button" onClick={() => searchAddress(form.address)}
                        style={{ padding:'12px 16px', borderRadius:12, background:'#f0f9ff', color:'#22b3c1', border:'1.5px solid rgba(34,179,193,0.3)', cursor:'pointer', fontWeight:700, fontSize:13, fontFamily:'Poppins,sans-serif', whiteSpace:'nowrap' }}>
                        <i className="fa-solid fa-search" /> Chercher
                      </button>
                    </div>
                  </div>

                  {/* Carte Leaflet */}
                  <div>
                    <label style={{ ...lbl, marginBottom:10 }}>
                      Position sur la carte
                      <span style={{ marginLeft:8, fontSize:10, fontWeight:600, color:'#94a3b8', textTransform:'lowercase' }}>
                        (faites glisser le marqueur)
                      </span>
                    </label>
                    <div ref={mapRef} style={{ width:'100%', height:320, borderRadius:16, overflow:'hidden', border:'1.5px solid #e2e8f0', boxShadow:'0 4px 14px rgba(0,0,0,0.08)' }} />
                  </div>

                  {/* Coordonnées affichées */}
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                    <div style={{ background:'#f8fafc', borderRadius:11, padding:'10px 14px', border:'1px solid #e2e8f0' }}>
                      <div style={{ fontSize:10, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:3 }}>Latitude</div>
                      <div style={{ fontSize:14, fontWeight:700, color:'#0f172a', fontFamily:'monospace' }}>{form.latitude.toFixed(6)}</div>
                    </div>
                    <div style={{ background:'#f8fafc', borderRadius:11, padding:'10px 14px', border:'1px solid #e2e8f0' }}>
                      <div style={{ fontSize:10, fontWeight:700, color:'#94a3b8', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:3 }}>Longitude</div>
                      <div style={{ fontSize:14, fontWeight:700, color:'#0f172a', fontFamily:'monospace' }}>{form.longitude.toFixed(6)}</div>
                    </div>
                  </div>

                  <div style={{ display:'flex', gap:10, marginTop:4 }}>
                    <button type="button" onClick={() => { setStep(1); setError(''); }}
                      style={{ padding:'13px 18px', borderRadius:13, background:'#f1f5f9', color:'#475569', border:'none', cursor:'pointer', fontFamily:'Poppins,sans-serif', fontWeight:700, fontSize:14, display:'flex', alignItems:'center', gap:7 }}>
                      <i className="fa-solid fa-arrow-left" /> Retour
                    </button>
                    <button type="submit" disabled={loading}
                      style={{ flex:1, padding:'13px', borderRadius:13, background:loading?'#94a3b8':'linear-gradient(135deg,#22b3c1,#1a9eb0)', color:'#fff', border:'none', cursor:loading?'not-allowed':'pointer', fontFamily:'Poppins,sans-serif', fontWeight:800, fontSize:15, display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:'0 8px 20px rgba(34,179,193,.4)', transition:'all .2s' }}>
                      {loading
                        ? <><i className="fa-solid fa-spinner" style={{ animation:'spin 1s linear infinite' }} /> Inscription...</>
                        : <><i className="fa-solid fa-check" /> Inscrire ma pharmacie</>}
                    </button>
                  </div>
                </div>
              )}
            </form>

            <p style={{ textAlign:'center', color:'#64748b', fontSize:13, marginTop:20, paddingTop:16, borderTop:'1px solid #f1f5f9' }}>
              Déjà inscrit ?{' '}
              <Link href="/connexion" style={{ color:'#22b3c1', fontWeight:700, textDecoration:'none' }}>Se connecter</Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
