import { useCallback, useEffect, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppButton } from '../../components/AppButton';
import { CallButton } from '../../components/CallButton';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { ServiceCard } from '../../components/ServiceCard';
import { useFavorites } from '../../hooks/useFavorites';
import { isService } from '../../hooks/useServices';
import { getServices, saveServices, type Service } from '../../lib/sqlite';
import { getSupabaseClient } from '../../lib/supabaseClient';
import { theme } from '../../lib/theme';

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function FavoritesScreen() {
  const {
    userId,
    favoriteIds,
    busyIds,
    loading: favoritesLoading,
    error: favoritesError,
    refresh,
    setFavorite,
  } = useFavorites();
  const [services, setServices] = useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [servicesError, setServicesError] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    refresh();
  }, [refresh]));

  useEffect(() => {
    let active = true;

    async function loadFavoriteServices() {
      if (favoritesLoading) return;
      if (!userId || favoriteIds.length === 0) {
        setServices([]);
        setServicesError(null);
        setServicesLoading(false);
        return;
      }

      setServicesLoading(true);
      setServicesError(null);
      let cachedServices: Service[] = [];
      let cacheError: string | null = null;
      try {
        cachedServices = await getServices();
        const cachedFavorites = favoriteIds
          .map((id) => cachedServices.find((service) => service.id === id))
          .filter((service): service is Service => Boolean(service));
        if (active) setServices(cachedFavorites);
      } catch (error: unknown) {
        cacheError = errorMessage(error, 'Could not read the local cache.');
      }

      try {
        const { data, error } = await getSupabaseClient()
          .from('services')
          .select('*')
          .in('id', favoriteIds)
          .eq('is_active', true);
        if (error) throw new Error(error.message);
        if (!Array.isArray(data) || !data.every(isService)) {
          throw new Error('Supabase returned invalid service details.');
        }

        const orderedServices = favoriteIds
          .map((id) => data.find((service) => service.id === id))
          .filter((service): service is Service => Boolean(service));
        await saveServices(orderedServices);
        if (active) {
          setServices(orderedServices);
          setServicesError(null);
        }
      } catch (error: unknown) {
        if (active) {
          const cachedFavorites = favoriteIds
            .map((id) => cachedServices.find((service) => service.id === id))
            .filter((service): service is Service => Boolean(service));
          const message = errorMessage(error, 'Could not load favorite services.');
          setServicesError(
            cacheError
              ? `${message} Local cache error: ${cacheError}`
              : cachedFavorites.length
                ? `${message} Showing saved services.`
                : message,
          );
        }
      } finally {
        if (active) setServicesLoading(false);
      }
    }

    void loadFavoriteServices();
    return () => {
      active = false;
    };
  }, [favoriteIds, favoritesLoading, userId]);

  function confirmRemove(service: Service) {
    Alert.alert(
      'Remove favorite?',
      `Remove ${service.name} from your favorites?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            void setFavorite(service.id, false).catch(() => undefined);
          },
        },
      ],
    );
  }

  const emptyState = favoritesLoading || servicesLoading ? (
    <LoadingState label="Loading favorites..." />
  ) : favoritesError ? (
    <EmptyState
      title="Favorites unavailable"
      description={favoritesError}
      actionLabel="Retry"
      onAction={refresh}
    />
  ) : !userId ? (
    <EmptyState
      title="Sign in to view favorites"
      description="Your saved services are linked to your account."
      actionLabel="Sign in"
      onAction={() => router.push('/login')}
    />
  ) : favoriteIds.length === 0 ? (
    <EmptyState
      title="No favorites yet"
      description="Tap the heart on a service to save it here."
    />
  ) : (
    <EmptyState
      title="Favorites unavailable"
      description={servicesError ?? favoritesError ?? 'Could not load favorite services.'}
    />
  );

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={services}
      keyExtractor={(service) => service.id}
      refreshControl={
        <RefreshControl
          refreshing={favoritesLoading || servicesLoading}
          onRefresh={refresh}
          tintColor={theme.colors.primary}
        />
      }
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Favorites</Text>
          <Text style={styles.subtitle}>Your saved local services.</Text>
          {favoritesError || servicesError ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {servicesError ?? favoritesError}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={emptyState}
      renderItem={({ item }) => (
        <View style={styles.serviceItem}>
          <ServiceCard
            title={item.name}
            description={[item.city, item.description, item.address]
              .filter((part): part is string => Boolean(part))
              .join(' | ') || 'Local service contact'}
            badge={item.category}
            onPress={() => router.push(`/services/${item.id}`)}
          />
          <View style={styles.actions}>
            <CallButton phoneNumber={item.phone_number} serviceId={item.id} />
            <AppButton
              title="Remove"
              variant="outline"
              loading={busyIds.has(item.id)}
              onPress={() => confirmRemove(item)}
              style={styles.removeButton}
            />
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    backgroundColor: theme.colors.background,
  },
  header: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  title: {
    color: theme.colors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: 14,
  },
  error: {
    color: theme.colors.danger,
    fontSize: 14,
  },
  serviceItem: {
    gap: theme.spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  removeButton: {
    flex: 1,
  },
  separator: {
    height: theme.spacing.md,
  },
});
