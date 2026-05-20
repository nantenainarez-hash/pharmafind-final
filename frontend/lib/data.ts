// ─── Pharmacy helpers ─────────────────────────────────────────────────────────

/**
 * Determines whether a pharmacy is currently open based on its opening_hours string.
 * Accepts "24h/24" or range like "08:00-20:00".
 */
export function isPharmacyOpen(openingHours: string): boolean {
  if (!openingHours) return false;
  if (openingHours === '24h/24') return true;
  if (!openingHours.includes('-')) return false;

  const parts = openingHours.split('-');
  if (parts.length < 2) return false;

  try {
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();

    const [openH, openM] = parts[0].trim().split(':').map(Number);
    const [closeH, closeM] = parts[1].trim().split(':').map(Number);

    if (isNaN(openH) || isNaN(openM) || isNaN(closeH) || isNaN(closeM)) return false;

    const openMins = openH * 60 + openM;
    const closeMins = closeH * 60 + closeM;

    // Handle overnight ranges (e.g. 22:00-06:00)
    if (closeMins < openMins) {
      return nowMins >= openMins || nowMins <= closeMins;
    }

    return nowMins >= openMins && nowMins <= closeMins;
  } catch {
    return false;
  }
}

// ─── Distance helpers ─────────────────────────────────────────────────────────

/**
 * Haversine distance in km between two lat/lng points.
 */
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Formats a distance in km to a human-readable string.
 * e.g. 0.35 → "350 m", 1.2 → "1.2 km"
 */
export function formatDistance(km: number | null | undefined): string {
  if (km === null || km === undefined) return '';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

// ─── Price helpers ────────────────────────────────────────────────────────────

/**
 * Formats a price in Ariary with thousands separator.
 * e.g. 12500 → "12 500 Ar"
 */
export function formatPrice(price: number | null | undefined): string {
  if (price === null || price === undefined) return '—';
  return (
    new Intl.NumberFormat('fr-MG', { maximumFractionDigits: 0 }).format(price) + ' Ar'
  );
}

// ─── Time helpers ─────────────────────────────────────────────────────────────

/**
 * Formats an ISO date string to a relative or absolute time.
 * e.g. "il y a 5 min", "il y a 2 h", or "12 mai 2025"
 */
export function formatTime(isoString: string | null | undefined): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  const diffH = Math.floor(diffMin / 60);
  const diffD = Math.floor(diffH / 24);

  if (diffMin < 1) return "à l'instant";
  if (diffMin < 60) return `il y a ${diffMin} min`;
  if (diffH < 24) return `il y a ${diffH} h`;
  if (diffD < 7) return `il y a ${diffD} j`;

  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Stock helpers ────────────────────────────────────────────────────────────

export type StockStatus = 'high' | 'medium' | 'low' | 'out';

export interface StockStatusInfo {
  status: StockStatus;
  label: string;
  color: string;       // CSS color / class hint
  badgeClass: string;  // Tailwind-ish class string for badge styling
}

/**
 * Returns a status object for a stock quantity.
 */
export function getStockStatus(quantity: number): StockStatusInfo {
  if (quantity === 0) {
    return { status: 'out',    label: 'Rupture',      color: '#ef4444', badgeClass: 'badge-danger' };
  }
  if (quantity <= 5) {
    return { status: 'low',    label: 'Stock faible', color: '#f97316', badgeClass: 'badge-warning' };
  }
  if (quantity <= 20) {
    return { status: 'medium', label: 'Stock moyen',  color: '#eab308', badgeClass: 'badge-secondary' };
  }
  return { status: 'high',   label: 'En stock',     color: '#22c55e', badgeClass: 'badge-success' };
}

// ─── Misc ─────────────────────────────────────────────────────────────────────

/**
 * Generates a random urgency ticket number like "URG-847523".
 */
export function generateUrgencyTicket(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `URG-${num}`;
}

/**
 * Truncates a string to maxLen characters, adding "…" if needed.
 */
export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 1) + '…';
}

/**
 * Debounce utility.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function debounce<T extends (...args: any[]) => void>(fn: T, delay: number): T {
  let timer: ReturnType<typeof setTimeout>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((...args: any[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  }) as T;
}
