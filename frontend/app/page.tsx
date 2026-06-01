'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { pharmacies as pharmaciesApi, medicines as medicinesApi } from '@/lib/api';
import { isPharmacyOpen, formatDistance } from '@/lib/data';
import { Pharmacy } from '@/lib/types';

// ─── Animated counter ────────────────────────────────────────────────────────
function Counter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true;
        const step = target / 60;
        let cur = 0;
        const t = setInterval(() => {
          cur = Math.min(cur + step, target);
          setCount(Math.floor(cur));
          if (cur >= target) clearInterval(t);
        }, 16);
      }
    }, { threshold: 0.1 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [target]);
  return <span ref={ref}>{count.toLocaleString('fr-FR')}{suffix}</span>;
}

export default function HomePage() {
  const router = useRouter();
  const mapRef    = useRef<HTMLDivElement>(null);
  const mapObjRef = useRef<any>(null);
  const [query, setQuery]               = useState('');
  const [suggestions, setSuggestions]   = useState<string[]>([]);
  const [showSug, setShowSug]           = useState(false);
  const [userLat, setUserLat]           = useState<number | null>(null);
  const [userLng, setUserLng]           = useState<number | null>(null);
  const [pharmaciesList, setPharmaciesList] = useState<(Pharmacy & { distance?: number })[]>([]);
  const [stats, setStats]               = useState({ pharmacies: 0, medicines: 0, cities: 0 });
  const [locating, setLocating]         = useState(false);
  const [loadingPharm, setLoadingPharm] = useState(true);
  const [mounted, setMounted]           = useState(false);

  useEffect(() => { setMounted(true); }, []);

  // Init Leaflet map dans le hero
  useEffect(() => {
    const initMap = () => {
      setTimeout(() => {
        if (!mapRef.current || mapObjRef.current) return;
        const L = (window as any).L;
        if (!L) return;

        const map = L.map(mapRef.current, {
          center: [-18.9149, 47.5362],
          zoom: 13,
          zoomControl: false,
          scrollWheelZoom: false,
          dragging: true,
          attributionControl: false,
        });

        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
          maxZoom: 19,
        }).addTo(map);

        // Marqueurs pharmacies simulés sur Antananarivo
        const pts = [
          { lat:-18.9100, lng:47.5362, name:'Analakely' },
          { lat:-18.9050, lng:47.5310, name:'Antaninarenina' },
          { lat:-18.9200, lng:47.5280, name:'Isotry' },
          { lat:-18.9250, lng:47.5400, name:'67 Ha' },
          { lat:-18.9080, lng:47.5450, name:'Tsaralalàna' },
          { lat:-18.9300, lng:47.5350, name:'Mahamasina' },
          { lat:-18.9000, lng:47.5500, name:'Ambodivona' },
          { lat:-18.9180, lng:47.5480, name:'Andohalo' },
          { lat:-18.9320, lng:47.5250, name:'Ampefiloha' },
          { lat:-18.8980, lng:47.5420, name:'Faravohitra' },
        ];

        pts.forEach(pt => {
          const icon = L.divIcon({
            className: '',
            html: `<div style="position:relative;display:flex;flex-direction:column;align-items:center">
              <div style="width:14px;height:14px;border-radius:50%;background:#22b3c1;border:2.5px solid #fff;box-shadow:0 0 0 4px rgba(34,179,193,0.3),0 2px 8px rgba(0,0,0,0.4)"></div>
            </div>`,
            iconSize: [14, 14],
            iconAnchor: [7, 7],
          });
          const marker = L.marker([pt.lat, pt.lng], { icon });
          marker.bindTooltip(pt.name, { permanent: false, className: 'pharma-tip', direction: 'top', offset: [0, -10] });
          marker.addTo(map);
        });

        // Cercle de couverture
        L.circle([-18.9149, 47.5362], {
          radius: 4000,
          color: '#22b3c1',
          fillColor: '#22b3c1',
          fillOpacity: 0.05,
          weight: 1.5,
          opacity: 0.4,
        }).addTo(map);

        mapObjRef.current = map;
        setTimeout(() => map.invalidateSize(), 200);
      }, 100);
    };

    const loadLeaflet = () => {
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
        let n = 0;
        const t = setInterval(() => { n++; if ((window as any).L) { clearInterval(t); initMap(); } else if (n>50) clearInterval(t); }, 100);
      }
    };

    if ((window as any).L) initMap();
    else loadLeaflet();

    return () => { if (mapObjRef.current) { mapObjRef.current.remove(); mapObjRef.current = null; } };
  }, []);

  useEffect(() => {
    let isMounted = true; // Empêche les mises à jour d'état après le démontage du composant
  
    const loadFallback = async () => {
      try {
        const res = await pharmaciesApi.list();
        if (isMounted) {
          setPharmaciesList((res.results as Pharmacy[]).slice(0, 6));
        }
      } catch (error) {
        console.error('Erreur lors du chargement des pharmacies par défaut :', error);
      }
    };
  
    const load = async () => {
      try {
        const stats = await pharmaciesApi.stats();
        if (isMounted) {
          setStats(stats);
        }
      } catch (error) {
        console.error('Erreur lors du chargement des statistiques :', error);
      }
  
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const { latitude: lat, longitude: lng } = pos.coords;
            if (isMounted) {
              setUserLat(lat);
              setUserLng(lng);
            }
            try {
              const res = await pharmaciesApi.nearby(lat, lng, 10);
              if (isMounted) {
                setPharmaciesList((res.data as Pharmacy[]).slice(0, 6));
              }
            } catch (error) {
              console.error('Erreur lors du chargement des pharmacies à proximité :', error);
              await loadFallback();
            } finally {
              if (isMounted) {
                setLoadingPharm(false);
              }
            }
          },
          async (error) => {
            console.error('Erreur de géolocalisation :', error);
            await loadFallback();
            if (isMounted) {
              setLoadingPharm(false);
            }
          }
        );
      } else {
        console.warn('La géolocalisation n\'est pas prise en charge par ce navigateur.');
        await loadFallback();
        if (isMounted) {
          setLoadingPharm(false);
        }
      }
    };
  
    load();
  
    return () => {
      isMounted = false; // Nettoyage pour éviter les mises à jour d'état après le démontage
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const p = new URLSearchParams({ q: query });
    if (userLat) p.set('lat', String(userLat));
    if (userLng) p.set('lng', String(userLng));
    router.push('/recherche?' + p);
  };

  const onQueryChange = useCallback(async (val: string) => {
    setQuery(val);
    if (val.length >= 2) {
      try {
        const r = await medicinesApi.autocomplete(val);
        setSuggestions(r.slice(0, 6));
        setShowSug(r.length > 0);
      } catch { setShowSug(false); }
    } else setShowSug(false);
  }, []);

  const getLocation = () => {
    setLocating(true);
    navigator.geolocation?.getCurrentPosition(
      pos => { setUserLat(pos.coords.latitude); setUserLng(pos.coords.longitude); setLocating(false); },
      () => setLocating(false)
    );
  };

  const steps = [
    { n:'01', icon:'fa-magnifying-glass', title:'Recherchez',  desc:'Tapez le nom du médicament ou sa substance active', c:'#22b3c1' },
    { n:'02', icon:'fa-map-location-dot', title:'Localisez',   desc:'Visualisez les pharmacies proches avec stock dispo', c:'#2ec9d8' },
    { n:'03', icon:'fa-chart-simple',     title:'Comparez',    desc:'Comparez les prix et disponibilités en temps réel', c:'#f59e0b' },
    { n:'04', icon:'fa-route',            title:'Rendez-vous', desc:'Obtenez l\'itinéraire GPS vers la pharmacie choisie', c:'#10b981' },
  ];

  const services = [
    { icon:'fa-magnifying-glass-chart', title:'Recherche intelligente', desc:'Moteur optimisé pour trouver vos médicaments en secondes', c:'#22b3c1' },
    { icon:'fa-map-location-dot',       title:'Carte interactive',      desc:'Localisez les pharmacies avec leur stock en temps réel', c:'#2ec9d8' },
    { icon:'fa-clock',                  title:'Disponibilité 24/7',     desc:'Horaires d\'ouverture et pharmacies de garde', c:'#f59e0b' },
    { icon:'fa-chart-line',             title:'Comparaison des prix',   desc:'Trouvez la meilleure offre parmi nos partenaires', c:'#10b981' },
  ];

  return (
    <>
      <Navbar />
      <main style={{ overflowX:'hidden', background:'#fff' }}>

        {/* ── HERO ── */}
        <section style={{ position:'relative', minHeight:'100vh', display:'flex', alignItems:'center', overflow:'hidden' }}>
          {/* Background photo */}
          <div style={{ position:'absolute', inset:0, backgroundImage:"url('/Bienvenue.jpg')", backgroundSize:'cover', backgroundPosition:'center', backgroundRepeat:'no-repeat', zIndex:0 }} />
          {/* Dark overlay gradient — more opaque on left for readability */}
          <div style={{ position:'absolute', inset:0, background:'linear-gradient(90deg, rgba(5,15,30,0.88) 0%, rgba(5,15,30,0.72) 50%, rgba(5,15,30,0.45) 100%)', zIndex:1 }} />

          <div style={{ maxWidth:1300, margin:'0 auto', padding:'110px 32px 80px', width:'100%', position:'relative', zIndex:2 }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:64, alignItems:'center' }}>

              {/* LEFT — contenu texte + recherche */}
              <div>
                <div style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'7px 16px', borderRadius:30, background:'rgba(34,179,193,0.18)', border:'1px solid rgba(34,179,193,0.35)', marginBottom:24 }}>
                  <div style={{ width:7, height:7, borderRadius:'50%', background:'#22b3c1' }} />
                  <span style={{ fontSize:13, fontWeight:600, color:'#22b3c1' }}>Santé accessible à Madagascar</span>
                </div>

                <h1 style={{ fontSize:'clamp(2rem,3.5vw,3.2rem)', fontWeight:900, color:'#fff', lineHeight:1.15, marginBottom:18, letterSpacing:'-0.02em' }}>
                  Trouvez vos médicaments{' '}
                  <span style={{ background:'linear-gradient(135deg,#22b3c1,#f59e0b)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
                    à la pharmacie la plus proche
                  </span>
                </h1>

                <p style={{ fontSize:16, color:'rgba(255,255,255,0.7)', lineHeight:1.75, marginBottom:34, maxWidth:500 }}>
                  Vérifiez la disponibilité en temps réel, comparez les prix et économisez du temps.
                  Plus de <strong style={{ color:'#fff' }}>{stats.pharmacies || 0}+</strong> pharmacies partenaires.
                </p>

                {/* Barre de recherche */}
                <form onSubmit={handleSearch}>
                  <div style={{ display:'flex', gap:8, background:'rgba(255,255,255,0.1)', border:'1.5px solid rgba(255,255,255,0.2)', borderRadius:18, padding:8, backdropFilter:'blur(16px)', maxWidth:580 }}>
                    <div style={{ position:'relative', flex:1 }}>
                      <i className="fa-solid fa-pills" style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', color:'#22b3c1', fontSize:14 }} />
                      <input
                        type="text"
                        value={query}
                        onChange={e => onQueryChange(e.target.value)}
                        onFocus={() => query.length >= 2 && setShowSug(true)}
                        onBlur={() => setTimeout(() => setShowSug(false), 180)}
                        placeholder="Paracétamol, Amoxicilline..."
                        autoComplete="off"
                        style={{ width:'100%', padding:'13px 14px 13px 40px', background:'transparent', border:'none', outline:'none', color:'#fff', fontFamily:'Poppins,sans-serif', fontSize:15 }}
                      />
                      {showSug && suggestions.length > 0 && (
                        <div style={{ position:'absolute', top:'calc(100% + 10px)', left:0, right:0, zIndex:200, background:'rgba(10,20,40,0.97)', border:'1.5px solid rgba(255,255,255,0.12)', borderRadius:14, overflow:'hidden', boxShadow:'0 20px 50px rgba(0,0,0,0.5)', backdropFilter:'blur(12px)' }}>
                          {suggestions.map((s, i) => (
                            <div key={i} onMouseDown={() => { setQuery(s); setShowSug(false); }}
                              style={{ padding:'12px 16px', cursor:'pointer', fontSize:14, color:'rgba(255,255,255,0.8)', display:'flex', alignItems:'center', gap:10, borderBottom:'1px solid rgba(255,255,255,0.05)' }}
                              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(34,179,193,0.12)')}
                              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                              <i className="fa-solid fa-pills" style={{ color:'#22b3c1', fontSize:12 }} />
                              {s}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <button type="button" onClick={getLocation}
                      style={{ width:48, height:48, borderRadius:12, background:'rgba(34,179,193,0.2)', border:'1px solid rgba(34,179,193,0.4)', color:'#22b3c1', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0 }}>
                      <i className={locating ? 'fa-solid fa-spinner fa-spin' : userLat ? 'fa-solid fa-location-dot' : 'fa-solid fa-location-crosshairs'} />
                    </button>
                    <button type="submit"
                      style={{ padding:'0 22px', height:48, borderRadius:12, background:'linear-gradient(135deg,#22b3c1,#0e9eb5)', color:'#fff', border:'none', cursor:'pointer', fontFamily:'Poppins,sans-serif', fontWeight:700, fontSize:15, display:'flex', alignItems:'center', gap:8, flexShrink:0, boxShadow:'0 4px 20px rgba(34,179,193,0.45)' }}>
                      <i className="fa-solid fa-magnifying-glass" />
                      Rechercher
                    </button>
                  </div>
                </form>

                {/* Suggestions rapides */}
                <div style={{ display:'flex', gap:10, marginTop:20, flexWrap:'wrap' }}>
                  {['Paracétamol','Amoxicilline','Ibuprofène','Vitamines'].map(med => (
                    <button key={med} onClick={() => router.push('/recherche?q=' + encodeURIComponent(med))}
                      style={{ padding:'6px 14px', borderRadius:20, background:'rgba(255,255,255,0.08)', border:'1px solid rgba(255,255,255,0.15)', color:'rgba(255,255,255,0.65)', fontSize:13, cursor:'pointer', fontFamily:'Poppins,sans-serif' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background='rgba(34,179,193,0.2)'; (e.currentTarget as HTMLElement).style.color='#22b3c1'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background='rgba(255,255,255,0.08)'; (e.currentTarget as HTMLElement).style.color='rgba(255,255,255,0.65)'; }}>
                      {med}
                    </button>
                  ))}
                </div>

                {/* Stats inline */}
                <div style={{ display:'flex', gap:28, marginTop:36, flexWrap:'wrap' }}>
                  {[
                    { val:stats.pharmacies||0, suf:'+', lbl:'Pharmacies' },
                    { val:stats.medicines||0,  suf:'+', lbl:'Médicaments' },
                    { val:stats.cities||0,     suf:'',  lbl:'Villes couvertes' },
                  ].map((s, i) => (
                    <div key={i} style={{ borderLeft:i>0?'1px solid rgba(255,255,255,0.15)':'none', paddingLeft:i>0?28:0 }}>
                      <div style={{ fontSize:28, fontWeight:900, color:'#fff', lineHeight:1 }}>
                        {mounted ? <Counter target={s.val} suffix={s.suf} /> : `${s.val}${s.suf}`}
                      </div>
                      <div style={{ fontSize:12, color:'rgba(255,255,255,0.45)', marginTop:4 }}>{s.lbl}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* RIGHT — vraie carte Leaflet Antananarivo */}
              <div>
                <div style={{ background:'rgba(255,255,255,0.08)', backdropFilter:'blur(20px)', borderRadius:28, border:'1.5px solid rgba(255,255,255,0.18)', overflow:'hidden', boxShadow:'0 32px 80px rgba(0,0,0,0.5)' }}>

                  {/* Card header */}
                  <div style={{ background:'linear-gradient(135deg,#22b3c1,#0e9eb5)', padding:'16px 22px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                      <div style={{ width:34, height:34, borderRadius:10, background:'rgba(255,255,255,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:15, color:'#fff' }}>
                        <i className="fa-solid fa-map-location-dot" />
                      </div>
                      <div>
                        <div style={{ fontSize:14, fontWeight:800, color:'#fff' }}>Antananarivo</div>
                        <div style={{ fontSize:11, color:'rgba(255,255,255,0.75)' }}>Pharmacies en temps réel</div>
                      </div>
                    </div>
                    <div style={{ display:'flex', alignItems:'center', gap:6, background:'rgba(255,255,255,0.2)', padding:'5px 12px', borderRadius:20 }}>
                      <div style={{ width:7, height:7, borderRadius:'50%', background:'#4ade80' }} />
                      <span style={{ fontSize:11, fontWeight:700, color:'#fff' }}>{stats.pharmacies || 0}+ pharmacies</span>
                    </div>
                  </div>

                  {/* Vraie carte Leaflet */}
                  <div style={{ position:'relative' }}>
                    <div ref={mapRef} style={{ width:'100%', height:300 }} />
                    {/* Overlay léger pour le branding */}
                    <div style={{ position:'absolute', bottom:10, left:10, background:'rgba(9,20,34,0.85)', backdropFilter:'blur(8px)', borderRadius:10, padding:'7px 12px', border:'1px solid rgba(34,179,193,0.3)', zIndex:400 }}>
                      <div style={{ fontSize:10, color:'rgba(255,255,255,0.5)', marginBottom:2 }}>Couverture</div>
                      <div style={{ fontSize:12, fontWeight:700, color:'#22b3c1', display:'flex', alignItems:'center', gap:5 }}>
                        <i className="fa-solid fa-circle" style={{ fontSize:6 }} /> Antananarivo
                      </div>
                    </div>
                    {/* Lien vers carte complète */}
                    <Link href="/carte" style={{ position:'absolute', top:10, right:10, background:'rgba(34,179,193,0.9)', backdropFilter:'blur(8px)', borderRadius:10, padding:'7px 14px', border:'none', color:'#fff', fontSize:12, fontWeight:700, textDecoration:'none', display:'flex', alignItems:'center', gap:6, zIndex:400, boxShadow:'0 4px 14px rgba(34,179,193,0.4)' }}>
                      <i className="fa-solid fa-expand" /> Carte complète
                    </Link>
                  </div>

                  {/* Features liste */}
                  <div style={{ padding:'16px 20px', display:'flex', flexDirection:'column', gap:10 }}>
                    {[
                      { icon:'fa-circle-check', text:'Stocks vérifiés en temps réel',     c:'#10b981' },
                      { icon:'fa-shield-halved', text:'Pharmacies certifiées officielles', c:'#22b3c1' },
                      { icon:'fa-clock',         text:'Pharmacies de garde 24h/7j',        c:'#f59e0b' },
                      { icon:'fa-bag-shopping',  text:'Commande en ligne disponible',      c:'#7c3aed' },
                    ].map((f, i) => (
                      <div key={i} style={{ display:'flex', alignItems:'center', gap:11 }}>
                        <div style={{ width:28, height:28, borderRadius:8, background:`rgba(${f.c==='#10b981'?'16,185,129':f.c==='#22b3c1'?'34,179,193':f.c==='#f59e0b'?'245,158,11':'124,58,237'},0.15)`, display:'flex', alignItems:'center', justifyContent:'center', color:f.c, flexShrink:0, fontSize:11 }}>
                          <i className={`fa-solid ${f.icon}`} />
                        </div>
                        <span style={{ fontSize:12, color:'rgba(255,255,255,0.75)', fontWeight:500 }}>{f.text}</span>
                      </div>
                    ))}
                  </div>

                  {/* Footer card */}
                  <div style={{ padding:'0 20px 18px', display:'flex', gap:10 }}>
                    <Link href="/carte"
                      style={{ flex:1, padding:'10px', borderRadius:12, background:'rgba(34,179,193,0.15)', border:'1px solid rgba(34,179,193,0.3)', color:'#22b3c1', textDecoration:'none', fontWeight:700, fontSize:13, display:'flex', alignItems:'center', justifyContent:'center', gap:7 }}>
                      <i className="fa-solid fa-map" /> Carte interactive
                    </Link>
                    <Link href="/recherche"
                      style={{ flex:1, padding:'10px', borderRadius:12, background:'linear-gradient(135deg,#22b3c1,#0e9eb5)', color:'#fff', textDecoration:'none', fontWeight:700, fontSize:13, display:'flex', alignItems:'center', justifyContent:'center', gap:7, boxShadow:'0 4px 14px rgba(34,179,193,0.35)' }}>
                      <i className="fa-solid fa-magnifying-glass" /> Rechercher
                    </Link>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ── SERVICES ── */}
        <section style={{ padding:'96px 24px', background:'#fff' }}>
          <div style={{ maxWidth:1280, margin:'0 auto' }}>
            <div style={{ textAlign:'center', marginBottom:60 }}>
              <span style={{ fontSize:12, fontWeight:700, color:'#22b3c1', textTransform:'uppercase', letterSpacing:'0.12em', background:'rgba(34,179,193,0.1)', padding:'5px 14px', borderRadius:20, border:'1px solid rgba(34,179,193,0.2)', display:'inline-block', marginBottom:16 }}>Nos Services</span>
              <h2 style={{ fontSize:'clamp(1.8rem,3vw,2.4rem)', fontWeight:900, color:'#0f172a', marginBottom:14, letterSpacing:'-0.02em' }}>Pourquoi choisir PharmaFind ?</h2>
              <p style={{ color:'#64748b', fontSize:17, maxWidth:560, margin:'0 auto', lineHeight:1.7 }}>Une plateforme complète pour faciliter votre accès aux médicaments</p>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))', gap:24 }}>
              {services.map((s, i) => (
                <div key={i} style={{ background:'#f9fafb', borderRadius:22, padding:'32px 28px', border:'1.5px solid #f1f5f9', transition:'all 0.25s', cursor:'default' }}
                  onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = '0 20px 50px rgba(0,0,0,0.08)'; el.style.transform = 'translateY(-4px)'; el.style.borderColor = s.c + '44'; }}
                  onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = 'none'; el.style.transform = 'none'; el.style.borderColor = '#f1f5f9'; }}>
                  <div style={{ width:56, height:56, borderRadius:16, background:`${s.c}14`, display:'flex', alignItems:'center', justifyContent:'center', color:s.c, fontSize:22, marginBottom:20 }}>
                    <i className={`fa-solid ${s.icon}`} />
                  </div>
                  <h3 style={{ fontSize:17, fontWeight:800, color:'#0f172a', marginBottom:10 }}>{s.title}</h3>
                  <p style={{ color:'#64748b', fontSize:14, lineHeight:1.7 }}>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── COMMENT CA MARCHE ── */}
        <section style={{ padding:'96px 24px', background:'linear-gradient(135deg,#f0f9ff,#e0f7fa)' }}>
          <div style={{ maxWidth:1280, margin:'0 auto' }}>
            <div style={{ textAlign:'center', marginBottom:60 }}>
              <span style={{ fontSize:12, fontWeight:700, color:'#22b3c1', textTransform:'uppercase', letterSpacing:'0.12em', background:'rgba(34,179,193,0.1)', padding:'5px 14px', borderRadius:20, border:'1px solid rgba(34,179,193,0.2)', display:'inline-block', marginBottom:16 }}>Comment ça marche</span>
              <h2 style={{ fontSize:'clamp(1.8rem,3vw,2.4rem)', fontWeight:900, color:'#0f172a', marginBottom:14, letterSpacing:'-0.02em' }}>Trouvez vos médicaments en 4 étapes</h2>
              <p style={{ color:'#64748b', fontSize:17, maxWidth:500, margin:'0 auto' }}>Un processus simple pour ne plus jamais chercher en vain</p>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:24 }}>
              {steps.map((s, i) => (
                <div key={i} style={{ background:'#fff', borderRadius:22, padding:'32px 24px', textAlign:'center', border:'1.5px solid rgba(34,179,193,0.1)', position:'relative', overflow:'hidden' }}>
                  <div style={{ position:'absolute', top:-16, right:-16, fontSize:80, fontWeight:900, color:'#f0f9ff', lineHeight:1, userSelect:'none' }}>{s.n}</div>
                  <div style={{ width:60, height:60, borderRadius:18, background:`${s.c}14`, display:'flex', alignItems:'center', justifyContent:'center', color:s.c, fontSize:24, margin:'0 auto 20px' }}>
                    <i className={`fa-solid ${s.icon}`} />
                  </div>
                  <h3 style={{ fontSize:17, fontWeight:800, color:'#0f172a', marginBottom:10 }}>{s.title}</h3>
                  <p style={{ color:'#64748b', fontSize:14, lineHeight:1.7 }}>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── PHARMACIES PROCHES ── */}
        <section style={{ padding:'96px 24px', background:'#fff' }}>
          <div style={{ maxWidth:1280, margin:'0 auto' }}>
            <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:48, flexWrap:'wrap', gap:16 }}>
              <div>
                <div style={{ display:'inline-flex', alignItems:'center', gap:7, fontSize:12, fontWeight:700, color:'#22b3c1', textTransform:'uppercase', letterSpacing:'0.12em', background:'rgba(34,179,193,0.1)', padding:'5px 14px', borderRadius:20, border:'1px solid rgba(34,179,193,0.2)', marginBottom:14 }}>
                  <span style={{ width:7, height:7, borderRadius:'50%', background:'#22b3c1', display:'inline-block', animation:'blink 2s infinite' }} />
                  En temps réel
                </div>
                <h2 style={{ fontSize:'clamp(1.6rem,2.5vw,2.2rem)', fontWeight:900, color:'#0f172a', marginBottom:8, letterSpacing:'-0.02em' }}>Pharmacies à proximité</h2>
                <p style={{ color:'#64748b', fontSize:16 }}>Stocks mis à jour instantanément</p>
              </div>
              <Link href="/recherche" style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'11px 22px', borderRadius:12, border:'1.5px solid #e2e8f0', color:'#22b3c1', textDecoration:'none', fontWeight:700, fontSize:14, background:'#f0f9ff' }}>
                Voir toutes <i className="fa-solid fa-arrow-right" style={{ fontSize:12 }} />
              </Link>
            </div>

            {loadingPharm ? (
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:20 }}>
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} style={{ height:220, borderRadius:20, background:'linear-gradient(90deg,#f3f4f6 25%,#fff 50%,#f3f4f6 75%)', backgroundSize:'200% 100%', animation:'shimmer 1.5s infinite' }} />
                ))}
              </div>
            ) : (
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:20 }}>
                {pharmaciesList.map((p) => {
                  const open = isPharmacyOpen(p.opening_hours);
                  return (
                    <div key={p.id} style={{ background:'#fff', borderRadius:22, border:'1.5px solid #f1f5f9', overflow:'hidden', transition:'all 0.25s', boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}
                      onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = '0 16px 40px rgba(0,0,0,0.1)'; el.style.transform = 'translateY(-3px)'; el.style.borderColor = '#bae6fd'; }}
                      onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)'; el.style.transform = 'none'; el.style.borderColor = '#f1f5f9'; }}>
                      {/* Card header */}
                      <div style={{ background:'linear-gradient(135deg,rgba(34,179,193,0.08),rgba(46,201,216,0.04))', padding:'20px 22px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                        <div style={{ width:44, height:44, borderRadius:14, background:'rgba(34,179,193,0.12)', display:'flex', alignItems:'center', justifyContent:'center', color:'#22b3c1', fontSize:20 }}>
                          <i className="fa-solid fa-house-medical" />
                        </div>
                        <span style={{ fontSize:12, fontWeight:700, padding:'4px 12px', borderRadius:20, background:open?'#f0fdf4':'#fff7ed', color:open?'#15803d':'#f59e0b', border:`1px solid ${open?'#bbf7d0':'#fde68a'}`, display:'flex', alignItems:'center', gap:5 }}>
                          <i className="fa-solid fa-circle" style={{ fontSize:6 }} />
                          {open ? 'Ouvert' : 'Fermé'}
                        </span>
                      </div>
                      {/* Card body */}
                      <div style={{ padding:'16px 22px' }}>
                        <h3 style={{ fontSize:15, fontWeight:800, color:'#0f172a', marginBottom:6 }}>{p.name}</h3>
                        <p style={{ fontSize:13, color:'#64748b', marginBottom:12, display:'flex', alignItems:'center', gap:6 }}>
                          <i className="fa-solid fa-location-dot" style={{ color:'#22b3c1', fontSize:11 }} />
                          {p.address}
                        </p>
                        <div style={{ display:'flex', gap:12, fontSize:12, color:'#94a3b8' }}>
                          <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                            <i className="fa-solid fa-pills" style={{ fontSize:10 }} />
                            {p.total_products || 0} produits
                          </span>
                          {p.distance != null && (
                            <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                              <i className="fa-solid fa-route" style={{ fontSize:10 }} />
                              {formatDistance(p.distance)}
                            </span>
                          )}
                          <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                            <i className="fa-solid fa-clock" style={{ fontSize:10 }} />
                            {p.opening_hours}
                          </span>
                        </div>
                      </div>
                      {/* Card footer */}
                      <div style={{ padding:'12px 22px 18px', display:'flex', gap:8 }}>
                        <Link href={`/pharmacie/${p.id}`}
                          style={{ flex:1, padding:'9px', borderRadius:12, background:'rgba(34,179,193,0.08)', color:'#22b3c1', textDecoration:'none', fontSize:13, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center', gap:6, border:'1px solid rgba(34,179,193,0.2)' }}>
                          <i className="fa-solid fa-eye" style={{ fontSize:12 }} /> Voir les stocks
                        </Link>
                        {p.phone && (
                          <a href={`tel:${p.phone}`}
                            style={{ width:38, height:38, borderRadius:12, background:'#f9fafb', display:'flex', alignItems:'center', justifyContent:'center', color:'#64748b', textDecoration:'none', border:'1px solid #e2e8f0', fontSize:14 }}>
                            <i className="fa-solid fa-phone" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ── AVANTAGES ── */}
        <section style={{ padding:'96px 24px', background:'#f9fafb' }}>
          <div style={{ maxWidth:1280, margin:'0 auto' }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:64, alignItems:'center' }}>
              <div>
                <span style={{ fontSize:12, fontWeight:700, color:'#22b3c1', textTransform:'uppercase', letterSpacing:'0.12em', background:'rgba(34,179,193,0.1)', padding:'5px 14px', borderRadius:20, border:'1px solid rgba(34,179,193,0.2)', display:'inline-block', marginBottom:20 }}>Avantages exclusifs</span>
                <h2 style={{ fontSize:'clamp(1.8rem,2.5vw,2.2rem)', fontWeight:900, color:'#0f172a', marginBottom:16, letterSpacing:'-0.02em', lineHeight:1.2 }}>Une expérience santé optimisée</h2>
                <p style={{ color:'#64748b', fontSize:16, lineHeight:1.7, marginBottom:32 }}>Découvrez tous les bénéfices de notre plateforme pour votre quotidien</p>
                <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
                  {[
                    { icon:'fa-circle-check', text:'Stocks vérifiés et mis à jour en temps réel', c:'#22b3c1' },
                    { icon:'fa-tag',          text:'Prix compétitifs garantis par nos partenaires', c:'#10b981' },
                    { icon:'fa-shield-halved',text:'Pharmacies certifiées et agréées officiellement', c:'#7c3aed' },
                    { icon:'fa-headset',      text:'Service client réactif 7j/7', c:'#f59e0b' },
                  ].map((f, i) => (
                    <div key={i} style={{ display:'flex', alignItems:'center', gap:14 }}>
                      <div style={{ width:38, height:38, borderRadius:11, background:`rgba(${f.c === '#22b3c1' ? '34,179,193' : f.c === '#10b981' ? '16,185,129' : f.c === '#7c3aed' ? '124,58,237' : '245,158,11'},0.12)`, display:'flex', alignItems:'center', justifyContent:'center', color:f.c, flexShrink:0 }}>
                        <i className={`fa-solid ${f.icon}`} style={{ fontSize:15 }} />
                      </div>
                      <span style={{ fontSize:15, color:'#374151', fontWeight:500 }}>{f.text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16 }}>
                {[
                  { val:'100%', lbl:'Pharmacies vérifiées', icon:'fa-shield-halved', c:'#22b3c1', bg:'rgba(34,179,193,0.06)' },
                  { val:'24/7', lbl:'Service disponible',   icon:'fa-clock',         c:'#f59e0b', bg:'rgba(245,158,11,0.06)' },
                  { val:'15min',lbl:'Temps moyen recherche',icon:'fa-gauge-high',    c:'#10b981', bg:'rgba(16,185,129,0.06)' },
                  { val:'0 Ar', lbl:'Inscription gratuite', icon:'fa-gift',          c:'#7c3aed', bg:'rgba(124,58,237,0.06)' },
                ].map((s, i) => (
                  <div key={i} style={{ background:s.bg, borderRadius:20, padding:'28px 22px', border:`1.5px solid ${s.c}22`, textAlign:'center' }}>
                    <i className={`fa-solid ${s.icon}`} style={{ fontSize:28, color:s.c, marginBottom:12, display:'block' }} />
                    <div style={{ fontSize:28, fontWeight:900, color:'#0f172a', lineHeight:1, marginBottom:6 }}>{s.val}</div>
                    <div style={{ fontSize:12, color:'#64748b', fontWeight:500 }}>{s.lbl}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── CTA PHARMACIEN ── */}
        <section style={{ padding:'96px 24px', background:'linear-gradient(135deg,#091422,#0c2340)', position:'relative', overflow:'hidden' }}>
          <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:800, height:800, borderRadius:'50%', background:'radial-gradient(circle,rgba(34,179,193,0.1) 0%,transparent 60%)', pointerEvents:'none' }} />
          <div style={{ maxWidth:700, margin:'0 auto', textAlign:'center', position:'relative', zIndex:1 }}>
            <div style={{ width:72, height:72, borderRadius:24, background:'rgba(34,179,193,0.15)', border:'2px solid rgba(34,179,193,0.3)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:30, color:'#22b3c1', margin:'0 auto 24px' }}>
              <i className="fa-solid fa-hand-holding-heart" />
            </div>
            <h2 style={{ fontSize:'clamp(1.8rem,3vw,2.6rem)', fontWeight:900, color:'#fff', marginBottom:16, letterSpacing:'-0.02em' }}>Vous êtes pharmacien ?</h2>
            <p style={{ color:'rgba(255,255,255,0.65)', fontSize:17, lineHeight:1.7, marginBottom:36, maxWidth:520, margin:'0 auto 36px' }}>
              Rejoignez le premier réseau de pharmacies digitalisées à Madagascar.
              Augmentez votre visibilité et touchez plus de patients.
            </p>
            <div style={{ display:'flex', gap:16, justifyContent:'center', flexWrap:'wrap' }}>
              <Link href="/pharmacie/inscription"
                style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'15px 32px', borderRadius:14, background:'linear-gradient(135deg,#22b3c1,#0e9eb5)', color:'#fff', textDecoration:'none', fontWeight:700, fontSize:16, boxShadow:'0 8px 28px rgba(34,179,193,0.45)' }}>
                <i className="fa-solid fa-plus" /> Inscrire ma pharmacie
              </Link>
              <Link href="/connexion"
                style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'15px 32px', borderRadius:14, background:'rgba(255,255,255,0.08)', color:'#fff', textDecoration:'none', fontWeight:700, fontSize:16, border:'1.5px solid rgba(255,255,255,0.18)' }}>
                <i className="fa-solid fa-arrow-right-to-bracket" /> Se connecter
              </Link>
            </div>
            <p style={{ color:'rgba(255,255,255,0.35)', fontSize:13, marginTop:20, display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
              <i className="fa-solid fa-check-circle" style={{ color:'#22b3c1' }} />
              Inscription gratuite et sans engagement
            </p>
          </div>
        </section>

      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes shimmer { 0%{background-position:-200% center} 100%{background-position:200% center} }
        .pharma-tip { background:#091422!important; border:1px solid rgba(34,179,193,0.4)!important; color:#22b3c1!important; font-family:Poppins,sans-serif!important; font-size:12px!important; font-weight:700!important; border-radius:8px!important; padding:4px 10px!important; box-shadow:0 4px 14px rgba(0,0,0,0.3)!important; }
        .pharma-tip::before { display:none!important; }
        .leaflet-container { background:#0c1a2e!important; font-family:Poppins,sans-serif!important; }
        .leaflet-control-attribution { display:none!important; }
        @media (max-width: 768px) {
          .hero-grid-mobile { grid-template-columns: 1fr !important; }
          .features-grid-mobile { grid-template-columns: 1fr !important; }
        }
      ` }} />

      <Footer />
    </>
  );
}
