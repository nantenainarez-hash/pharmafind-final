'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { orders as ordersApi } from '@/lib/api';

type Notif = {
  id: string;
  type: 'commande' | 'stock' | 'systeme';
  titre: string;
  message: string;
  time: string;
  read: boolean;
  priority?: 'haute' | 'normale';
  order_id?: number;
  order_status?: string;
};

const TYPE_META: Record<string, { icon: string; color: string; pale: string; label: string }> = {
  commande: { icon: 'fa-bag-shopping',   color: '#7c3aed', pale: '#f5f3ff',           label: 'Commande' },
  stock:    { icon: 'fa-boxes-stacked',  color: '#f59e0b', pale: 'rgba(245,158,11,0.12)', label: 'Stock' },
  systeme:  { icon: 'fa-gear',           color: '#22b3c1', pale: '#e0f7fa',           label: 'Système' },
};

const STATUS_LABELS: Record<string, string> = {
  pending:   'En attente de confirmation',
  confirmed: 'Confirmée',
  ready:     'Prête à retirer',
  completed: 'Complétée',
  cancelled: 'Annulée',
};

export default function NotificationsPage() {
  const router = useRouter();
  const [notifs, setNotifs]           = useState<Notif[]>([]);
  const [loading, setLoading]         = useState(true);
  const [filter, setFilter]           = useState('tous');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  // Charger les commandes et les convertir en notifications
  const loadNotifs = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('pharmafind_token');
      if (!token) { router.push('/connexion'); return; }

      const res = await ordersApi.pharmacyOrders();
      const orders = res.data || [];

      // Convertir commandes en notifications
      const orderNotifs: Notif[] = orders.map((o: any) => {
        const isPending   = o.status === 'pending';
        const isNew       = new Date(o.created_at) > new Date(Date.now() - 24 * 3600 * 1000);
        const hasRx       = o.has_prescription_medicine;

        let titre = '';
        let message = '';

        if (o.status === 'pending') {
          titre = `Nouvelle commande de ${o.client_name}`;
          message = `${o.items?.length || 0} médicament(s) — Total : ${Number(o.total_price).toLocaleString('fr-MG')} Ar${hasRx ? ' · Ordonnance jointe' : ''}`;
        } else if (o.status === 'confirmed') {
          titre = `Commande confirmée — ${o.client_name}`;
          message = `La commande #${o.id} est confirmée et en cours de préparation.`;
        } else if (o.status === 'ready') {
          titre = `Commande prête — ${o.client_name}`;
          message = `La commande #${o.id} est prête. Le client peut venir la récupérer.`;
        } else if (o.status === 'completed') {
          titre = `Commande complétée — ${o.client_name}`;
          message = `La commande #${o.id} a été retirée avec succès.`;
        } else if (o.status === 'cancelled') {
          titre = `Commande annulée — ${o.client_name}`;
          message = `La commande #${o.id} a été annulée.`;
        }

        return {
          id: `order-${o.id}`,
          type: 'commande' as const,
          titre,
          message,
          time: new Date(o.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
          read: !isPending && !isNew,
          priority: isPending ? 'haute' : 'normale',
          order_id: o.id,
          order_status: o.status,
        };
      });

      // Notif système si première connexion
      const sysNotifs: Notif[] = [];
      const stored = localStorage.getItem('pharma_notifs_read');
      const readIds = stored ? JSON.parse(stored) : [];

      setNotifs([...orderNotifs, ...sysNotifs].map(n => ({
        ...n,
        read: readIds.includes(n.id) ? true : n.read,
      })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadNotifs(); }, []);

  const markRead = (id: string) => {
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    const stored = localStorage.getItem('pharma_notifs_read');
    const readIds = stored ? JSON.parse(stored) : [];
    if (!readIds.includes(id)) {
      localStorage.setItem('pharma_notifs_read', JSON.stringify([...readIds, id]));
    }
  };

  const markAllRead = () => {
    setNotifs(prev => prev.map(n => ({ ...n, read: true })));
    const allIds = notifs.map(n => n.id);
    localStorage.setItem('pharma_notifs_read', JSON.stringify(allIds));
  };

  const deleteNotif = (id: string) => setNotifs(prev => prev.filter(n => n.id !== id));
  const clearAll = () => { setNotifs([]); localStorage.removeItem('pharma_notifs_read'); };

  const filtered = notifs
    .filter(n => filter === 'tous' || n.type === filter)
    .filter(n => !showUnreadOnly || !n.read);

  const unreadCount = notifs.filter(n => !n.read).length;
  const pendingOrders = notifs.filter(n => n.type === 'commande' && n.order_status === 'pending' && !n.read);

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb' }}>

      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '22px 24px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <Link href="/pharmacie/tableau-de-bord"
            style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#6b7280', fontSize: 13, fontWeight: 600, textDecoration: 'none', padding: '7px 12px', borderRadius: 9, background: '#f9fafb', border: '1.5px solid #f3f4f6' }}>
            <i className="fa-solid fa-arrow-left" style={{ fontSize: 11 }} /> Tableau de bord
          </Link>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: 21, fontWeight: 800, color: '#1f2937', display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
              <i className="fa-solid fa-bell" style={{ color: '#22b3c1' }} /> Notifications
              {unreadCount > 0 && (
                <span style={{ background: '#dc2626', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 20 }}>{unreadCount}</span>
              )}
            </h1>
            <p style={{ color: '#6b7280', fontSize: 13, margin: '4px 0 0' }}>{notifs.length} notification{notifs.length > 1 ? 's' : ''} au total</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={loadNotifs}
              style={{ padding: '8px 14px', borderRadius: 10, background: '#f9fafb', color: '#374151', border: '1.5px solid #e5e7eb', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', gap: 6 }}>
              <i className="fa-solid fa-rotate" /> Actualiser
            </button>
            {unreadCount > 0 && (
              <button onClick={markAllRead}
                style={{ padding: '8px 16px', borderRadius: 10, background: 'rgba(34,179,193,0.1)', color: '#22b3c1', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', gap: 6 }}>
                <i className="fa-solid fa-check-double" /> Tout marquer lu
              </button>
            )}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px' }}>

        {/* Commandes en attente — zone prioritaire */}
        {pendingOrders.length > 0 && (
          <div style={{ background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', borderRadius: 18, padding: '20px 24px', marginBottom: 24, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle at 90% 50%,rgba(255,255,255,0.08) 0%,transparent 60%)', pointerEvents: 'none' }} />
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#fff' }}>
                  <i className="fa-solid fa-bag-shopping" />
                </div>
                <div>
                  <div style={{ fontWeight: 800, color: '#fff', fontSize: 15 }}>
                    {pendingOrders.length} commande{pendingOrders.length > 1 ? 's' : ''} en attente
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12 }}>Ces clients attendent votre confirmation</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {pendingOrders.map(n => (
                  <div key={n.id} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 13, padding: '14px 16px', display: 'flex', alignItems: 'flex-start', gap: 12, backdropFilter: 'blur(10px)' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, color: '#fff', fontSize: 13, marginBottom: 3 }}>{n.titre}</div>
                      <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, lineHeight: 1.5 }}>{n.message}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 7, flexShrink: 0 }}>
                      <Link href="/pharmacie/commandes"
                        style={{ padding: '7px 13px', borderRadius: 9, background: '#fff', color: '#7c3aed', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 5 }}
                        onClick={() => markRead(n.id)}>
                        <i className="fa-solid fa-eye" /> Traiter
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Filtres */}
        <div style={{ background: '#fff', border: '1.5px solid #f3f4f6', borderRadius: 16, padding: '14px 18px', marginBottom: 18, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {['tous', 'commande', 'stock', 'systeme'].map(f => {
            const meta = f !== 'tous' ? TYPE_META[f] : null;
            const count = f === 'tous' ? notifs.length : notifs.filter(n => n.type === f).length;
            return (
              <button key={f} onClick={() => setFilter(f)}
                style={{ padding: '7px 14px', borderRadius: 20, border: `1.5px solid ${filter === f ? (meta?.color || '#22b3c1') : '#f3f4f6'}`, background: filter === f ? (meta?.pale || 'rgba(34,179,193,0.1)') : 'transparent', color: filter === f ? (meta?.color || '#22b3c1') : '#6b7280', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', gap: 6 }}>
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

        {/* Chargement */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 32, color: '#22b3c1', display: 'block', marginBottom: 14 }} />
            <p style={{ color: '#6b7280' }}>Chargement des notifications...</p>
          </div>
        )}

        {/* Liste */}
        {!loading && filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 24px', color: '#6b7280', background: '#fff', borderRadius: 18, border: '1.5px solid #f3f4f6' }}>
            <i className="fa-solid fa-bell-slash" style={{ fontSize: 40, opacity: 0.2, display: 'block', marginBottom: 14 }} />
            <p style={{ fontWeight: 600, marginBottom: 8 }}>Aucune notification{showUnreadOnly ? ' non lue' : ''}</p>
            {notifs.length === 0 && (
              <p style={{ fontSize: 13 }}>Les nouvelles commandes apparaîtront ici automatiquement.</p>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map(n => {
              const meta = TYPE_META[n.type];
              return (
                <div key={n.id}
                  style={{ background: '#fff', border: `1.5px solid ${!n.read ? meta.color + '44' : '#f3f4f6'}`, borderRadius: 16, padding: '18px 20px', display: 'flex', alignItems: 'flex-start', gap: 14, opacity: n.read ? 0.8 : 1, position: 'relative', overflow: 'hidden' }}>
                  {!n.read && (
                    <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: n.priority === 'haute' ? meta.color : meta.color, borderRadius: '16px 0 0 16px' }} />
                  )}
                  <div style={{ width: 44, height: 44, borderRadius: 13, background: n.read ? '#f9fafb' : meta.pale, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: meta.color, flexShrink: 0 }}>
                    <i className={`fa-solid ${meta.icon}`} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, color: n.read ? '#374151' : '#1f2937', fontSize: 14 }}>{n.titre}</span>
                      {!n.read && <span style={{ width: 7, height: 7, borderRadius: '50%', background: meta.color, display: 'inline-block' }} />}
                      {n.priority === 'haute' && !n.read && (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: meta.pale, color: meta.color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Prioritaire</span>
                      )}
                    </div>
                    <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.55, marginBottom: 8 }}>{n.message}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 11, color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <i className="fa-regular fa-clock" /> {n.time}
                      </span>
                      <span style={{ fontSize: 11, padding: '2px 9px', borderRadius: 20, background: meta.pale, color: meta.color, fontWeight: 600 }}>{meta.label}</span>
                      {n.order_status && (
                        <span style={{ fontSize: 11, padding: '2px 9px', borderRadius: 20, background: '#f9fafb', color: '#374151', fontWeight: 600, border: '1px solid #e5e7eb' }}>
                          {STATUS_LABELS[n.order_status] || n.order_status}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
                    {n.order_id && (
                      <Link href="/pharmacie/commandes"
                        style={{ padding: '6px 12px', borderRadius: 9, background: meta.pale, color: meta.color, textDecoration: 'none', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}
                        onClick={() => markRead(n.id)}>
                        <i className="fa-solid fa-eye" /> Voir
                      </Link>
                    )}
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

        {notifs.length > 0 && !loading && (
          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <button onClick={clearAll}
              style={{ padding: '10px 20px', borderRadius: 11, background: 'transparent', border: '1.5px solid #e5e7eb', color: '#6b7280', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'Poppins,sans-serif', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <i className="fa-solid fa-trash" style={{ fontSize: 11 }} /> Effacer toutes les notifications
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
