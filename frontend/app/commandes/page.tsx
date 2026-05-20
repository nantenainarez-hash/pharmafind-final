'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { orders as ordersApi, Order } from '@/lib/api';
import { formatPrice, formatTime } from '@/lib/data';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';

const STATUS_CONFIG = {
  pending:   { label: 'En attente',       color: '#f59e0b', bg: '#fef3c7', icon: 'fa-clock' },
  confirmed: { label: 'Confirmée',        color: '#0891b2', bg: '#e0f2fe', icon: 'fa-check' },
  ready:     { label: 'Prête à retirer',  color: '#059669', bg: '#d1fae5', icon: 'fa-bag-shopping' },
  completed: { label: 'Complétée',        color: '#6b7280', bg: '#f3f4f6', icon: 'fa-circle-check' },
  cancelled: { label: 'Annulée',          color: '#ef4444', bg: '#fee2e2', icon: 'fa-xmark-circle' },
};

export default function CommandesPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [ordersList, setOrdersList]   = useState<Order[]>([]);
  const [loading, setLoading]         = useState(true);
  const [selected, setSelected]       = useState<Order | null>(null);
  const [uploading, setUploading]     = useState(false);
  const [rxNote, setRxNote]           = useState('');
  const [rxFile, setRxFile]           = useState<File | null>(null);
  const [rxPreview, setRxPreview]     = useState<string | null>(null);
  const [toast, setToast]             = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!authLoading && !user) router.push('/connexion');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) ordersApi.myOrders().then(setOrdersList).catch(() => {}).finally(() => setLoading(false));
  }, [user]);

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleCancel = async (order: Order) => {
    if (!confirm(`Annuler la commande CMD-${String(order.id).padStart(4, '0')} ?`)) return;
    try {
      await ordersApi.cancelOrder(order.id);
      setOrdersList(prev => prev.map(o => o.id === order.id ? { ...o, status: 'cancelled', status_label: 'Annulée' } : o));
      if (selected?.id === order.id) setSelected(prev => prev ? { ...prev, status: 'cancelled', status_label: 'Annulée' } : null);
      showToast('Commande annulée.');
    } catch (e: any) { showToast(e.message || 'Erreur', 'err'); }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setRxFile(f);
    setRxPreview(URL.createObjectURL(f));
  };

  const handleUploadRx = async () => {
    if (!selected || !rxFile) return;
    setUploading(true);
    try {
      const rx = await ordersApi.uploadPrescription(selected.id, rxFile, rxNote);
      setSelected(prev => prev ? { ...prev, prescription: rx } : null);
      setOrdersList(prev => prev.map(o => o.id === selected.id ? { ...o, prescription: rx } : o));
      showToast('Ordonnance envoyée !');
      setRxFile(null); setRxPreview(null); setRxNote('');
    } catch (e: any) { showToast(e.message || 'Erreur upload', 'err'); }
    finally { setUploading(false); }
  };

  if (authLoading || !user) return null;

  return (
    <>
      <style>{`
        .ocard{transition:all .25s cubic-bezier(.16,1,.3,1)}
        .ocard:hover{transform:translateY(-3px);box-shadow:0 16px 48px rgba(0,0,0,0.1)!important;border-color:#22b3c130!important}
        .ocard.active{border-color:#22b3c1!important;box-shadow:0 0 0 3px rgba(34,179,193,0.12)!important}
        .cancel-btn{transition:all .2s}
        .cancel-btn:hover{background:#fee2e2!important;color:#dc2626!important;border-color:#fca5a5!important}
        .upload-zone{transition:all .2s;cursor:pointer}
        .upload-zone:hover{border-color:#22b3c1!important;background:#f0fdff!important}
        .upload-btn{transition:all .2s}
        .upload-btn:hover{background:#1a9eb0!important;transform:translateY(-1px);box-shadow:0 8px 20px rgba(34,179,193,0.4)!important}
        @keyframes slide-in{from{opacity:0;transform:translateY(-16px)}to{opacity:1;transform:translateY(0)}}
        .toast{animation:slide-in .3s ease}
      `}</style>

      <Navbar />

      {/* Toast */}
      {toast && (
        <div className="toast" style={{ position: 'fixed', top: 80, right: 24, zIndex: 9999, padding: '12px 22px', borderRadius: 14, background: toast.type === 'ok' ? '#059669' : '#dc2626', color: '#fff', fontWeight: 700, fontSize: 14, boxShadow: '0 8px 28px rgba(0,0,0,0.2)' }}>
          <i className={`fa-solid ${toast.type === 'ok' ? 'fa-circle-check' : 'fa-circle-xmark'}`} style={{ marginRight: 8 }} />{toast.msg}
        </div>
      )}

      <main style={{ minHeight: '100vh', background: '#f8fafc', paddingTop: 78 }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 28px' }}>

          {/* Header */}
          <div style={{ marginBottom: 36 }}>
            <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', letterSpacing: '-0.04em', marginBottom: 8 }}>
              <i className="fa-solid fa-bag-shopping" style={{ color: '#22b3c1', marginRight: 14, fontSize: 26 }} />Mes commandes
            </h1>
            <p style={{ color: '#64748b', fontSize: 14.5 }}>Suivez vos commandes et uploadez vos ordonnances</p>
          </div>

          {loading ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
              {[1,2,3].map(i => <div key={i} style={{ height: 160, borderRadius: 20, background: 'linear-gradient(90deg,#f1f5f9 25%,#e8edf2 50%,#f1f5f9 75%)', backgroundSize: '200% 100%', animation: 'sk 1.5s ease infinite' }} />)}
            </div>
          ) : ordersList.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 20px' }}>
              <div style={{ width: 80, height: 80, borderRadius: 24, background: '#e0f7fa', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: 32, color: '#22b3c1' }}>
                <i className="fa-solid fa-bag-shopping" />
              </div>
              <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginBottom: 10 }}>Aucune commande</h3>
              <p style={{ color: '#64748b', marginBottom: 24 }}>Recherchez des médicaments et passez votre première commande</p>
              <Link href="/recherche" style={{ padding: '12px 28px', borderRadius: 50, background: '#22b3c1', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
                <i className="fa-solid fa-magnifying-glass" style={{ marginRight: 8 }} />Rechercher
              </Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 420px' : '1fr', gap: 28, alignItems: 'start' }}>

              {/* Orders list */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {ordersList.map(order => {
                  const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
                  const isActive = selected?.id === order.id;
                  return (
                    <div key={order.id} className={`ocard${isActive ? ' active' : ''}`}
                      onClick={() => setSelected(isActive ? null : order)}
                      style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 20, padding: '20px 22px', cursor: 'pointer', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 44, height: 44, borderRadius: 14, background: cfg.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: cfg.color }}>
                            <i className={`fa-solid ${cfg.icon}`} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 15, color: '#0f172a' }}>CMD-{String(order.id).padStart(4, '0')}</div>
                            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{order.pharmacy_name}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 50, background: cfg.bg, color: cfg.color }}>
                            {cfg.label}
                          </span>
                          <span style={{ fontSize: 12, color: '#94a3b8' }}>{formatTime(order.created_at)}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {order.items.slice(0, 3).map(item => (
                            <span key={item.id} style={{ fontSize: 11.5, color: '#475569', background: '#f8fafc', padding: '4px 10px', borderRadius: 50, border: '1px solid #f1f5f9', fontWeight: 600 }}>
                              {item.quantity}× {item.medicine_name}
                            </span>
                          ))}
                          {order.items.length > 3 && (
                            <span style={{ fontSize: 11.5, color: '#94a3b8', padding: '4px 10px' }}>+{order.items.length - 3} autres</span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          {order.has_rx_medicine && !order.prescription && (
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#d97706', background: '#fef3c7', padding: '4px 10px', borderRadius: 50, display: 'flex', alignItems: 'center', gap: 5 }}>
                              <i className="fa-solid fa-file-medical" style={{ fontSize: 10 }} /> Ordonnance requise
                            </span>
                          )}
                          {order.prescription?.verified && (
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#059669', background: '#d1fae5', padding: '4px 10px', borderRadius: 50 }}>
                              <i className="fa-solid fa-shield-halved" style={{ marginRight: 4 }} /> Vérifiée
                            </span>
                          )}
                          <strong style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>{formatPrice(order.total_price)}</strong>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Detail panel */}
              {selected && (
                <div style={{ background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 24, overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.08)', position: 'sticky', top: 90 }}>
                  {/* Panel header */}
                  <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 16, color: '#0f172a' }}>CMD-{String(selected.id).padStart(4, '0')}</div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{selected.pharmacy_name}</div>
                    </div>
                    <button onClick={() => setSelected(null)} style={{ width: 32, height: 32, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc', cursor: 'pointer', fontSize: 14, color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <i className="fa-solid fa-xmark" />
                    </button>
                  </div>

                  <div style={{ padding: '20px 24px', maxHeight: '70vh', overflowY: 'auto' }}>
                    {/* Status */}
                    <div style={{ marginBottom: 20 }}>
                      {(() => { const cfg = STATUS_CONFIG[selected.status]; return (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderRadius: 14, background: cfg.bg, border: `1px solid ${cfg.color}20` }}>
                          <i className={`fa-solid ${cfg.icon}`} style={{ color: cfg.color, fontSize: 16 }} />
                          <div>
                            <div style={{ fontWeight: 800, color: cfg.color, fontSize: 13 }}>{cfg.label}</div>
                            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>Mis à jour {formatTime(selected.updated_at)}</div>
                          </div>
                        </div>
                      );})()}
                    </div>

                    {/* Items */}
                    <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Médicaments</div>
                      {selected.items.map(item => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #f8fafc' }}>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>{item.medicine_name}</div>
                            <div style={{ fontSize: 12, color: '#64748b' }}>Qté: {item.quantity} × {formatPrice(item.unit_price)}</div>
                          </div>
                          <strong style={{ color: '#0f172a', fontSize: 14 }}>{formatPrice(item.subtotal)}</strong>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 0', fontWeight: 900, fontSize: 15, color: '#0f172a' }}>
                        <span>Total</span><span style={{ color: '#22b3c1' }}>{formatPrice(selected.total_price)}</span>
                      </div>
                    </div>

                    {/* Note */}
                    {selected.note && (
                      <div style={{ marginBottom: 20, padding: '12px 14px', borderRadius: 12, background: '#f8fafc', border: '1px solid #f1f5f9' }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>NOTE</div>
                        <p style={{ fontSize: 13, color: '#475569' }}>{selected.note}</p>
                      </div>
                    )}

                    {/* Prescription section */}
                    {selected.has_rx_medicine && (
                      <div style={{ marginBottom: 20 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>
                          <i className="fa-solid fa-file-medical" style={{ color: '#d97706', marginRight: 6 }} />Ordonnance
                        </div>

                        {selected.prescription ? (
                          <div style={{ border: '1.5px solid #a7f3d0', borderRadius: 16, overflow: 'hidden' }}>
                            {selected.prescription.image_url && (
                              <img src={selected.prescription.image_url} alt="Ordonnance" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', display: 'block' }} />
                            )}
                            <div style={{ padding: '12px 14px', background: selected.prescription.verified ? '#f0fdf4' : '#fef9ec' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <i className={`fa-solid ${selected.prescription.verified ? 'fa-shield-halved' : 'fa-clock'}`}
                                  style={{ color: selected.prescription.verified ? '#059669' : '#d97706', fontSize: 13 }} />
                                <span style={{ fontWeight: 700, fontSize: 12.5, color: selected.prescription.verified ? '#059669' : '#d97706' }}>
                                  {selected.prescription.verified ? 'Ordonnance vérifiée par le pharmacien' : 'En attente de vérification'}
                                </span>
                              </div>
                              {selected.prescription.note && <p style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>{selected.prescription.note}</p>}
                            </div>
                            {/* Allow re-upload if not verified */}
                            {!selected.prescription.verified && (
                              <button onClick={() => { setRxFile(null); setRxPreview(null); setSelected(prev => prev ? { ...prev, prescription: null } : null); }}
                                style={{ width: '100%', padding: '10px', background: '#fef3c7', border: 'none', color: '#d97706', fontWeight: 700, fontSize: 12.5, cursor: 'pointer', fontFamily: 'Poppins,sans-serif' }}>
                                <i className="fa-solid fa-arrow-rotate-left" style={{ marginRight: 6 }} />Remplacer l&apos;ordonnance
                              </button>
                            )}
                          </div>
                        ) : selected.status !== 'cancelled' && selected.status !== 'completed' ? (
                          <div>
                            <p style={{ fontSize: 12.5, color: '#d97706', background: '#fef3c7', padding: '10px 14px', borderRadius: 12, marginBottom: 14, border: '1px solid #fde68a' }}>
                              <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: 6 }} />Ce médicament requiert une ordonnance. Uploadez-la pour confirmer votre commande.
                            </p>

                            {rxPreview && (
                              <div style={{ borderRadius: 12, overflow: 'hidden', marginBottom: 12, border: '1px solid #e2e8f0' }}>
                                <img src={rxPreview} alt="Preview" style={{ width: '100%', maxHeight: 160, objectFit: 'cover' }} />
                              </div>
                            )}

                            <div className="upload-zone" onClick={() => fileRef.current?.click()}
                              style={{ border: '2px dashed #cbd5e1', borderRadius: 14, padding: '20px', textAlign: 'center', background: '#f8fafc', marginBottom: 10 }}>
                              <i className="fa-solid fa-cloud-arrow-up" style={{ fontSize: 28, color: '#94a3b8', marginBottom: 8, display: 'block' }} />
                              <div style={{ fontWeight: 700, fontSize: 13, color: '#475569' }}>{rxFile ? rxFile.name : 'Cliquez pour choisir une image'}</div>
                              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>JPG, PNG, PDF — max 5 Mo</div>
                              <input ref={fileRef} type="file" accept="image/*,application/pdf" onChange={handleFileChange} style={{ display: 'none' }} />
                            </div>

                            <textarea placeholder="Note optionnelle pour le pharmacien..." value={rxNote} onChange={e => setRxNote(e.target.value)}
                              style={{ width: '100%', borderRadius: 12, border: '1.5px solid #e2e8f0', padding: '10px 14px', fontSize: 13, fontFamily: 'Poppins,sans-serif', resize: 'none', height: 70, outline: 'none', marginBottom: 10 }} />

                            <button onClick={handleUploadRx} disabled={!rxFile || uploading} className="upload-btn"
                              style={{ width: '100%', padding: '12px', borderRadius: 12, background: rxFile ? '#22b3c1' : '#e2e8f0', color: rxFile ? '#fff' : '#94a3b8', border: 'none', fontWeight: 800, fontSize: 14, cursor: rxFile ? 'pointer' : 'not-allowed', fontFamily: 'Poppins,sans-serif', boxShadow: rxFile ? '0 6px 18px rgba(34,179,193,0.35)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                              {uploading ? <><i className="fa-solid fa-spinner fa-spin" />Envoi...</> : <><i className="fa-solid fa-cloud-arrow-up" />Envoyer l&apos;ordonnance</>}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    )}

                    {/* Cancel */}
                    {(selected.status === 'pending' || selected.status === 'confirmed') && (
                      <button onClick={() => handleCancel(selected)} className="cancel-btn"
                        style={{ width: '100%', padding: '11px', borderRadius: 12, background: 'transparent', border: '1.5px solid #fca5a5', color: '#ef4444', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', fontFamily: 'Poppins,sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        <i className="fa-solid fa-xmark" />Annuler la commande
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
