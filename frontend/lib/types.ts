// ─── User / Auth ──────────────────────────────────────────────────────────────

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'client' | 'pharmacy' | 'admin';
  phone: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// ─── Pharmacy ─────────────────────────────────────────────────────────────────

export interface Pharmacy {
  id: number;
  name: string;
  address: string;
  city: string;
  phone: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  verified: boolean;
  total_products: number;
  is_open: boolean;
  distance: number | null;
  created_at: string;
  updated_at: string;
}

// ─── Medicine ─────────────────────────────────────────────────────────────────

export interface Medicine {
  id: number;
  name: string;
  category: string;
  description: string;
  requires_prescription: boolean;
  created_at: string;
}

// ─── Stock ────────────────────────────────────────────────────────────────────

export interface StockItem {
  id: number;
  medicine: number;
  medicine_id: number;
  medicine_name: string;
  category: string;
  requires_prescription: boolean;
  quantity: number;
  price: number;
  updated_at: string;
}

// ─── Search ───────────────────────────────────────────────────────────────────

export interface SearchResult {
  medicine_id: number;
  medicine_name: string;
  category: string;
  description: string;
  requires_prescription: boolean;
  pharmacy_id: number;
  pharmacy_name: string;
  address: string;
  phone: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  quantity: number;
  price: number;
  distance: number | null;
  updated_at: string;
}

export interface GroupedResult {
  info: {
    name: string;
    category: string;
    desc: string;
    rx: boolean;
  };
  pharmacies: SearchResult[];
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export interface Stats {
  pharmacies: number;
  medicines: number;
  cities: number;
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export interface OrderItem {
  id: number;
  medicine: number;
  medicine_name: string;
  medicine_requires_prescription: boolean;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export type OrderStatus = 'pending' | 'confirmed' | 'ready' | 'completed' | 'cancelled';

export interface Order {
  id: number;
  client: number;
  client_name: string;
  client_phone: string;
  pharmacy: number;
  pharmacy_name: string;
  pharmacy_address: string;
  status: OrderStatus;
  status_display: string;
  prescription: string | null;
  prescription_url: string | null;
  notes: string;
  pharmacy_notes: string;
  total_price: number;
  items: OrderItem[];
  has_prescription_medicine: boolean;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  medicine_id: number;
  medicine_name: string;
  quantity: number;
  unit_price: number;
  requires_prescription: boolean;
}
