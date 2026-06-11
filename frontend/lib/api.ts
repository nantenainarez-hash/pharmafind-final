import type { AuthResponse, PaginatedResponse, Pharmacy, Medicine, StockItem, SearchResult, Stats } from './types';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// ─── Token storage ────────────────────────────────────────────────────────────

const TOKEN_KEY = 'pharmafind_token';
const USER_KEY = 'pharmafind_user';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getCurrentUser() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setCurrentUser(user: object): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// ─── HTTP helpers ─────────────────────────────────────────────────────────────

interface FetchOptions extends RequestInit {
  params?: Record<string, string | number | boolean | null | undefined>;
}

async function request<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { params, ...fetchOpts } = options;

  let url = `${BASE_URL}${path}`;
  if (params) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== null && v !== undefined && v !== '') {
        qs.set(k, String(v));
      }
    }
    const qStr = qs.toString();
    if (qStr) url += '?' + qStr;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(fetchOpts.headers as Record<string, string>),
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Token ${token}`;
  }

  const response = await fetch(url, { ...fetchOpts, headers });

  if (!response.ok) {
    let errorMsg = `HTTP ${response.status}`;
    try {
      const err = await response.json();
      errorMsg = err.detail || err.error || JSON.stringify(err);
    } catch {
      // ignore parse errors
    }
    throw new Error(errorMsg);
  }

  // Handle 204 No Content
  if (response.status === 204) return undefined as T;

  return response.json() as Promise<T>;
}

// ─── Auth API ─────────────────────────────────────────────────────────────────

export const auth = {
  async login(username: string, password: string): Promise<AuthResponse> {
    const data = await request<AuthResponse>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    setToken(data.token);
    setCurrentUser(data.user);
    return data;
  },

  async register(payload: {
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    password: string;
    password2: string;
    role?: string;
    phone?: string;
  }): Promise<AuthResponse> {
    const data = await request<AuthResponse>('/auth/register/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(data.token);
    setCurrentUser(data.user);
    return data;
  },

  async logout(): Promise<void> {
    await request('/auth/logout/', { method: 'POST' }).catch(() => {});
    removeToken();
  },

  async me(): Promise<AuthResponse['user']> {
    const data = await request<AuthResponse['user']>('/auth/me/');
    setCurrentUser(data);
    return data;
  },

  async updateMe(payload: Partial<AuthResponse['user']> & { password?: string; old_password?: string }): Promise<AuthResponse['user']> {
    const data = await request<AuthResponse['user']>('/auth/me/', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    setCurrentUser(data);
    return data;
  },

  isLoggedIn(): boolean {
    return !!getToken();
  },
};

// ─── Pharmacies API ───────────────────────────────────────────────────────────

export const pharmacies = {
  async list(params?: { city?: string; verified?: boolean }): Promise<PaginatedResponse<Pharmacy>> {
    return request<PaginatedResponse<Pharmacy>>('/pharmacies/', { params });
  },

  async get(id: number): Promise<Pharmacy> {
    return request<Pharmacy>(`/pharmacies/${id}/`);
  },

  async nearby(lat: number, lng: number, radius = 5): Promise<{ success: boolean; data: Pharmacy[] }> {
    return request<{ success: boolean; data: Pharmacy[] }>('/pharmacies/nearby/', {
      params: { lat, lng, radius },
    });
  },

  async stats(): Promise<Stats> {
    return request<Stats>('/pharmacies/stats/');
  },

  async register(payload: {
    name: string;
    address: string;
    city: string;
    phone: string;
    latitude: number;
    longitude: number;
    opening_hours: string;
  }): Promise<Pharmacy> {
    return request<Pharmacy>('/pharmacies/register/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async dashboard(): Promise<Pharmacy> {
    return request<Pharmacy>('/pharmacies/dashboard/');
  },

  async updateDashboard(payload: Partial<Pharmacy>): Promise<Pharmacy> {
    return request<Pharmacy>('/pharmacies/dashboard/', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};

// ─── Medicines API ────────────────────────────────────────────────────────────

export const medicines = {
  async list(params?: { q?: string; category?: string }): Promise<PaginatedResponse<Medicine>> {
    return request<PaginatedResponse<Medicine>>('/medicines/', { params });
  },

  async autocomplete(q: string): Promise<string[]> {
    return request<string[]>('/medicines/autocomplete/', { params: { q } });
  },

  async search(params: {
    q: string;
    lat?: number | null;
    lng?: number | null;
  }): Promise<{ success: boolean; data: SearchResult[]; count: number }> {
    return request<{ success: boolean; data: SearchResult[]; count: number }>('/medicines/search/', {
      params: {
        q: params.q,
        ...(params.lat != null ? { lat: params.lat } : {}),
        ...(params.lng != null ? { lng: params.lng } : {}),
      },
    });
  },

  async getStock(pharmacyId: number): Promise<StockItem[]> {
    return request<StockItem[]>(`/medicines/pharmacies/${pharmacyId}/stock/`);
  },

  async addStock(payload: { medicine: number; quantity: number; price: number }): Promise<StockItem> {
    return request<StockItem>('/medicines/stock/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateStock(id: number, payload: { quantity?: number; price?: number }): Promise<StockItem> {
    return request<StockItem>(`/medicines/stock/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteStock(id: number): Promise<void> {
    return request<void>(`/medicines/stock/${id}/`, { method: 'DELETE' });
  },
};

// ─── Orders API ───────────────────────────────────────────────────────────────

export const orders = {
  async list(params?: { status?: string }): Promise<{ success: boolean; data: import('./types').Order[]; count: number }> {
    return request('/orders/', { params });
  },

  async create(formData: FormData): Promise<{ success: boolean; data: import('./types').Order }> {
    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Token ${token}`;
    const response = await fetch(`${BASE_URL}/orders/`, {
      method: 'POST',
      headers,
      body: formData,
    });
    if (!response.ok) {
      let errorMsg = `HTTP ${response.status}`;
      try {
        const err = await response.json();
        errorMsg = err.detail || err.error || JSON.stringify(err);
      } catch { /* ignore */ }
      throw new Error(errorMsg);
    }
    return response.json();
  },

  async get(id: number): Promise<{ success: boolean; data: import('./types').Order }> {
    return request(`/orders/${id}/`);
  },

  async updateStatus(id: number, status: string, pharmacy_notes?: string): Promise<{ success: boolean; data: import('./types').Order }> {
    return request(`/orders/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify({ status, pharmacy_notes }),
    });
  },

  async pharmacyOrders(params?: { status?: string }): Promise<{ success: boolean; data: import('./types').Order[]; count: number }> {
    return request('/orders/pharmacy/', { params });
  },

  // ── Client helpers ─────────────────────────────────────────────────────────

  /** Alias pratique : liste toutes les commandes du client connecté */
  async myOrders(params?: { status?: string }): Promise<import('./types').Order[]> {
    const data = await request<import('./types').Order[] | { success: boolean; data: import('./types').Order[]; count: number }>('/orders/', { params });
    return Array.isArray(data) ? data : ((data as any).data ?? []);
  },

  /** Annuler une commande (DELETE → marque comme "cancelled") */
  async cancel(id: number): Promise<void> {
    return request<void>(`/orders/${id}/`, { method: 'DELETE' });
  },

  /** Statistiques rapides pour le dashboard client (calculées côté client) */
  async clientStats(): Promise<{ total: number; active: number; completed: number; totalSpent: number }> {
    const list = await orders.myOrders();
    return {
      total:      list.length,
      active:     list.filter(o => ['pending', 'confirmed', 'ready'].includes(o.status)).length,
      completed:  list.filter(o => o.status === 'completed').length,
      totalSpent: list.filter(o => o.status === 'completed').reduce((s, o) => s + Number(o.total_price), 0),
    };
  },
};
