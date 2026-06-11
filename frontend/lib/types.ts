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

// ─── Medicine (liste) ─────────────────────────────────────────────────────────

export interface Medicine {
  id: number;
  name: string;
  generic_name: string;
  category: string;
  description: string;
  requires_prescription: boolean;
  form: string;
  dosage_strength: string;
  photo: string | null;
  created_at: string;
}

// ─── Medicine (détail complet) ────────────────────────────────────────────────

export interface MedicineDetail extends Medicine {
  composition: string;
  indications: string;
  contraindications: string;
  side_effects: string;
  dosage: string;
  storage: string;
  laboratory: string;
  amm_number: string;
  updated_at: string;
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

// ─── Stock par pharmacie (page détail médicament) ─────────────────────────────

export interface PharmacyStock {
  pharmacy_id: number;
  pharmacy_name: string;
  address: string;
  phone: string;
  latitude: number;
  longitude: number;
  opening_hours: string;
  verified: boolean;
  quantity: number;
  price: number;
  distance: number | null;
  updated_at: string;
}

// ─── Search ───────────────────────────────────────────────────────────────────

export interface SearchResult {
  medicine_id: number;
  medicine_name: string;
  category: string;
  description: string;
  requires_prescription: boolean;
  photo: string | null;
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
    photo: string | null;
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
  medicine_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  requires_prescription: boolean;
}

export interface Order {
  id: number;
  pharmacy_name: string;
  pharmacy_phone?: string;
  status: string;
  status_label: string;
  items: OrderItem[];
  total_price: number;
  note: string;
  has_rx_medicine: boolean;
  prescription: {
    id: number;
    image_url: string | null;
    note: string;
    verified: boolean;
    created_at: string;
  } | null;
  created_at: string;
  updated_at: string;
}
