'use client';
import { useState, useEffect, useCallback } from 'react';
import { orders as ordersApi, Order, OrderStats } from '@/lib/api';
import { formatPrice, formatTime } from '@/lib/data';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';

const STATUS_CONFIG = {
  pending:   { label: 'En attente',       color: '#d97706', bg: '#fef3c7', icon: 'fa-clock',         next: 'confirmed', nextLabel: 'Confirmer',       nextColor: '#0891b2' },
  confirmed: { label: 'Confirmée',        color: '#0891b2', bg: '#e0f2fe', icon: 'fa-check',         next: 'ready',     nextLabel: 'Marquer prête',   nextColor: '#059669' },
  ready:     { label: 'Prête à retirer',  color: '#059669', bg: '#d1fae5', icon: 'fa-bag-shopping',  next: 'completed', nextLabel: 'Complétée',       nextColor: '#6b7280' },
  completed: { label: 'Complétée',        color: '#6b7280', bg: '#f3f4f6', icon: 'fa-circle-check',  next: null,        nextLabel: '',                nextColor: '' },
  cancelled: { label: 'Annulée',          color: '#ef4444', bg: '#fee2e2', icon: 'fa-xmark-circle',  next: null,        nextLabel: '',                nextColor: '' },
};

const FILTERS = ['all', 'pending', 'confirmed', 'ready', 'completed', 'cancelled'];
const FILTER_LABELS: Record<string, string> = { all: 'Toutes', pending: 'En attente', confirmed: 'Confirmées', ready: 'Prêtes', completed: 'Complétées', cancelled: 'Annulées' };

export default function PharmacistCommandesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [ordersList, setOrdersList] = useState<Order[]>([]);
  const [stats, setStats]           = useState<OrderStats | null>(null);
  const [filter, setFilter]         = useState('all');
  const [selected, setSelected]     = useState<Order | null>(null);
  const [loading, setLoading]       = useState(true);
  const [updating, setUpdating]     = useState(false);
  const [toast, setToast]           = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'pharmacy')) router.push('/connexion');
  }, [user, authLoading, router]);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const [res, st] = await Promise.all([
        ordersApi.pharmacyOrders(filter === 'all' ? undefined : filter),
        ordersApi.orderStats(),
      ]);
      setOrdersList(res.orders);
      setStats(st);
    } catch {}
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { if (user?.role === 'pharmacy') loadOrders(); }, [loadOrders, user]);

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleStatusChange = async (order: Order, newStatus: string) => {
    setUpdating(true);
    try {
      const updated = await ordersApi.updateOrderStatus(order.id, newStatus);
      setOrdersList(prev => prev.map(o => o.id === order.id ? updated : o));
      if (selected?.id === order.id) setSelected(updated);
      showToast(`Statut mis à jour : ${STATUS_CONFIG[newStatus as keyof typeof STATUS_CONFIG]?.label}`);
    } catch (e: any) { showToast(e.message || 'Erreur', 'err'); }
    finally { setUpdating(false); }
  };

  const handleCancelOrder = async (order: Order) => {
    if (!confirm('Annuler cette commande ?')) return;
    await handleStatusChange(order, 'cancelled');
  };

  const handleVerifyRx = async (order: Order) => {
    setUpdating(true);
    try {
      await ordersApi.verifyPrescription(order.id);
      const updated = { ...order, prescription: order.prescription ? { ...order.prescription, verified: true } : null };
      setOrdersList(prev => prev.map(o => o.id === order.id ? updated as Order : o));
      if (selected?.id === order.id) setSelected(updated as Order);
      showToast("Ordonnance vérifiée !");
    } catch (e: any) { showToast(e.message || 'Erreur', 'err'); }
    finally { setUpdating(false); }
  };

  if (authLoading || !user) return null;

  const filteredOrders = filter === 'all' ? ordersList : ordersList.filter(o => o.status === filter);

  return (
    <>
      <style>{`
        .ocard{transition:all .22s cubic-bezier(.16,1,.3,1);cursor:pointer}
        .ocard:hover{transform:translateY(-2px);box-shadow:0 12px 36px rgba(0,0,0,0.09)!important;border-color:#22b3c130!important}
        .ocard.active{border-color:#22b3c1!important;box-shadow:0 0 0 3px rgba(34,179,193,0.12)!important}
        .filter-tab{transition:all .18s;cursor:pointer;white-space:nowrap}
        .filter-tab:hover{background:#f0fdff!important;color:#22b3c1!important}
        .action-btn{transition:all .2s;cursor:pointer}
        .action-btn:hover{filter:brightness(1.1);transform:translateY(-1px)}
        @keyframes slide-in{from{opacity:0;transform:translateY(-16px)}to{opacity:1;transform:translateY(0)}}
        .toast{animation:slide-in .3s ease}
        @keyframes sk{0%{background-position:-200% center}100%{background-position:200% center}}
      `}</style>

      {toast && (
        <div className="toast" style={{ position: 'fixed', top: 24, right: 24, zIndex: 9999, padding: '12px 22px', borderRadius: 14, background: toast.type === 'ok' ? '#059669' : '#dc2626', color: '#fff', fontWeight: 700, fontSize: 14, boxShadow: '0 8px 28px rgba(0,0,0,0.2)' }}>
          <i className={`fa-solid ${toast.type === 'ok' ? 'fa-circle-check' : 'fa-circle-xmark'}`} style={{ marginRight: 8 }} />{toast.msg}
        </div>
      )}

      <main style={{ minHeight: '100vh', background: '#f8fafc', paddingTop: 24 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 28px 48px' }}>

          {/* Header */}
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.04em', marginBottom: 6 }}>
              <i className="fa-solid fa-list-check" style={{ color: '#22b3c1', marginRight: 12 }} />Commandes reçues
            </h1>
            <p style={{ color: '#64748b', fontSize: 14 }}>Gérez les commandes clients et vérifiez les ordonnances</p>
          </div>

          {/* Stats row */}
          {stats && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 14, marginBottom: 28 }}>
              {[
                { label: 'Total', val: stats.total,     color: '#22b3c1', icon: 'fa-layer-group' },
                { label: 'En attente', val: stats.pending,   color: '#d97706', icon: 'fa-clock' },
                { label: 'Confirmées', val: stats.confirmed, color: '#0891b2', icon: 'fa-check' },
                { label: 'Prêtes',    val: stats.ready,     color: '#059669', icon: 'fa-bag-shopping' },
                { label: 'Ordonnances', val: stats.rx_pending, color: '#ef4444', icon: 'fa-file-medical' },
              ].map(s => (
                <div key={s.label} style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 18, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: s.color + '12', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color: s.color }}>
                    <i className={`fa-solid ${s.icon}`} />
                  </div>
                  <div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.03em' }}>{s.val}</div>
                    <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Filter tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 24, overflowX: 'auto', paddingBottom: 4 }}>
            {FILTERS.map(f => (
              <button key={f} className="filter-tab" onClick={() => setFilter(f)}
                style={{ padding: '8px 18px', borderRadius: 50, border: `1.5px solid ${filter === f ? '#22b3c1' : '#e2e8f0'}`, background: filter === f ? '#22b3c1' : '#fff', color: filter === f ? '#fff' : '#64748b', fontWeight: 700, fontSize: 12.5, fontFamily: 'Poppins,sans-serif' }}>
                {FILTER_LABELS[f]}
                {f !== 'all' && stats && (stats as any)[f] > 0 && (
                  <span style={{ marginLeft: 7, background: filter === f ? 'rgba(255,255,255,0.3)' : '#f1f5f9', padding: '1px 7px', borderRadius: 50, fontSize: 11 }}>
                    {(stats as any)[f]}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Grid */}
          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))', gap: 18 }}>
              {[1,2,3,4].map(i => <div key={i} style={{ height: 170, borderRadius: 20, background: 'linear-gradient(90deg,#f1f5f9 25%,#e8edf2 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'sk 1.5s ease infinite' }} />)}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <i className="fa-solid fa-inbox" style={{ fontSize: 40, color: '#cbd5e1', marginBottom: 14, display: 'block' }} />
              <div style={{ fontWeight: 700, color: '#94a3b8', fontSize: 15 }}>Aucune commande {filter !== 'all' ? FILTER_LABELS[filter].toLowerCase() : ''}</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: selected ? 'minmax(0,1fr) 420px' : 'repeat(auto-fill,minmax(340px,1fr))', gap: 20, alignItems: 'start' }}>

              {/* Orders */}
              <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr' : 'repeat(auto-fill,minmax(340px,1fr))', gap: 16 }}>
                {filteredOrders.map(order => {
                  const cfg = STATUS_CONFIG[order.status];
                  const isActive = selected?.id === order.id;
                  return (
                    <div key={order.id} className={`ocard${isActive ? ' active' : ''}`}
                      onClick={() => setSelected(isActive ? null : order)}
                      style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 20, padding: '18px 20px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>

                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 42, height: 42, borderRadius: 13, background: cfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, color: cfg.color }}>
                            <i className={`fa-solid ${cfg.icon}`} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>CMD-{String(order.id).padStart(4, '0')}</div>
                            <div style={{ fontSize: 12, color: '#64748b', marginTop: 1 }}>
                              <i className="fa-solid fa-user" style={{ marginRight: 4, fontSize: 10 }} />{order.client_name}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 5 }}>
                          <span style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 10px', borderRadius: 50, background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>{formatTime(order.created_at)}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                        {order.items.slice(0, 3).map(item => (
                          <span key={item.id} style={{ fontSize: 11, color: '#475569', background: '#f8fafc', padding: '3px 9px', borderRadius: 50, border: '1px solid #f1f5f9', fontWeight: 600 }}>
                            {item.quantity}× {item.medicine_name}
                          </span>
                        ))}
                        {order.items.length > 3 && <span style={{ fontSize: 11, color: '#94a3b8' }}>+{order.items.length - 3}</span>}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {order.has_rx_medicine && !order.prescription && (
                            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#d97706', background: '#fef3c7', padding: '3px 9px', borderRadius: 50, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <i className="fa-solid fa-file-medical" style={{ fontSize: 9 }} />Ordonnance manquante
                            </span>
                          )}
                          {order.prescription && !order.prescription.verified && (
                            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#7c3aed', background: '#ede9fe', padding: '3px 9px', borderRadius: 50, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <i className="fa-solid fa-eye" style={{ fontSize: 9 }} />À vérifier
                            </span>
                          )}
                          {order.prescription?.verified && (
                            <span style={{ fontSize: 10.5, fontWeight: 700, color: '#059669', background: '#d1fae5', padding: '3px 9px', borderRadius: 50 }}>
                              <i className="fa-solid fa-shield-halved" style={{ marginRight: 3 }} />Vérifiée
                            </span>
                          )}
                        </div>
                        <strong style={{ fontSize: 14, color: '#0f172a' }}>{formatPrice(order.total_price)}</strong>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Detail panel */}
              {selected && (
                <div style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 24, overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.08)', position: 'sticky', top: 24 }}>
                  <div style={{ padding: '18px 22px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 15, color: '#0f172a' }}>CMD-{String(selected.id).padStart(4, '0')}</div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Client : {selected.client_name}</div>
                    </div>
                    <button onClick={() => setSelected(null)} style={{ width: 32, height: 32, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', fontSize: 14, color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <i className="fa-solid fa-xmark" />
                    </button>
                  </div>

                  <div style={{ padding: '20px 22px', maxHeight: '75vh', overflowY: 'auto' }}>
                    {/* Status badge */}
                    {(() => { const cfg = STATUS_CONFIG[selected.status]; return (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 15px', borderRadius: 13, background: cfg.bg, border: `1px solid ${cfg.color}22`, marginBottom: 18 }}>
                        <i className={`fa-solid ${cfg.icon}`} style={{ color: cfg.color, fontSize: 15 }} />
                        <span style={{ fontWeight: 800, color: cfg.color, fontSize: 13 }}>{cfg.label}</span>
                        <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto' }}>{formatTime(selected.updated_at)}</span>
                      </div>
                    );})()}

                    {/* Items */}
                    <div style={{ marginBottom: 18 }}>
                      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Médicaments commandés</div>
                      {selected.items.map(item => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid #f8fafc' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>{item.medicine_name}</div>
                            <div style={{ fontSize: 11.5, color: '#64748b' }}>{item.quantity} × {formatPrice(item.unit_price)}</div>
                          </div>
                          <strong style={{ color: '#0f172a', fontSize: 13 }}>{formatPrice(item.subtotal)}</strong>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '11px 0 0', fontWeight: 900, fontSize: 14.5 }}>
                        <span>Total</span><span style={{ color: '#22b3c1' }}>{formatPrice(selected.total_price)}</span>
                      </div>
                    </div>

                    {/* Prescription */}
                    {selected.has_rx_medicine && (
                      <div style={{ marginBottom: 18 }}>
                        <div style={{ fontSize: 10.5, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
                          <i className="fa-solid fa-file-medical" style={{ color: '#d97706', marginRight: 5 }} />Ordonnance
                        </div>
                        {!selected.prescription ? (
                          <div style={{ padding: '13px 15px', borderRadius: 13, background: '#fef3c7', border: '1px solid #fde68a', fontSize: 12.5, color: '#d97706', fontWeight: 600 }}>
                            <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 7 }} />Le client n&apos;a pas encore uploadé son ordonnance
                          </div>
                        ) : (
                          <div style={{ border: '1.5px solid #e2e8f0', borderRadius: 16, overflow: 'hidden' }}>
                            {selected.prescription.image_url && (
                              <a href={selected.prescription.image_url} target="_blank" rel="noreferrer">
                                <img src={selected.prescription.image_url} alt="Ordonnance" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', display: 'block', cursor: 'zoom-in' }} />
                              </a>
                            )}
                            <div style={{ padding: '12px 14px', background: selected.prescription.verified ? '#f0fdf4' : '#faf5ff' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                <i className={`fa-solid ${selected.prescription.verified ? 'fa-shield-halved' : 'fa-clock'}`}
                                  style={{ color: selected.prescription.verified ? '#059669' : '#7c3aed', fontSize: 13 }} />
                                <span style={{ fontWeight: 700, fontSize: 12, color: selected.prescription.verified ? '#059669' : '#7c3aed' }}>
                                  {selected.prescription.verified ? 'Ordonnance vérifiée' : 'En attente de vérification'}
                                </span>
                              </div>
                              {selected.prescription.note && (
                                <p style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>&quot;{selected.prescription.note}&quot;</p>
                              )}
                              {!selected.prescription.verified && (
                                <button onClick={() => handleVerifyRx(selected)} disabled={updating} className="action-btn"
                                  style={{ width: '100%', padding: '10px', borderRadius: 10, background: '#7c3aed', color: '#fff', border: 'none', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                                  {updating ? <i className="fa-solid fa-spinner fa-spin" /> : <i className="fa-solid fa-shield-halved" />}Valider l&apos;ordonnance
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Note */}
                    {selected.note && (
                      <div style={{ marginBottom: 18, padding: '11px 14px', borderRadius: 12, background: '#f8fafc', border: '1px solid #f1f5f9' }}>
                        <div style={{ fontSize: 10.5, fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>NOTE DU CLIENT</div>
                        <p style={{ fontSize: 13, color: '#475569' }}>{selected.note}</p>
                      </div>
                    )}

                    {/* Action buttons */}
                    {(() => {
                      const cfg = STATUS_CONFIG[selected.status];
                      if (!cfg.next) return null;
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <button onClick={() => handleStatusChange(selected, cfg.next!)} disabled={updating} className="action-btn"
                            style={{ padding: '12px', borderRadius: 12, background: cfg.nextColor, color: '#fff', border: 'none', fontWeight: 800, fontSize: 14, cursor: 'pointer', fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: `0 6px 18px ${cfg.nextColor}44` }}>
                            {updating ? <i className="fa-solid fa-spinner fa-spin" /> : <i className="fa-solid fa-arrow-right" />}{cfg.nextLabel}
                          </button>
                          {selected.status !== 'cancelled' && (
                            <button onClick={() => handleCancelOrder(selected)} disabled={updating} className="action-btn"
                              style={{ padding: '10px', borderRadius: 12, background: 'transparent', border: '1.5px solid #fca5a5', color: '#ef4444', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                              <i className="fa-solid fa-xmark" />Annuler la commande
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
