import { useCallback, useEffect, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';

export type RecentCall = {
  id: string;
  service_id: string | null;
  custom_number_id: string | null;
  phone_number: string;
  called_at: string;
};

function isRecentCall(value: unknown): value is RecentCall {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const call = value as Record<string, unknown>;
  return (
    typeof call.id === 'string' &&
    (call.service_id === null || typeof call.service_id === 'string') &&
    (call.custom_number_id === null || typeof call.custom_number_id === 'string') &&
    typeof call.phone_number === 'string' &&
    typeof call.called_at === 'string'
  );
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useRecentCalls() {
  const [userId, setUserId] = useState<string | null>(null);
  const [calls, setCalls] = useState<RecentCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadRecentCalls() {
      setLoading(true);
      setError(null);
      if (!isSupabaseConfigured) {
        setUserId(null);
        setCalls([]);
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
            setCalls([]);
          }
          return;
        }
        if (active) setUserId(currentUserId);

        const { data, error: queryError } = await client
          .from('call_logs')
          .select('id, service_id, custom_number_id, phone_number, called_at')
          .eq('user_id', currentUserId)
          .order('called_at', { ascending: false })
          .limit(5);
        if (queryError) throw new Error(queryError.message);
        if (!Array.isArray(data) || !data.every(isRecentCall)) {
          throw new Error('Supabase returned invalid call history.');
        }

        if (active) {
          setCalls(data);
        }
      } catch (loadError: unknown) {
        if (active) setError(errorMessage(loadError, 'Could not load recent calls.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRecentCalls();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const refresh = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  async function clear() {
    if (!userId) throw new Error('Sign in to clear your call history.');

    setClearing(true);
    setError(null);
    try {
      const { error: deleteError } = await getSupabaseClient()
        .from('call_logs')
        .delete()
        .eq('user_id', userId);
      if (deleteError) throw new Error(deleteError.message);
      setCalls([]);
    } catch (clearError: unknown) {
      const message = errorMessage(clearError, 'Could not clear call history.');
      setError(message);
      throw new Error(message);
    } finally {
      setClearing(false);
    }
  }

  return { userId, calls, loading, clearing, error, refresh, clear };
}
