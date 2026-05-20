'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

type Notif = {
  id: number;
  type: 'urgence' | 'stock' | 'avis' | 'systeme' | 'commande';
  titre: string;
  message: string;
  time: string;
  read: boolean;
  priority?: 'haute' | 'normale';
  meta?: string;
};

const MOCK_NOTIFS: Notif[] = [
  { id: 1, type: 'urgence', titre: 'Urgence déclarée à proximité', message: 'Jean Rakoto cherche de l\'Insuline Glargine en urgence critique — Analakely, 350m de votre pharmacie.', time: 'Il y a 3 min', read: false, priority: 'haute', meta: 'URG-7X2K9A' },
  { id: 2, type: 'urgence', titre: 'Urgence pédiatrique', message: 'Un enfant a besoin d\'Amoxicilline 250mg en suspension — quartier Tsaralalàna, 1.2km.', time: 'Il y a 18 min', read: false, priority: 'haute', meta: 'URG-3M8LQP' },
  { id: 3, type: 'stock', titre: 'Stock critique détecté', message: 'Le Paracétamol 500mg est en stock critique (2 unités restantes). Pensez à vous réapprovisionner.', time: 'Il y a 1h', read: false, priority: 'normale' },
  { id: 4, type: 'avis', titre: 'Nouvel avis client', message: 'Marie H. a laissé un avis 5 étoiles : "Service rapide et personnel très attentionné !"', time: 'Il y a 2h', read: true },
  { id: 5, type: 'stock', titre: 'Médicament épuisé', message: 'L\'Ibuprofène 400mg est épuisé. 4 patients l\'ont recherché aujourd\'hui dans votre zone.', time: 'Hier, 16h30', read: true, priority: 'normale' },
  { id: 6, type: 'systeme', titre: 'Profil vérifié ✓', message: 'Votre pharmacie a été certifiée par l\'équipe PharmaFind. Votre badge de confiance est maintenant visible.', time: 'Il y a 2 jours', read: true },
  { id: 7, type: 'commande', titre: 'Nouvelle réservation', message: 'Paul Ramananarivo a réservé 2 boîtes de Metformine 850mg pour aujourd\'hui à 15h00.', time: 'Il y a 3 jours', read: true },
  { id: 8, type: 'systeme', titre: 'Mise à jour disponible', message: 'PharmaFind v2.4 apporte la gestion des ordonnances en ligne et les statistiques avancées.', time: 'Il y a 5 jours', read: true },
];

const TYPE_META: Record<string, { icon: string; color: string; pale: string; label: string }> = {
  urgence:  { icon: 'fa-triangle-exclamation', color: '#dc2626', pale: '#fee2e2',           label: 'Urgence' },
  stock:    { icon: 'fa-boxes-stacked',        color: '#f59e0b',  pale: 'rgba(245,158,11,0.12)', label: 'Stock' },
  avis:     { icon: 'fa-star',                 color: '#ca8a04',  pale: '#fefce8',           label: 'Avis' },
  systeme:  { icon: 'fa-gear',                 color: '#22b3c1',   pale: '#e0f7fa',  label: 'Système' },
  commande: { icon: 'fa-bag-shopping',         color: '#7c3aed',  pale: '#f5f3ff',           label: 'Commande' },
};

export default function NotificationsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [notifs, setNotifs] = useState<Notif[]>(MOCK_NOTIFS);
  const [filter, setFilter] = useState<'tous' | 'urgence' | 'stock' | 'avis' | 'systeme' | 'commande'>('tous');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push('/connexion'); return; }
    if (user.role !== 'pharmacy') { router.push('/'); return; }
  }, [user, authLoading]);

  const markRead = (id: number) => setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  const markAllRead = () => setNotifs(prev => prev.map(n => ({ ...n, read: true })));
  const deleteNotif = (id: number) => setNotifs(prev => prev.filter(n => n.id !== id));
  const clearAll = () => setNotifs([]);

  const filtered = notifs
    .filter(n => filter === 'tous' || n.type === filter)
    .filter(n => !showUnreadOnly || !n.read);

  const unreadCount = notifs.filter(n => !n.read).length;

  return (
    <>
     
      <div style={{ paddingTop: 72, minHeight: '100vh', background: '#f9fafb' }}>

        {/* Header */}
        <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '22px 24px' }}>
          <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link href="/pharmacie/tableau-de-bord"
              style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#6b7280', fontSize: 13, fontWeight: 600, textDecoration: 'none', padding: '7px 12px', borderRadius: 9, background: '#f9fafb', border: '1.5px solid #f3f4f6' }}>
              <i className="fa-solid fa-arrow-left" style={{ fontSize: 11 }} /> Tableau de bord
            </Link>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 style={{ fontSize: 21, fontWeight: 800, color: '#1f2937', display: 'flex', alignItems: 'center', gap: 10 }}>
                <i className="fa-solid fa-bell" style={{ color: '#22b3c1' }} /> Notifications
                {unreadCount > 0 && (
                  <span style={{ background: '#dc2626', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20, minWidth: 22, textAlign: 'center' }}>{unreadCount}</span>
                )}
              </h1>
              <p style={{ color: '#6b7280', fontSize: 13 }}>{notifs.length} notification{notifs.length > 1 ? 's' : ''} au total</p>
            </div>
            {unreadCount > 0 && (
              <button onClick={markAllRead}
                style={{ padding: '8px 16px', borderRadius: 10, background: 'rgba(34,179,193,0.1)', color: '#22b3c1', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'Poppins, sans-serif', display: 'flex', alignItems: 'center', gap: 6 }}>
                <i className="fa-solid fa-check-double" /> Tout marquer lu
              </button>
            )}
          </div>
        </div>

        <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px' }}>

          {/* Urgences prioritaires */}
          {notifs.filter(n => n.type === 'urgence' && !n.read).length > 0 && (
            <div style={{ background: 'linear-gradient(135deg, #dc2626, #b91c1c)', borderRadius: 18, padding: '20px 24px', marginBottom: 24, position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle at 90% 50%, rgba(255,255,255,0.08) 0%, transparent 60%)', pointerEvents: 'none' }} />
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#fff' }}>
                    <i className="fa-solid fa-siren-on" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, color: '#fff', fontSize: 15 }}>
                      {notifs.filter(n => n.type === 'urgence' && !n.read).length} urgence(s) non traitée(s)
                    </div>
                    <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12 }}>Des patients dans votre zone ont besoin d'aide</div>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {notifs.filter(n => n.type === 'urgence' && !n.read).map(n => (
                    <div key={n.id} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 13, padding: '14px 16px', display: 'flex', alignItems: 'flex-start', gap: 12, backdropFilter: 'blur(10px)' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, color: '#fff', fontSize: 13, marginBottom: 3 }}>{n.titre}</div>
                        <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, lineHeight: 1.5 }}>{n.message}</div>
                        {n.meta && <div style={{ marginTop: 6, fontSize: 11, color: 'rgba(255,255,255,0.6)', fontFamily: 'monospace' }}>Ticket: {n.meta}</div>}
                      </div>
                      <div style={{ display: 'flex', gap: 7, flexShrink: 0 }}>
                        <button onClick={() => { markRead(n.id); setFilter('urgence'); }}
                          style={{ padding: '7px 13px', borderRadius: 9, background: '#fff', color: '#dc2626', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, fontFamily: 'Poppins, sans-serif' }}>
                          Traiter
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Filtres */}
          <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 16, padding: '14px 18px', marginBottom: 18, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {(['tous', 'urgence', 'stock', 'avis', 'commande', 'systeme'] as const).map(f => {
              const meta = f !== 'tous' ? TYPE_META[f] : null;
              const count = f === 'tous' ? notifs.length : notifs.filter(n => n.type === f).length;
              return (
                <button key={f} onClick={() => setFilter(f)}
                  style={{ padding: '7px 14px', borderRadius: 20, border: `1.5px solid ${filter === f ? (meta?.color || '#22b3c1') : '#f3f4f6'}`, background: filter === f ? (meta?.pale || 'rgba(34,179,193,0.1)') : 'transparent', color: filter === f ? (meta?.color || '#22b3c1') : '#6b7280', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'Poppins, sans-serif', display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.2s' }}>
                  {meta && <i className={`fa-solid ${meta.icon}`} style={{ fontSize: 10 }} />}
                  {f.charAt(0).toUpperCase() + f.slice(1)} <span style={{ opacity: 0.6 }}>({count})</span>
                </button>
              );
            })}
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 600, color: '#6b7280', cursor: 'pointer' }}>
                <div onClick={() => setShowUnreadOnly(p => !p)}
                  style={{ width: 36, height: 20, borderRadius: 10, background: showUnreadOnly ? '#22b3c1' : '#e5e7eb', position: 'relative', cursor: 'pointer', transition: 'background 0.2s' }}>
                  <div style={{ position: 'absolute', top: 3, left: showUnreadOnly ? 19 : 3, width: 14, height: 14, borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.15)' }} />
                </div>
                Non lues seulement
              </label>
            </div>
          </div>

          {/* Liste */}
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 24px', color: '#6b7280' }}>
              <i className="fa-solid fa-bell-slash" style={{ fontSize: 40, opacity: 0.2, display: 'block', marginBottom: 14 }} />
              <p style={{ fontWeight: 600 }}>Aucune notification{showUnreadOnly ? ' non lue' : ''}</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filtered.map(n => {
                const meta = TYPE_META[n.type];
                return (
                  <div key={n.id}
                    style={{ background: '#fff', border: `1.5px solid ${!n.read ? meta.color + '44' : '#f3f4f6'}`, borderRadius: 16, padding: '18px 20px', display: 'flex', alignItems: 'flex-start', gap: 14, transition: 'all 0.2s', opacity: n.read ? 0.8 : 1, position: 'relative', overflow: 'hidden' }}>
                    {!n.read && (
                      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: n.priority === 'haute' ? '#dc2626' : meta.color, borderRadius: '16px 0 0 16px' }} />
                    )}
                    <div style={{ width: 44, height: 44, borderRadius: 13, background: n.read ? '#f9fafb' : meta.pale, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: meta.color, flexShrink: 0 }}>
                      <i className={`fa-solid ${meta.icon}`} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, color: n.read ? '#374151' : '#1f2937', fontSize: 14 }}>{n.titre}</span>
                        {!n.read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: n.priority === 'haute' ? '#dc2626' : '#22b3c1', display: 'inline-block', flexShrink: 0 }} />}
                        {n.priority === 'haute' && !n.read && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: '#fee2e2', color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Prioritaire</span>
                        )}
                      </div>
                      <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.55, marginBottom: 8 }}>{n.message}</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 11, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <i className="fa-regular fa-clock" /> {n.time}
                        </span>
                        <span style={{ fontSize: 11, padding: '2px 9px', borderRadius: 20, background: meta.pale, color: meta.color, fontWeight: 600 }}>{meta.label}</span>
                        {n.meta && <span style={{ fontSize: 11, color: '#9ca3af', fontFamily: 'monospace' }}>{n.meta}</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      {!n.read && (
                        <button onClick={() => markRead(n.id)} title="Marquer comme lu"
                          style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(34,179,193,0.1)', color: '#22b3c1', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>
                          <i className="fa-solid fa-check" />
                        </button>
                      )}
                      <button onClick={() => deleteNotif(n.id)} title="Supprimer"
                        style={{ width: 32, height: 32, borderRadius: 9, background: '#f9fafb', color: '#9ca3af', border: '1.5px solid #f3f4f6', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>
                        <i className="fa-solid fa-xmark" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {notifs.length > 0 && (
            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <button onClick={clearAll}
                style={{ padding: '10px 20px', borderRadius: 11, background: 'transparent', border: '1.5px solid #e5e7eb', color: '#6b7280', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'Poppins, sans-serif', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <i className="fa-solid fa-trash" style={{ fontSize: 11 }} /> Effacer toutes les notifications
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
