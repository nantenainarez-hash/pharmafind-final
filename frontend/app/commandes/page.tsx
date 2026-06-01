'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/hooks/useAuth';
import { formatPrice } from '@/lib/data';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

type OrderItem = {
  id: number;
  medicine_id: number;
  medicine_name: string;
  quantity: number;
  unit_price: number;
  requires_prescription: boolean;
  pharmacy_id: number;
  pharmacy_name: string;
  pharmacy_address?: string;
  pharmacy_phone?: string;
};

type Order = {
  id: number;
  order_number: string;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  total_amount: number;
  notes: string;
  created_at: string;
  items: OrderItem[];
};

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  pending: { label: 'En attente', color: '#f59e0b', bg: '#fffbeb', icon: 'fa-clock' },
  confirmed: { label: 'Confirmée', color: '#22b3c1', bg: '#e0f7fa', icon: 'fa-check-circle' },
  preparing: { label: 'Préparation', color: '#3b82f6', bg: '#eff6ff', icon: 'fa-box' },
  ready: { label: 'Prête', color: '#8b5cf6', bg: '#f5f3ff', icon: 'fa-cube' },
  completed: { label: 'Terminée', color: '#10b981', bg: '#f0fdf4', icon: 'fa-circle-check' },
  cancelled: { label: 'Annulée', color: '#ef4444', bg: '#fef2f2', icon: 'fa-ban' },
};

export default function CommandesPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/connexion');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const getAuthToken = () => {
    // Essayer plusieurs endroits où le token pourrait être stocké
    const token = localStorage.getItem('token') || 
                  localStorage.getItem('access_token') || 
                  sessionStorage.getItem('token');
    return token;
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');
      
      const token = getAuthToken();
      
      if (!token) {
        console.error('Token non trouvé');
        setError('Session expirée. Veuillez vous reconnecter.');
        setLoading(false);
        return;
      }

      console.log('Fetching orders from:', `${API_URL}/orders/`);
      
      const response = await fetch(`${API_URL}/orders/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('Response status:', response.status);

      if (response.status === 401) {
        // Token expiré ou invalide
        localStorage.removeItem('token');
        localStorage.removeItem('access_token');
        router.push('/connexion');
        return;
      }

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('Orders data:', data);
      
      // Gérer différents formats de réponse
      let ordersList = [];
      if (Array.isArray(data)) {
        ordersList = data;
      } else if (data.results && Array.isArray(data.results)) {
        ordersList = data.results;
      } else if (data.data && Array.isArray(data.data)) {
        ordersList = data.data;
      } else {
        ordersList = [];
      }
      
      setOrders(ordersList);
    } catch (err: any) {
      console.error('Erreur fetchOrders:', err);
      setError(err.message || 'Impossible de charger vos commandes');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const cancelOrder = async (orderId: number) => {
    if (!confirm('Annuler cette commande ?')) return;
    
    try {
      const token = getAuthToken();
      if (!token) throw new Error('Non authentifié');

      const response = await fetch(`${API_URL}/orders/${orderId}/cancel/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Impossible d\'annuler la commande');
      }

      showToast('Commande annulée', 'ok');
      fetchOrders(); // Rafraîchir la liste
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de l\'annulation', 'err');
    }
  };

  const showToast = (msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const getStatus = (status: string) => STATUS_CONFIG[status] || STATUS_CONFIG.pending;

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('fr-FR', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } catch {
      return dateStr;
    }
  };

  if (authLoading || loading) {
    return (
      <>
        <Navbar />
        <div style={{ minHeight: '100vh', background: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingTop: 80 }}>
          <div style={{ textAlign: 'center' }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 40, color: '#22b3c1' }} />
            <p style={{ marginTop: 16, color: '#6b7280' }}>Chargement de vos commandes...</p>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (!user) return null;

  return (
    <>
      <Navbar />
      <div style={{ minHeight: '100vh', background: '#f9fafb', paddingTop: 80 }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', padding: '20px 24px 60px' }}>
          
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
            <div>
              <h1 style={{ fontSize: 28, fontWeight: 800, color: '#1f2937', marginBottom: 4 }}>Mes commandes</h1>
              <p style={{ color: '#6b7280', fontSize: 14 }}>Suivez l'état de vos commandes en temps réel</p>
            </div>
            <Link href="/recherche" style={{ padding: '10px 20px', borderRadius: 12, background: '#22b3c1', color: '#fff', textDecoration: 'none', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
              <i className="fa-solid fa-cart-shopping" /> Nouvelle commande
            </Link>
          </div>

          {/* Toast notification */}
          {toast && (
            <div style={{ 
              position: 'fixed', 
              top: 100, 
              right: 24, 
              zIndex: 1000, 
              background: toast.type === 'ok' ? '#10b981' : '#ef4444', 
              color: '#fff', 
              padding: '12px 20px', 
              borderRadius: 12, 
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: 10
            }}>
              <i className={`fa-solid ${toast.type === 'ok' ? 'fa-check-circle' : 'fa-exclamation-circle'}`} />
              {toast.msg}
            </div>
          )}

          {/* Error message */}
          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
              <i className="fa-solid fa-circle-exclamation" style={{ color: '#dc2626', fontSize: 20 }} />
              <div>
                <p style={{ fontWeight: 600, color: '#991b1b', margin: 0 }}>Erreur de chargement</p>
                <p style={{ fontSize: 13, color: '#7f1d1d', margin: '4px 0 0' }}>{error}</p>
              </div>
              <button onClick={fetchOrders} style={{ marginLeft: 'auto', padding: '6px 12px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                Réessayer
              </button>
            </div>
          )}

          {/* Liste des commandes */}
          {orders.length === 0 && !error && !loading ? (
            <div style={{ background: '#fff', borderRadius: 20, padding: '60px 20px', textAlign: 'center', border: '1px solid #e5e7eb' }}>
              <i className="fa-solid fa-receipt" style={{ fontSize: 56, color: '#d1d5db', marginBottom: 16 }} />
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#374151', marginBottom: 8 }}>Aucune commande</h3>
              <p style={{ color: '#6b7280', marginBottom: 24 }}>Vous n'avez pas encore passé de commande.</p>
              <Link href="/recherche" style={{ padding: '12px 28px', borderRadius: 12, background: 'linear-gradient(135deg, #22b3c1, #0e9eb5)', color: '#fff', textDecoration: 'none', fontWeight: 600 }}>
                <i className="fa-solid fa-search" style={{ marginRight: 8 }} /> Rechercher un médicament
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {orders.map(order => {
                const statusConfig = getStatus(order.status);
                return (
                  <div key={order.id} style={{ background: '#fff', borderRadius: 20, overflow: 'hidden', border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                    {/* Header commande */}
                    <div style={{ padding: '16px 20px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>Commande</div>
                        <div style={{ fontWeight: 700, fontSize: 15 }}>{order.order_number || `#${order.id}`}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>Date</div>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{formatDate(order.created_at)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>Total</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: '#22b3c1' }}>{formatPrice(order.total_amount)}</div>
                      </div>
                      <div>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 50, background: statusConfig.bg, color: statusConfig.color, fontSize: 12, fontWeight: 600 }}>
                          <i className={`fa-solid ${statusConfig.icon}`} /> {statusConfig.label}
                        </span>
                      </div>
                      <button onClick={() => setSelectedOrder(selectedOrder?.id === order.id ? null : order)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#22b3c1', padding: 8 }}>
                        <i className={`fa-solid fa-chevron-${selectedOrder?.id === order.id ? 'up' : 'down'}`} />
                      </button>
                    </div>

                    {/* Détails expansibles */}
                    {selectedOrder?.id === order.id && (
                      <div style={{ padding: '20px' }}>
                        {/* Pharmacie */}
                        {order.items[0] && (
                          <div style={{ marginBottom: 20, padding: 12, background: '#f0f9ff', borderRadius: 12 }}>
                            <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>🏪 Pharmacie</div>
                            <div style={{ fontWeight: 700 }}>{order.items[0].pharmacy_name}</div>
                            {order.items[0].pharmacy_address && (
                              <div style={{ fontSize: 13, color: '#6b7280' }}>📍 {order.items[0].pharmacy_address}</div>
                            )}
                            {order.items[0].pharmacy_phone && (
                              <div style={{ fontSize: 13, color: '#6b7280' }}>📞 {order.items[0].pharmacy_phone}</div>
                            )}
                          </div>
                        )}

                        {/* Articles */}
                        <div style={{ marginBottom: 20 }}>
                          <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>📦 Articles commandés</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {order.items.map((item, idx) => (
                              <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                                <div>
                                  <div style={{ fontWeight: 600 }}>{item.medicine_name}</div>
                                  <div style={{ fontSize: 12, color: '#6b7280' }}>Quantité: {item.quantity}</div>
                                  {item.requires_prescription && (
                                    <div style={{ fontSize: 11, color: '#f59e0b' }}>
                                      <i className="fa-solid fa-file-prescription" /> Ordonnance requise
                                    </div>
                                  )}
                                </div>
                                <div style={{ fontWeight: 700, color: '#22b3c1' }}>{formatPrice(item.unit_price * item.quantity)}</div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Note */}
                        {order.notes && (
                          <div style={{ marginBottom: 20, padding: 12, background: '#fef3c7', borderRadius: 12 }}>
                            <div style={{ fontSize: 12, color: '#92400e', marginBottom: 4 }}>📝 Note pour la pharmacie</div>
                            <div style={{ fontSize: 13, color: '#92400e' }}>{order.notes}</div>
                          </div>
                        )}

                        {/* Actions */}
                        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', borderTop: '1px solid #e5e7eb', paddingTop: 16 }}>
                          {order.status === 'pending' && (
                            <button onClick={() => cancelOrder(order.id)} style={{ padding: '8px 16px', borderRadius: 10, background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                              <i className="fa-solid fa-ban" /> Annuler la commande
                            </button>
                          )}
                          <Link href={`/suivi-commande/${order.id}`} style={{ padding: '8px 16px', borderRadius: 10, background: '#f3f4f6', color: '#374151', textDecoration: 'none', fontSize: 13, fontWeight: 500 }}>
                            <i className="fa-solid fa-truck" /> Suivre
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <Footer />
      
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </>
  );
}