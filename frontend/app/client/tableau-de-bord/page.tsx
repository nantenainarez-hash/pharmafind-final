'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { orders as ordersApi } from '@/lib/api';
import { formatPrice, formatTime } from '@/lib/data';
import type { Order } from '@/lib/types';

const STATUS_CFG: Record<string, { label: string; color: string; bg: string; icon: string; step: number }> = {
  pending:   { label: 'En attente',   color: '#d97706', bg: '#fef9ec', icon: 'fa-clock',         step: 1 },
  confirmed: { label: 'Confirmée',    color: '#0891b2', bg: '#e0f7ff', icon: 'fa-thumbs-up',     step: 2 },
  ready:     { label: 'Prête',        color: '#059669', bg: '#ecfdf5', icon: 'fa-bag-shopping',  step: 3 },
  completed: { label: 'Complétée',    color: '#6366f1', bg: '#eef2ff', icon: 'fa-circle-check',  step: 4 },
  cancelled: { label: 'Annulée',      color: '#ef4444', bg: '#fef2f2', icon: 'fa-ban',           step: 0 },
};

const QUICK_LINKS = [
  { href: '/recherche',  icon: 'fa-magnifying-glass', label: 'Rechercher', desc: 'Trouver un médicament',   color: '#22b3c1' },
  { href: '/carte',      icon: 'fa-map-location-dot', label: 'Carte',      desc: 'Pharmacies autour de moi', color: '#6366f1' },
  { href: '/urgence',    icon: 'fa-triangle-exclamation', label: 'Urgence', desc: 'Garde de nuit',          color: '#ef4444' },
  { href: '/commandes',  icon: 'fa-list-check',        label: 'Commandes', desc: 'Toutes mes commandes',    color: '#059669' },
  { href: '/profil',     icon: 'fa-user-circle',       label: 'Mon profil', desc: 'Informations personnelles', color: '#f59e0b' },
];

export default function ClientDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [cancelId, setCancelId] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!authLoading && !user) router.push('/connexion');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) fetchOrders();
  }, [user]);

  const fetchOrders = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await ordersApi.myOrders();
      setOrders(list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
    } catch {
      setError('Impossible de charger vos commandes. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (orderId: number) => {
    setCancelling(true);
    try {
      await ordersApi.cancel(orderId);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'cancelled' as const } : o));
      if (detailOrder?.id === orderId) setDetailOrder(prev => prev ? { ...prev, status: 'cancelled' as const } : null);
      showToast('Commande annulée avec succès.');
    } catch (e: any) {
      showToast(e.message || 'Impossible d\'annuler la commande.', false);
    } finally {
      setCancelling(false);
      setCancelId(null);
    }
  };

  // ── Stats ──────────────────────────────────────────────────────────────────
  const total       = orders.length;
  const active      = orders.filter(o => ['pending', 'confirmed', 'ready'].includes(o.status)).length;
  const completed   = orders.filter(o => o.status === 'completed').length;
  const totalSpent  = orders.filter(o => o.status === 'completed').reduce((s, o) => s + Number(o.total_price), 0);

  const filtered = filterStatus === 'all' ? orders : orders.filter(o => o.status === filterStatus);
  const recent   = orders.filter(o => ['pending', 'confirmed', 'ready'].includes(o.status)).slice(0, 3);

  if (authLoading) return null;
  if (!user) return null;

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <>
      <main style={{ minHeight: '100vh', background: '#f0f4f8' }}>

        {/* ── Header Banner ──────────────────────────────────────────────────── */}
        <div style={{
          background: 'linear-gradient(135deg, #22b3c1 0%, #1a8f9c 60%, #157a85 100%)',
          padding: '40px 24px 80px',
          position: 'relative', overflow: 'hidden',
        }}>
          {/* Background decoration */}
          <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.07)' }} />
          <div style={{ position: 'absolute', bottom: -60, left: -30, width: 160, height: 160, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />

          <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 26, color: '#fff', flexShrink: 0,
                border: '2px solid rgba(255,255,255,0.35)',
              }}>
                <i className="fa-solid fa-user" />
              </div>
              <div>
                <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, margin: 0 }}>Bienvenue sur votre espace</p>
                <h1 style={{ color: '#fff', fontSize: 24, fontWeight: 800, margin: '2px 0 0', letterSpacing: '-0.5px' }}>
                  {user.first_name || user.username}
                  {user.last_name ? ` ${user.last_name}` : ''}
                </h1>
              </div>
              <Link href="/profil" style={{
                marginLeft: 'auto', padding: '10px 20px', borderRadius: 30,
                background: 'rgba(255,255,255,0.18)', color: '#fff',
                fontSize: 13, fontWeight: 600, textDecoration: 'none',
                border: '1px solid rgba(255,255,255,0.3)',
                display: 'flex', alignItems: 'center', gap: 7,
                transition: 'background 0.2s',
              }}>
                <i className="fa-solid fa-pen-to-square" style={{ fontSize: 11 }} />
                Modifier le profil
              </Link>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: 1100, margin: '-48px auto 0', padding: '0 24px 60px', position: 'relative', zIndex: 2 }}>

          {/* ── Stats Cards ─────────────────────────────────────────────────── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
            {[
              { icon: 'fa-receipt',      label: 'Total commandes',     value: total,                           color: '#22b3c1', bg: '#e0f7fa' },
              { icon: 'fa-hourglass-half', label: 'En cours',          value: active,                          color: '#d97706', bg: '#fef9ec' },
              { icon: 'fa-circle-check', label: 'Complétées',           value: completed,                       color: '#059669', bg: '#ecfdf5' },
              { icon: 'fa-coins',        label: 'Total dépensé',        value: `${formatPrice(totalSpent)} Ar`, color: '#6366f1', bg: '#eef2ff' },
            ].map((stat, i) => (
              <div key={i} style={{
                background: '#fff', borderRadius: 16, padding: '20px 22px',
                boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
                display: 'flex', alignItems: 'center', gap: 14,
              }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: stat.bg, color: stat.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20, flexShrink: 0,
                }}>
                  <i className={`fa-solid ${stat.icon}`} />
                </div>
                <div>
                  <p style={{ fontSize: 22, fontWeight: 800, color: '#1e293b', margin: 0 }}>{stat.value}</p>
                  <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>{stat.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24, alignItems: 'start' }}>

            {/* ── Left column ─────────────────────────────────────────────── */}
            <div>

              {/* Active orders */}
              {recent.length > 0 && (
                <div style={{ background: '#fff', borderRadius: 18, boxShadow: '0 2px 12px rgba(0,0,0,0.07)', padding: '24px', marginBottom: 24 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                    <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22b3c1', display: 'inline-block', animation: 'pulse 2s infinite' }} />
                      Commandes en cours
                    </h2>
                    <Link href="/commandes" style={{ fontSize: 12, color: '#22b3c1', textDecoration: 'none', fontWeight: 600 }}>Voir tout →</Link>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {recent.map(order => {
                      const cfg = STATUS_CFG[order.status] || STATUS_CFG.pending;
                      return (
                        <div key={order.id}
                          onClick={() => setDetailOrder(order)}
                          style={{
                            border: '1px solid #f1f5f9', borderRadius: 14, padding: '14px 16px',
                            display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer',
                            transition: 'border-color 0.2s, box-shadow 0.2s',
                          }}
                          onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = '#22b3c1'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 8px rgba(34,179,193,0.12)'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = '#f1f5f9'; (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'; }}
                        >
                          <div style={{ width: 42, height: 42, borderRadius: 12, background: cfg.bg, color: cfg.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                            <i className={`fa-solid ${cfg.icon}`} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', margin: 0 }}>
                              CMD-{String(order.id).padStart(4, '0')}
                            </p>
                            <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {order.pharmacy_name}
                            </p>
                          </div>
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 20, background: cfg.bg, color: cfg.color, fontSize: 11, fontWeight: 700 }}>
                              {cfg.label}
                            </span>
                            <p style={{ fontSize: 12, fontWeight: 700, color: '#1e293b', margin: '4px 0 0' }}>
                              {formatPrice(order.total_price)} Ar
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* All orders list */}
              <div style={{ background: '#fff', borderRadius: 18, boxShadow: '0 2px 12px rgba(0,0,0,0.07)', padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1e293b', margin: 0 }}>
                    <i className="fa-solid fa-clock-rotate-left" style={{ marginRight: 8, color: '#22b3c1' }} />
                    Historique des commandes
                  </h2>
                  {/* Filter tabs */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {[
                      { key: 'all', label: 'Toutes' },
                      { key: 'pending', label: 'En attente' },
                      { key: 'confirmed', label: 'Confirmées' },
                      { key: 'ready', label: 'Prêtes' },
                      { key: 'completed', label: 'Complétées' },
                      { key: 'cancelled', label: 'Annulées' },
                    ].map(f => (
                      <button key={f.key}
                        onClick={() => setFilterStatus(f.key)}
                        style={{
                          padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                          cursor: 'pointer', border: 'none',
                          background: filterStatus === f.key ? '#22b3c1' : '#f1f5f9',
                          color: filterStatus === f.key ? '#fff' : '#64748b',
                          transition: 'all 0.15s',
                        }}>
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {loading ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8' }}>
                    <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 24, marginBottom: 10, display: 'block' }} />
                    Chargement...
                  </div>
                ) : error ? (
                  <div style={{ textAlign: 'center', padding: '40px 0' }}>
                    <p style={{ color: '#ef4444', marginBottom: 12 }}>{error}</p>
                    <button onClick={fetchOrders} style={{ padding: '10px 24px', background: '#22b3c1', color: '#fff', border: 'none', borderRadius: 30, cursor: 'pointer', fontWeight: 600 }}>
                      Réessayer
                    </button>
                  </div>
                ) : filtered.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '48px 0', color: '#94a3b8' }}>
                    <i className="fa-solid fa-box-open" style={{ fontSize: 36, marginBottom: 12, display: 'block', opacity: 0.4 }} />
                    <p style={{ margin: 0, fontSize: 14 }}>Aucune commande trouvée</p>
                    <Link href="/recherche" style={{ display: 'inline-block', marginTop: 14, padding: '10px 24px', background: '#22b3c1', color: '#fff', borderRadius: 30, textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>
                      Rechercher un médicament
                    </Link>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {filtered.map(order => {
                      const cfg = STATUS_CFG[order.status] || STATUS_CFG.pending;
                      const canCancel = order.status === 'pending' || order.status === 'confirmed';
                      return (
                        <div key={order.id} style={{ border: '1px solid #f1f5f9', borderRadius: 14, overflow: 'hidden' }}>
                          <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
                            {/* Status icon */}
                            <div style={{ width: 40, height: 40, borderRadius: 12, background: cfg.bg, color: cfg.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>
                              <i className={`fa-solid ${cfg.icon}`} />
                            </div>
                            {/* Info */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 14, fontWeight: 700, color: '#1e293b' }}>
                                  CMD-{String(order.id).padStart(4, '0')}
                                </span>
                                <span style={{ padding: '2px 8px', borderRadius: 20, background: cfg.bg, color: cfg.color, fontSize: 11, fontWeight: 700 }}>
                                  {cfg.label}
                                </span>
                              </div>
                              <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                <i className="fa-solid fa-store" style={{ marginRight: 4 }} />
                                {order.pharmacy_name}
                                {order.pharmacy_address ? ` · ${order.pharmacy_address}` : ''}
                              </p>
                              <p style={{ margin: '2px 0 0', fontSize: 11, color: '#94a3b8' }}>
                                <i className="fa-solid fa-calendar" style={{ marginRight: 4 }} />
                                {formatTime(order.created_at)}
                              </p>
                            </div>
                            {/* Right */}
                            <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                              <span style={{ fontSize: 15, fontWeight: 800, color: '#1e293b' }}>
                                {formatPrice(order.total_price)} Ar
                              </span>
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  onClick={() => setDetailOrder(order)}
                                  style={{ padding: '5px 12px', background: '#f0f9fa', color: '#22b3c1', border: 'none', borderRadius: 20, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                                  Détails
                                </button>
                                {canCancel && (
                                  <button
                                    onClick={() => setCancelId(order.id)}
                                    style={{ padding: '5px 12px', background: '#fef2f2', color: '#ef4444', border: 'none', borderRadius: 20, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                                    Annuler
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                          {/* Items preview */}
                          {order.items && order.items.length > 0 && (
                            <div style={{ borderTop: '1px solid #f8fafc', padding: '8px 16px', background: '#f8fafc', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              {order.items.slice(0, 3).map((item, idx) => (
                                <span key={idx} style={{ fontSize: 11, color: '#64748b', background: '#fff', padding: '2px 8px', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                                  {item.quantity}× {item.medicine_name}
                                </span>
                              ))}
                              {order.items.length > 3 && (
                                <span style={{ fontSize: 11, color: '#94a3b8' }}>+{order.items.length - 3} autre(s)</span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* ── Right column ─────────────────────────────────────────────── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

              {/* Profile card */}
              <div style={{ background: '#fff', borderRadius: 18, boxShadow: '0 2px 12px rgba(0,0,0,0.07)', padding: '22px' }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className="fa-solid fa-circle-user" style={{ color: '#22b3c1' }} />
                  Mon profil
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {[
                    { icon: 'fa-user', label: 'Nom',     value: `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username },
                    { icon: 'fa-envelope', label: 'Email', value: user.email },
                    { icon: 'fa-phone',    label: 'Tél.',  value: (user as any).phone || '—' },
                  ].map((row, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 10, background: '#f0f9fa', color: '#22b3c1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0 }}>
                        <i className={`fa-solid ${row.icon}`} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: 10, color: '#94a3b8', margin: 0, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{row.label}</p>
                        <p style={{ fontSize: 13, color: '#1e293b', margin: 0, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Link href="/profil" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16, padding: '10px', background: '#f0f9fa', color: '#22b3c1', borderRadius: 12, textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>
                  <i className="fa-solid fa-pen-to-square" style={{ fontSize: 11 }} />
                  Modifier mon profil
                </Link>
              </div>

              {/* Quick links */}
              <div style={{ background: '#fff', borderRadius: 18, boxShadow: '0 2px 12px rgba(0,0,0,0.07)', padding: '22px' }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <i className="fa-solid fa-bolt" style={{ color: '#f59e0b' }} />
                  Accès rapide
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {QUICK_LINKS.map(lnk => (
                    <Link key={lnk.href} href={lnk.href} style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '10px 12px', borderRadius: 12,
                      background: '#f8fafc', textDecoration: 'none',
                      transition: 'background 0.15s',
                    }}
                      onMouseEnter={e => (e.currentTarget as HTMLAnchorElement).style.background = '#f0f9fa'}
                      onMouseLeave={e => (e.currentTarget as HTMLAnchorElement).style.background = '#f8fafc'}
                    >
                      <div style={{ width: 34, height: 34, borderRadius: 10, background: `${lnk.color}18`, color: lnk.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, flexShrink: 0 }}>
                        <i className={`fa-solid ${lnk.icon}`} />
                      </div>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 700, color: '#1e293b', margin: 0 }}>{lnk.label}</p>
                        <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>{lnk.desc}</p>
                      </div>
                      <i className="fa-solid fa-chevron-right" style={{ marginLeft: 'auto', fontSize: 10, color: '#cbd5e1' }} />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Tips */}
              <div style={{ background: 'linear-gradient(135deg, #22b3c1 0%, #1a8f9c 100%)', borderRadius: 18, padding: '20px 22px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: '#fff', flexShrink: 0 }}>
                    <i className="fa-solid fa-lightbulb" />
                  </div>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: '#fff', margin: '0 0 6px' }}>Astuce PharmaFind</p>
                    <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', margin: 0, lineHeight: 1.6 }}>
                      Utilisez la carte interactive pour trouver la pharmacie la plus proche disposant de votre médicament en stock.
                    </p>
                    <Link href="/carte" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 10, padding: '7px 14px', background: 'rgba(255,255,255,0.2)', color: '#fff', borderRadius: 20, textDecoration: 'none', fontSize: 12, fontWeight: 600, border: '1px solid rgba(255,255,255,0.3)' }}>
                      Voir la carte <i className="fa-solid fa-arrow-right" style={{ fontSize: 10 }} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── Order Detail Modal ─────────────────────────────────────────────── */}
      {detailOrder && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setDetailOrder(null)}>
          <div style={{ background: '#fff', borderRadius: 20, width: '100%', maxWidth: 520, maxHeight: '85vh', overflow: 'auto', boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}
            onClick={e => e.stopPropagation()}>
            {/* Modal header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#1e293b' }}>
                  CMD-{String(detailOrder.id).padStart(4, '0')}
                </h3>
                <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>{formatTime(detailOrder.created_at)}</p>
              </div>
              <button onClick={() => setDetailOrder(null)} style={{ width: 34, height: 34, borderRadius: '50%', background: '#f1f5f9', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color: '#64748b' }}>
                <i className="fa-solid fa-xmark" />
              </button>
            </div>

            {/* Modal body */}
            <div style={{ padding: '20px 24px' }}>
              {/* Status */}
              {(() => {
                const cfg = STATUS_CFG[detailOrder.status] || STATUS_CFG.pending;
                return (
                  <div style={{ background: cfg.bg, borderRadius: 14, padding: '14px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
                    <i className={`fa-solid ${cfg.icon}`} style={{ color: cfg.color, fontSize: 18 }} />
                    <div>
                      <p style={{ margin: 0, fontSize: 13, color: cfg.color, fontWeight: 700 }}>Statut : {cfg.label}</p>
                      {detailOrder.status === 'ready' && (
                        <p style={{ margin: '3px 0 0', fontSize: 12, color: '#059669' }}>Votre commande est prête à être retirée en pharmacie.</p>
                      )}
                      {detailOrder.status === 'pending' && (
                        <p style={{ margin: '3px 0 0', fontSize: 12, color: '#64748b' }}>En attente de confirmation par la pharmacie.</p>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Progress bar (excluding cancelled) */}
              {detailOrder.status !== 'cancelled' && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    {(['pending', 'confirmed', 'ready', 'completed'] as const).map((s, i) => {
                      const cfg = STATUS_CFG[s];
                      const current = STATUS_CFG[detailOrder.status]?.step ?? 0;
                      const active = i + 1 <= current;
                      return (
                        <div key={s} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                          <div style={{ width: 28, height: 28, borderRadius: '50%', background: active ? '#22b3c1' : '#f1f5f9', color: active ? '#fff' : '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, transition: 'background 0.3s' }}>
                            {active ? <i className="fa-solid fa-check" style={{ fontSize: 10 }} /> : i + 1}
                          </div>
                          <p style={{ fontSize: 9, color: active ? '#22b3c1' : '#94a3b8', margin: '4px 0 0', textAlign: 'center', fontWeight: active ? 700 : 400 }}>{cfg.label}</p>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ height: 4, background: '#f1f5f9', borderRadius: 4, position: 'relative' }}>
                    <div style={{ height: '100%', background: '#22b3c1', borderRadius: 4, width: `${Math.max(0, ((STATUS_CFG[detailOrder.status]?.step ?? 0) - 1) / 3) * 100}%`, transition: 'width 0.5s' }} />
                  </div>
                </div>
              )}

              {/* Pharmacy */}
              <div style={{ background: '#f8fafc', borderRadius: 12, padding: '12px 14px', marginBottom: 16 }}>
                <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Pharmacie</p>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', margin: 0 }}>{detailOrder.pharmacy_name}</p>
                {detailOrder.pharmacy_address && (
                  <p style={{ fontSize: 12, color: '#64748b', margin: '2px 0 0' }}>
                    <i className="fa-solid fa-location-dot" style={{ marginRight: 4 }} />
                    {detailOrder.pharmacy_address}
                  </p>
                )}
              </div>

              {/* Items */}
              <div style={{ marginBottom: 16 }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: '#64748b', margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Médicaments commandés</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {detailOrder.items.map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: '#f8fafc', borderRadius: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: '#e0f7fa', color: '#22b3c1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>
                          <i className="fa-solid fa-pills" />
                        </div>
                        <div>
                          <p style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', margin: 0 }}>{item.medicine_name}</p>
                          <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>Qté : {item.quantity} × {formatPrice(item.unit_price)} Ar</p>
                        </div>
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>
                        {formatPrice(item.quantity * item.unit_price)} Ar
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: '#f0f9fa', borderRadius: 12, marginBottom: 16 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#1e293b' }}>Total</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: '#22b3c1' }}>{formatPrice(detailOrder.total_price)} Ar</span>
              </div>

              {/* Note */}
              {detailOrder.note && (
                <div style={{ padding: '10px 14px', background: '#fffbeb', borderRadius: 10, border: '1px solid #fde68a', marginBottom: 16 }}>
                  <p style={{ fontSize: 11, color: '#92400e', margin: '0 0 3px', fontWeight: 700 }}>Note</p>
                  <p style={{ fontSize: 12, color: '#78350f', margin: 0 }}>{detailOrder.note}</p>
                </div>
              )}

              {/* Ordonnance */}
              {detailOrder.prescription_url && (
                <a href={detailOrder.prescription_url} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: '#f5f3ff', borderRadius: 10, color: '#6366f1', textDecoration: 'none', fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
                  <i className="fa-solid fa-file-medical" />
                  Voir l'ordonnance jointe
                </a>
              )}

              {/* Cancel button */}
              {(detailOrder.status === 'pending' || detailOrder.status === 'confirmed') && (
                <button
                  onClick={() => { setDetailOrder(null); setCancelId(detailOrder.id); }}
                  style={{ width: '100%', padding: '12px', background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca', borderRadius: 12, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                  <i className="fa-solid fa-ban" style={{ marginRight: 6 }} />
                  Annuler cette commande
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Cancel Confirm Modal ──────────────────────────────────────────── */}
      {cancelId !== null && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1001, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 20, padding: '28px 28px 24px', maxWidth: 380, width: '100%', boxShadow: '0 20px 50px rgba(0,0,0,0.2)', textAlign: 'center' }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#fef2f2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, margin: '0 auto 16px' }}>
              <i className="fa-solid fa-triangle-exclamation" />
            </div>
            <h3 style={{ fontSize: 18, fontWeight: 800, color: '#1e293b', margin: '0 0 8px' }}>Annuler la commande ?</h3>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 22px', lineHeight: 1.6 }}>
              Cette action est irréversible. La commande CMD-{String(cancelId).padStart(4, '0')} sera marquée comme annulée.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setCancelId(null)} style={{ flex: 1, padding: '12px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                Retour
              </button>
              <button
                onClick={() => handleCancel(cancelId)}
                disabled={cancelling}
                style={{ flex: 1, padding: '12px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: cancelling ? 'not-allowed' : 'pointer', opacity: cancelling ? 0.7 : 1 }}>
                {cancelling ? <i className="fa-solid fa-spinner fa-spin" /> : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ─────────────────────────────────────────────────────────── */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 2000,
          padding: '12px 20px', borderRadius: 14,
          background: toast.ok ? '#059669' : '#ef4444',
          color: '#fff', fontSize: 13, fontWeight: 600,
          boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          display: 'flex', alignItems: 'center', gap: 8,
          animation: 'slideIn 0.3s ease',
        }}>
          <i className={`fa-solid ${toast.ok ? 'fa-circle-check' : 'fa-circle-xmark'}`} />
          {toast.msg}
        </div>
      )}

      <style>{`
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }
        @keyframes slideIn { from { transform: translateY(20px); opacity:0; } to { transform: translateY(0); opacity:1; } }
        @media (max-width: 768px) {
          .dashboard-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </>
  );
}
