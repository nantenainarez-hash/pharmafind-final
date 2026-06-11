'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/hooks/useAuth';
import { orders as ordersApi, auth as authApi } from '@/lib/api';
import { formatPrice } from '@/lib/data';

type Order = {
  id: number;
  pharmacy_name: string;
  pharmacy_address: string;
  status: string;
  status_display: string;
  total_price: number;
  items: any[];
  has_prescription_medicine: boolean;
  created_at: string;
};

export default function ProfilPage() {
  const router = useRouter();
  const { user, loading: authLoading, refresh } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'orders'>('profile');
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/connexion');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      setForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: (user as any).phone || ''
      });
    }
  }, [user]);

  // ✅ CORRECTION ICI - Utiliser la bonne méthode
  useEffect(() => {
    if (activeTab === 'orders' && user) {
      fetchOrders();
    }
  }, [activeTab, user]);

  const fetchOrders = async () => {
    try {
      setOrdersLoading(true);
      
      // Essayer différentes méthodes possibles
      let response = null;
      
      // Méthode 1: list()
      if (typeof ordersApi.list === 'function') {
        response = await ordersApi.list();
      } 
      // Méthode 2: getUserOrders()
      else if (typeof (ordersApi as any).getUserOrders === 'function') {
        response = await (ordersApi as any).getUserOrders();
      }
      // Méthode 3: myOrders (si vous voulez l'ajouter)
      else if (typeof (ordersApi as any).myOrders === 'function') {
        response = await (ordersApi as any).myOrders();
      }
      
      // Extraire les commandes
      let ordersList = [];
      if (response && response.data) {
        ordersList = response.data;
      } else if (response && response.results) {
        ordersList = response.results;
      } else if (Array.isArray(response)) {
        ordersList = response;
      }
      
      setOrders(ordersList);
    } catch (error) {
      console.error('Erreur chargement commandes:', error);
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.updateMe(form);
      refresh(); // Rafraîchir les infos utilisateur
      showToast('Profil mis à jour avec succès');
    } catch (error) {
      showToast('Erreur lors de la mise à jour', false);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: 'En attente',
      confirmed: 'Confirmée',
      preparing: 'Préparation',
      ready: 'Prête',
      completed: 'Terminée',
      cancelled: 'Annulée',
    };
    return statusMap[status] || status;
  };

  const getStatusColor = (status: string) => {
    const colorMap: Record<string, string> = {
      pending: '#f59e0b',
      confirmed: '#22b3c1',
      preparing: '#3b82f6',
      ready: '#8b5cf6',
      completed: '#10b981',
      cancelled: '#ef4444',
    };
    return colorMap[status] || '#6b7280';
  };

  if (authLoading) {
    return (
      <>
        <Navbar />
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9fafb' }}>
          <div style={{ textAlign: 'center' }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 40, color: '#22b3c1' }} />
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
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#1f2937', marginBottom: 4 }}>Mon profil</h1>
            <p style={{ color: '#6b7280', fontSize: 14 }}>Gérez vos informations personnelles et suivez vos commandes</p>
          </div>

          {/* Toast */}
          {toast && (
            <div style={{
              position: 'fixed',
              top: 100,
              right: 24,
              zIndex: 1000,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              padding: '12px 20px',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
            }}>
              <i className={`fa-solid ${toast.ok ? 'fa-check-circle' : 'fa-exclamation-circle'}`} />
              {toast.msg}
            </div>
          )}

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 24, borderBottom: '1px solid #e5e7eb' }}>
            <button
              onClick={() => setActiveTab('profile')}
              style={{
                padding: '12px 20px',
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'profile' ? '3px solid #22b3c1' : '3px solid transparent',
                cursor: 'pointer',
                fontWeight: activeTab === 'profile' ? 700 : 500,
                color: activeTab === 'profile' ? '#22b3c1' : '#6b7280',
                fontSize: 14,
                transition: 'all 0.2s'
              }}>
              <i className="fa-solid fa-user" style={{ marginRight: 8 }} /> Informations
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              style={{
                padding: '12px 20px',
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'orders' ? '3px solid #22b3c1' : '3px solid transparent',
                cursor: 'pointer',
                fontWeight: activeTab === 'orders' ? 700 : 500,
                color: activeTab === 'orders' ? '#22b3c1' : '#6b7280',
                fontSize: 14,
                transition: 'all 0.2s'
              }}>
              <i className="fa-solid fa-receipt" style={{ marginRight: 8 }} /> Mes commandes
            </button>
          </div>

          {/* Onglet Profil */}
          {activeTab === 'profile' && (
            <div style={{ background: '#fff', borderRadius: 20, padding: '28px 32px', border: '1px solid #e5e7eb' }}>
              <form onSubmit={handleSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
                      Prénom
                    </label>
                    <input
                      type="text"
                      value={form.first_name}
                      onChange={e => setForm({ ...form, first_name: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
                      Nom
                    </label>
                    <input
                      type="text"
                      value={form.last_name}
                      onChange={e => setForm({ ...form, last_name: e.target.value })}
                      style={styles.input}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    style={styles.input}
                  />
                </div>

                <div style={{ marginBottom: 28 }}>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    placeholder="+261 XX XXX XX"
                    style={styles.input}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    width: '100%',
                    padding: '14px',
                    borderRadius: 12,
                    background: loading ? '#e5e7eb' : 'linear-gradient(135deg, #22b3c1, #0e9eb5)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontSize: 14
                  }}>
                  {loading ? <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: 8 }} /> : <i className="fa-solid fa-save" style={{ marginRight: 8 }} />}
                  {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
                </button>
              </form>
            </div>
          )}

          {/* Onglet Commandes */}
          {activeTab === 'orders' && (
            <div>
              {ordersLoading ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 20 }}>
                  <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 32, color: '#22b3c1' }} />
                  <p style={{ marginTop: 12, color: '#6b7280' }}>Chargement des commandes...</p>
                </div>
              ) : orders.length === 0 ? (
                <div style={{ background: '#fff', borderRadius: 20, padding: '60px 20px', textAlign: 'center', border: '1px solid #e5e7eb' }}>
                  <i className="fa-solid fa-receipt" style={{ fontSize: 56, color: '#d1d5db', marginBottom: 16 }} />
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: '#374151', marginBottom: 8 }}>Aucune commande</h3>
                  <p style={{ color: '#6b7280', marginBottom: 24 }}>Vous n'avez pas encore passé de commande.</p>
                  <Link href="/recherche" style={{ padding: '12px 28px', borderRadius: 12, background: 'linear-gradient(135deg, #22b3c1, #0e9eb5)', color: '#fff', textDecoration: 'none', fontWeight: 600 }}>
                    <i className="fa-solid fa-search" style={{ marginRight: 8 }} /> Rechercher un médicament
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {orders.map(order => (
                    <div key={order.id} style={{ background: '#fff', borderRadius: 16, padding: '20px', border: '1px solid #e5e7eb' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>Commande</div>
                          <div style={{ fontWeight: 700, fontSize: 16 }}>Commande #{order.id}</div>
                          <div style={{ fontSize: 13, color: '#22b3c1', marginTop:2 }}>{order.pharmacy_name}</div>
                          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>{formatDate(order.created_at)}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>Total</div>
                          <div style={{ fontSize: 20, fontWeight: 800, color: '#22b3c1' }}>{formatPrice(order.total_price)}</div>
                        </div>
                        <div>
                          <span style={{
                            display: 'inline-block',
                            padding: '4px 12px',
                            borderRadius: 50,
                            background: `${getStatusColor(order.status)}15`,
                            color: getStatusColor(order.status),
                            fontSize: 12,
                            fontWeight: 600
                          }}>
                          {order.status_display || getStatusLabel(order.status)}
                          </span>
                        </div>
                        <Link href="/commande"
                          style={{
                            padding: '8px 16px',
                            borderRadius: 10,
                            background: '#f3f4f6',
                            color: '#374151',
                            textDecoration: 'none',
                            fontSize: 13,
                            fontWeight: 500,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6
                          }}>
                          <i className="fa-solid fa-eye" /> Détails
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}

const styles = {
  input: {
    width: '100%',
    padding: '12px 14px',
    borderRadius: 12,
    border: '1.5px solid #e5e7eb',
    fontSize: 14,
    fontFamily: 'Poppins, sans-serif',
    outline: 'none',
    transition: 'all 0.2s',
    background: '#fff',
  } as React.CSSProperties,
};