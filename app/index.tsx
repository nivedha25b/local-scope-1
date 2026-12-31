import { useEffect, useState } from 'react';
import { Redirect, useRouter } from 'expo-router';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';

type Destination = '/login' | '/(tabs)';

export default function IndexRoute() {
  const router = useRouter();
  const [destination, setDestination] = useState<Destination | null>(
    () => isSupabaseConfigured ? null : '/login',
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured) {
      return () => {
        active = false;
      };
    }

    void Promise.resolve()
      .then(() => getSupabaseClient().auth.getSession())
      .then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) {
          setError(sessionError.message);
          return;
        }
        setDestination(data.session ? '/(tabs)' : '/login');
      })
      .catch((sessionError: unknown) => {
        if (!active) return;
        setError(
          sessionError instanceof Error ? sessionError.message : 'Could not load your session.',
        );
      });

    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <EmptyState
        title="Could not restore your session"
        description={error}
        actionLabel="Continue with login"
        onAction={() => router.replace('/login')}
      />
    );
  }

  return destination ? <Redirect href={destination} /> : <LoadingState label="Checking your session..." />;
}
