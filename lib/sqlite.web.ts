export type Service = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  phone_number: string;
  city: string | null;
  address: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

const servicesKey = 'local-scope:services';
const guestModeKey = 'local-scope:guest-mode';
const guestFavoritesKey = 'local-scope:guest-favorites';

function isService(value: unknown): value is Service {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const service = value as Record<string, unknown>;
  return (
    typeof service.id === 'string' &&
    typeof service.name === 'string' &&
    typeof service.category === 'string' &&
    typeof service.phone_number === 'string' &&
    (service.description === null || typeof service.description === 'string') &&
    (service.city === null || typeof service.city === 'string') &&
    (service.address === null || typeof service.address === 'string') &&
    typeof service.is_active === 'boolean' &&
    typeof service.created_at === 'string' &&
    typeof service.updated_at === 'string'
  );
}

export async function saveServices(services: readonly Service[]): Promise<void> {
  if (typeof window === 'undefined') {
    throw new Error('Service cache is only available in a browser.');
  }
  window.localStorage.setItem(servicesKey, JSON.stringify(services));
}

export async function getServices(): Promise<Service[]> {
  if (typeof window === 'undefined') {
    throw new Error('Service cache is only available in a browser.');
  }

  const cached = window.localStorage.getItem(servicesKey);
  if (cached === null) return [];

  const parsed: unknown = JSON.parse(cached);
  if (!Array.isArray(parsed) || !parsed.every(isService)) {
    throw new Error('The saved service cache is invalid.');
  }

  return parsed;
}

export async function getGuestMode(): Promise<boolean> {
  if (typeof window === 'undefined') {
    throw new Error('Guest mode is only available in a browser.');
  }
  return window.localStorage.getItem(guestModeKey) === 'true';
}

export async function setGuestMode(enabled: boolean): Promise<void> {
  if (typeof window === 'undefined') {
    throw new Error('Guest mode is only available in a browser.');
  }
  if (enabled) {
    window.localStorage.setItem(guestModeKey, 'true');
  } else {
    window.localStorage.removeItem(guestModeKey);
  }
}

export async function getGuestFavoriteIds(): Promise<string[]> {
  if (typeof window === 'undefined') {
    throw new Error('Guest favorites are only available in a browser.');
  }
  const stored = window.localStorage.getItem(guestFavoritesKey);
  if (stored === null) return [];

  const parsed: unknown = JSON.parse(stored);
  if (!Array.isArray(parsed) || !parsed.every((id) => typeof id === 'string')) {
    throw new Error('The saved guest favorites are invalid.');
  }
  return parsed;
}

export async function setGuestFavorite(serviceId: string, favorite: boolean): Promise<void> {
  const current = await getGuestFavoriteIds();
  const next = favorite
    ? [serviceId, ...current.filter((id) => id !== serviceId)]
    : current.filter((id) => id !== serviceId);
  window.localStorage.setItem(guestFavoritesKey, JSON.stringify(next));
}
