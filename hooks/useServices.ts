import { useEffect, useState } from 'react';
import * as Network from 'expo-network';
import { getServices as getCachedServices, saveServices, type Service } from '../lib/sqlite';

export const serviceCategories = ['All', 'Emergency', 'Police', 'Fire', 'Ambulance', 'Hospital'] as const;
export const serviceAreas = ['All areas', 'Thittagudi', 'Vriddhachalam', 'Cuddalore', 'Chennai'] as const;

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;

export function isService(value: unknown): value is Service {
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

function isServiceResponse(value: unknown): value is { items: Service[] } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const response = value as Record<string, unknown>;
  return Array.isArray(response.items) && response.items.every(isService);
}

function filterServices(
  services: Service[],
  category: string,
  area: string,
  search: string,
): Service[] {
  const query = search.trim().toLocaleLowerCase();
  return services.filter((service) => (
    (category === 'All' || service.category.toLocaleLowerCase() === category.toLocaleLowerCase()) &&
    (area === 'All areas' || service.city?.toLocaleLowerCase() === area.toLocaleLowerCase()) &&
    (!query || service.name.toLocaleLowerCase().includes(query))
  ));
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useServices() {
  const networkState = Network.useNetworkState();
  const offline = networkState.isConnected === false || networkState.isInternetReachable === false;
  const [services, setServices] = useState<Service[]>([]);
  const [category, setCategory] = useState<string>('All');
  const [area, setArea] = useState<string>('All areas');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadServices() {
      setLoading(true);
      let cachedServices: Service[] = [];
      let cacheError: string | null = null;
      try {
        cachedServices = await getCachedServices();
        if (active) {
          setServices(filterServices(cachedServices, category, area, debouncedSearch));
        }
      } catch (cacheFailure: unknown) {
        cacheError = errorMessage(cacheFailure, 'Could not read the local cache.');
      }

      try {
        if (!apiBaseUrl) {
          throw new Error('Set EXPO_PUBLIC_API_URL in the root .env file.');
        }
        const params = new URLSearchParams({ page: '1', page_size: '100' });
        if (category !== 'All') params.set('category', category);
        if (area !== 'All areas') params.set('area', area);
        if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());

        const response = await fetch(
          `${apiBaseUrl.replace(/\/+$/, '')}/services?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error(`Services API returned HTTP ${response.status}.`);
        }

        const payload: unknown = await response.json();
        if (!isServiceResponse(payload)) {
          throw new Error('Services API returned an invalid response.');
        }

        await saveServices(payload.items);
        if (active) {
          setServices(payload.items);
          setError(null);
        }
      } catch (requestFailure: unknown) {
        if (active && !controller.signal.aborted) {
          const message = errorMessage(requestFailure, 'Could not load services.');
          setError(
            cacheError
              ? `${message} Local cache error: ${cacheError}`
              : `${message} Showing cached services when available.`,
          );
        }
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }

    void loadServices();
    return () => {
      active = false;
      controller.abort();
    };
  }, [area, category, debouncedSearch, refreshToken]);

  function refresh() {
    setRefreshing(true);
    setRefreshToken((token) => token + 1);
  }

  return {
    services,
    category,
    setCategory,
    area,
    setArea,
    search,
    setSearch,
    loading,
    refreshing,
    offline,
    error,
    refresh,
  };
}
