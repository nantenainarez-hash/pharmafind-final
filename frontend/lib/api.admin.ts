/**
 * ─── API ADMIN — à ajouter dans frontend/lib/api.ts ──────────────────────────
 *
 * Coller ce bloc à la fin du fichier lib/api.ts existant.
 * Ces fonctions encapsulent toutes les routes /api/admin/* pour le front admin.
 */

// ─── Admin API ────────────────────────────────────────────────────────────────

export const adminApi = {
  // Dashboard
  async dashboard() {
    return request<any>('/admin/dashboard/');
  },

  // Utilisateurs
  async listUsers(params?: { role?: string; search?: string; is_active?: boolean }) {
    return request<any>('/admin/users/', { params: params as any });
  },
  async getUser(id: number) {
    return request<any>(`/admin/users/${id}/`);
  },
  async updateUser(id: number, payload: Partial<{ first_name: string; last_name: string; email: string; phone: string; role: string; is_active: boolean }>) {
    return request<any>(`/admin/users/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) });
  },
  async deleteUser(id: number) {
    return request<void>(`/admin/users/${id}/`, { method: 'DELETE' });
  },
  async toggleUser(id: number) {
    return request<any>(`/admin/users/${id}/toggle/`, { method: 'POST' });
  },

  // Pharmacies
  async listPharmacies(params?: { search?: string; verified?: boolean }) {
    return request<any>('/admin/pharmacies/', { params: params as any });
  },
  async updatePharmacy(id: number, payload: any) {
    return request<any>(`/admin/pharmacies/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) });
  },
  async deletePharmacy(id: number) {
    return request<void>(`/admin/pharmacies/${id}/`, { method: 'DELETE' });
  },
  async verifyPharmacy(id: number) {
    return request<any>(`/admin/pharmacies/${id}/verify/`, { method: 'POST' });
  },

  // Médicaments
  async listMedicines(params?: { search?: string; category?: string }) {
    return request<any>('/admin/medicines/', { params: params as any });
  },
  async createMedicine(formData: FormData) {
    const token = localStorage.getItem('pharmafind_token');
    const r = await fetch(`${BASE_URL}/admin/medicines/`, {
      method: 'POST',
      headers: { Authorization: `Token ${token}` },
      body: formData,
    });
    if (!r.ok) { const e = await r.json(); throw new Error(e.detail || 'Erreur'); }
    return r.json();
  },
  async updateMedicine(id: number, payload: any) {
    return request<any>(`/admin/medicines/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) });
  },
  async deleteMedicine(id: number) {
    return request<void>(`/admin/medicines/${id}/`, { method: 'DELETE' });
  },

  // Commandes
  async listOrders(params?: { status?: string; search?: string; pharmacy_id?: number }) {
    return request<any>('/admin/orders/', { params: params as any });
  },
  async getOrder(id: number) {
    return request<any>(`/admin/orders/${id}/`);
  },
  async updateOrderStatus(id: number, status: string) {
    return request<any>(`/admin/orders/${id}/`, { method: 'PATCH', body: JSON.stringify({ status }) });
  },
};
