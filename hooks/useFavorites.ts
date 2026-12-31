import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useFavorites() {
  const [userId, setUserId] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const busyIdsRef = useRef(new Set<string>());

  useEffect(() => {
    let active = true;

    async function loadFavorites() {
      setLoading(true);
      setError(null);
      if (!isSupabaseConfigured) {
        setUserId(null);
        setFavoriteIds([]);
        setLoading(false);
        return;
      }

      try {
        const client = getSupabaseClient();
        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw new Error(sessionError.message);
        const currentUserId = sessionData.session?.user.id;
        if (!currentUserId) {
          if (active) {
            setUserId(null);
            setFavoriteIds([]);
          }
          return;
        }
        if (active) setUserId(currentUserId);

        const { data, error: queryError } = await client
          .from('favorites')
          .select('service_id')
          .eq('user_id', currentUserId)
          .order('created_at', { ascending: false });
        if (queryError) throw new Error(queryError.message);

        if (active) {
          setFavoriteIds(data.map((favorite) => favorite.service_id));
        }
      } catch (loadError: unknown) {
        if (active) setError(errorMessage(loadError, 'Could not load favorites.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadFavorites();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const refresh = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  async function setFavorite(serviceId: string, favorite: boolean) {
    if (!userId) throw new Error('Sign in to save favorites to your account.');
    if (busyIdsRef.current.has(serviceId)) return;

    busyIdsRef.current.add(serviceId);
    setBusyIds((current) => new Set(current).add(serviceId));
    try {
      const client = getSupabaseClient();
      const result = favorite
        ? await client.from('favorites').insert({ user_id: userId, service_id: serviceId })
        : await client
          .from('favorites')
          .delete()
          .eq('user_id', userId)
          .eq('service_id', serviceId);
      if (result.error) throw new Error(result.error.message);

      setFavoriteIds((current) => (
        favorite
          ? current.includes(serviceId) ? current : [...current, serviceId]
          : current.filter((id) => id !== serviceId)
      ));
      setError(null);
    } catch (updateError: unknown) {
      const message = errorMessage(updateError, 'Could not update favorites.');
      setError(message);
      throw new Error(message);
    } finally {
      busyIdsRef.current.delete(serviceId);
      setBusyIds((current) => {
        const next = new Set(current);
        next.delete(serviceId);
        return next;
      });
    }
  }

  return {
    userId,
    favoriteIds,
    busyIds,
    loading,
    error,
    refresh,
    setFavorite,
  };
}
