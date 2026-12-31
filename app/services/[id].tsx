import { useEffect, useState } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppButton } from '../../components/AppButton';
import { CallButton } from '../../components/CallButton';
import { EmptyState } from '../../components/EmptyState';
import { FavoriteButton } from '../../components/FavoriteButton';
import { LoadingState } from '../../components/LoadingState';
import { useFavorites } from '../../hooks/useFavorites';
import { isService } from '../../hooks/useServices';
import { getServices, saveServices, type Service } from '../../lib/sqlite';
import { theme } from '../../lib/theme';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function ServiceDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const serviceId = Array.isArray(id) ? id[0] : id;
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const {
    userId,
    favoriteIds,
    busyIds,
    loading: favoriteLoading,
    error: favoriteError,
    setFavorite,
  } = useFavorites();
  const isFavorite = Boolean(service && favoriteIds.includes(service.id));

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadService() {
      setLoading(true);
      setServiceError(null);
      let cachedServices: Service[] = [];
      let cacheError: string | null = null;
      try {
        cachedServices = await getServices();
        const cachedService = cachedServices.find((item) => item.id === serviceId);
        if (active && cachedService) setService(cachedService);
      } catch (error: unknown) {
        cacheError = errorMessage(error, 'Could not read the local cache.');
      }

      try {
        if (!serviceId) throw new Error('The service ID is missing.');
        if (!apiBaseUrl) throw new Error('Set EXPO_PUBLIC_API_URL in the root .env file.');

        const response = await fetch(
          `${apiBaseUrl.replace(/\/+$/, '')}/services/${encodeURIComponent(serviceId)}`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error(`Services API returned HTTP ${response.status}.`);

        const payload: unknown = await response.json();
        if (!isService(payload)) throw new Error('Services API returned invalid service details.');

        await saveServices([payload]);
        if (active) {
          setService(payload);
          setServiceError(null);
        }
      } catch (error: unknown) {
        if (active && !controller.signal.aborted) {
          const message = errorMessage(error, 'Could not load service details.');
          const cachedService = cachedServices.find((item) => item.id === serviceId);
          setServiceError(
            cachedService
              ? `${message} Showing saved details.`
              : cacheError
                ? `${message} Local cache error: ${cacheError}`
                : message,
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadService();
    return () => {
      active = false;
      controller.abort();
    };
  }, [serviceId]);

  async function toggleFavorite() {
    if (!userId) {
      Alert.alert(
        'Sign in to save favorites',
        'Your favorites are saved to your account.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign in', onPress: () => router.push('/login') },
        ],
      );
      return;
    }
    if (!service) return;
    await setFavorite(service.id, !isFavorite);
  }

  async function shareService() {
    if (!service) return;
    const details = [
      service.name,
      service.phone_number,
      service.city,
      service.address,
      service.description,
    ].filter((part): part is string => Boolean(part));

    try {
      await Share.share({ message: details.join('\n') });
    } catch (error: unknown) {
      Alert.alert('Could not share service', errorMessage(error, 'Try again.'));
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: service?.name ?? 'Service details' }} />
      {loading && !service ? (
        <LoadingState label="Loading service details..." />
      ) : service ? (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.headingRow}>
            <View style={styles.heading}>
              <Text style={styles.category}>{service.category}</Text>
              <Text style={styles.title}>{service.name}</Text>
            </View>
            <FavoriteButton
              isFavorite={isFavorite}
              loading={favoriteLoading || busyIds.has(service.id)}
              onPress={() => {
                void toggleFavorite().catch((error: unknown) => {
                  Alert.alert(
                    'Could not update favorite',
                    errorMessage(error, 'Please try again.'),
                  );
                });
              }}
            />
          </View>

          <View style={styles.details}>
            {service.description ? (
              <View style={styles.detailBlock}>
                <Text style={styles.label}>ABOUT</Text>
                <Text style={styles.value}>{service.description}</Text>
              </View>
            ) : null}
            {service.city ? (
              <View style={styles.detailBlock}>
                <Text style={styles.label}>AREA</Text>
                <Text style={styles.value}>{service.city}</Text>
              </View>
            ) : null}
            {service.address ? (
              <View style={styles.detailBlock}>
                <Text style={styles.label}>ADDRESS</Text>
                <Text style={styles.value}>{service.address}</Text>
              </View>
            ) : null}
            <View style={styles.detailBlock}>
              <Text style={styles.label}>PHONE</Text>
              <Text style={styles.phone}>{service.phone_number}</Text>
            </View>
          </View>

          {serviceError ? (
            <Text accessibilityRole="alert" style={styles.error}>{serviceError}</Text>
          ) : null}
          {favoriteError ? (
            <Text accessibilityRole="alert" style={styles.error}>{favoriteError}</Text>
          ) : null}

          <CallButton
            phoneNumber={service.phone_number}
            serviceId={service.id}
            title="Call Now"
            prominent
            style={styles.callButton}
          />
          <View style={styles.secondaryActions}>
            <AppButton
              title="Share"
              variant="outline"
              onPress={() => void shareService()}
              style={styles.secondaryButton}
            />
          </View>
        </ScrollView>
      ) : (
        <EmptyState
          title="Service unavailable"
          description={serviceError ?? 'This service could not be found.'}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: theme.spacing.xl,
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    backgroundColor: theme.colors.background,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  heading: {
    flex: 1,
    gap: theme.spacing.sm,
  },
  category: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '800',
  },
  details: {
    gap: theme.spacing.lg,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  detailBlock: {
    gap: theme.spacing.xs,
  },
  label: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  value: {
    color: theme.colors.text,
    fontSize: 16,
    lineHeight: 23,
  },
  phone: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: '700',
  },
  error: {
    color: theme.colors.danger,
    fontSize: 14,
  },
  callButton: {
    minHeight: 60,
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  secondaryButton: {
    flex: 1,
    paddingHorizontal: theme.spacing.sm,
  },
});
