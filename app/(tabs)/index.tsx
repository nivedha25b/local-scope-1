import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppButton } from '../../components/AppButton';
import { AreaDropdown } from '../../components/AreaDropdown';
import { CallButton } from '../../components/CallButton';
import { CategoryChip } from '../../components/CategoryChip';
import { EmptyState } from '../../components/EmptyState';
import { LoadingState } from '../../components/LoadingState';
import { SearchBar } from '../../components/SearchBar';
import { ServiceCard } from '../../components/ServiceCard';
import { useRecentCalls } from '../../hooks/useRecentCalls';
import { serviceAreas, serviceCategories, useServices } from '../../hooks/useServices';
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabaseClient';
import { theme } from '../../lib/theme';

export default function HomeScreen() {
  const [email, setEmail] = useState<string | null>(null);
  const [sessionLoading, setSessionLoading] = useState(isSupabaseConfigured);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const {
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
    error: serviceError,
    refresh,
  } = useServices();
  const recentCalls = useRecentCalls();

  useEffect(() => {
    let active = true;
    if (!isSupabaseConfigured) {
      return () => {
        active = false;
      };
    }

    void Promise.resolve()
      .then(() => getSupabaseClient().auth.getSession())
      .then(({ data, error: loadError }) => {
        if (!active) return;
        if (loadError) setSessionError(loadError.message);
        setEmail(data.session?.user.email ?? null);
        setSessionLoading(false);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setSessionError(
          loadError instanceof Error ? loadError.message : 'Could not load your session.',
        );
        setSessionLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function signOut() {
    setSessionError(null);
    setSigningOut(true);
    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut();
      if (signOutError) {
        setSessionError(signOutError.message);
      } else {
        router.replace('/login');
      }
    } catch (signOutError: unknown) {
      setSessionError(
        signOutError instanceof Error ? signOutError.message : 'Could not sign out.',
      );
    } finally {
      setSigningOut(false);
    }
  }

  function confirmClearRecentCalls() {
    Alert.alert(
      'Clear recent calls?',
      'This will remove your call history from your account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            void recentCalls.clear().catch((clearError: unknown) => {
              Alert.alert(
                'Could not clear recent calls',
                clearError instanceof Error ? clearError.message : 'Please try again.',
              );
            });
          },
        },
      ],
    );
  }

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={services}
      keyExtractor={(service) => service.id}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.colors.primary} />
      }
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.topRow}>
            <View style={styles.heading}>
              <Text style={styles.eyebrow}>LOCAL SCOPE</Text>
              <Text style={styles.title}>Nearby services</Text>
            </View>
            {sessionLoading ? null : email ? (
              <Pressable
                accessibilityRole="button"
                disabled={signingOut}
                onPress={() => void signOut()}
                style={styles.accountAction}
              >
                <Text style={styles.accountActionText}>
                  {signingOut ? 'Signing out...' : 'Sign out'}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/login')}
                style={styles.accountAction}
              >
                <Text style={styles.accountActionText}>Continue with login</Text>
              </Pressable>
            )}
          </View>
          <Text style={styles.subtitle}>
            {email ? `Signed in as ${email}` : 'Browse as a guest or sign in to save favorites.'}
          </Text>
          {offline ? (
            <View style={styles.offlineBanner}>
              <Text accessibilityRole="alert" style={styles.offlineText}>
                You&apos;re offline. Showing saved services where available.
              </Text>
            </View>
          ) : null}
          <AppButton
            title="Add custom number"
            variant="outline"
            onPress={() => router.push('/add-number')}
          />
          <View style={styles.recentSection}>
            <View style={styles.recentHeader}>
              <Text style={styles.sectionLabel}>Recent calls</Text>
              {recentCalls.userId && recentCalls.calls.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={recentCalls.clearing}
                  onPress={confirmClearRecentCalls}
                >
                  <Text style={styles.clearCalls}>
                    {recentCalls.clearing ? 'Clearing...' : 'Clear'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            {recentCalls.loading ? (
              <LoadingState label="Loading recent calls..." />
            ) : recentCalls.error && recentCalls.calls.length === 0 ? (
              <View style={styles.recentError}>
                <Text accessibilityRole="alert" style={styles.error}>{recentCalls.error}</Text>
                <EmptyState
                  title="Recent calls unavailable"
                  description="Check your connection and try again."
                  actionLabel="Retry"
                  onAction={recentCalls.refresh}
                />
              </View>
            ) : !recentCalls.userId ? (
              <EmptyState
                title="Sign in to view recent calls"
                description="Call history is saved to your account."
              />
            ) : recentCalls.calls.length === 0 ? (
              <EmptyState
                title="No recent calls"
                description="Calls you make from the app will appear here."
              />
            ) : (
              <View style={styles.recentList}>
                {recentCalls.calls.map((call) => (
                  <View key={call.id} style={styles.recentCall}>
                    <View style={styles.recentCallInfo}>
                      <Text style={styles.recentPhone}>{call.phone_number}</Text>
                      <Text style={styles.recentTime}>
                        {new Date(call.called_at).toLocaleString()}
                      </Text>
                    </View>
                    <CallButton
                      phoneNumber={call.phone_number}
                      serviceId={call.service_id ?? undefined}
                      customNumberId={call.custom_number_id ?? undefined}
                      title="Call again"
                      onCallLogged={recentCalls.refresh}
                    />
                  </View>
                ))}
              </View>
            )}
            {recentCalls.error && recentCalls.calls.length > 0 ? (
              <Text accessibilityRole="alert" style={styles.error}>{recentCalls.error}</Text>
            ) : null}
          </View>
          {sessionError ? (
            <Text accessibilityRole="alert" style={styles.error}>{sessionError}</Text>
          ) : null}

          <SearchBar
            accessibilityLabel="Search service names"
            onChangeText={setSearch}
            placeholder="Search services"
            value={search}
          />
          <AreaDropdown value={area} options={serviceAreas} onSelect={setArea} />
          <Text style={styles.sectionLabel}>Categories</Text>
          <ScrollView
            horizontal
            contentContainerStyle={styles.categoryList}
            showsHorizontalScrollIndicator={false}
          >
            {serviceCategories.map((item) => (
              <CategoryChip
                key={item}
                label={item}
                selected={category === item}
                onPress={() => setCategory(item)}
              />
            ))}
          </ScrollView>
          {serviceError && services.length > 0 ? (
            <Text accessibilityRole="alert" style={styles.error}>{serviceError}</Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <LoadingState label="Loading services..." />
        ) : serviceError ? (
          <View style={styles.serviceErrorState}>
            <Text accessibilityRole="alert" style={styles.error}>{serviceError}</Text>
            <EmptyState
              title="Services unavailable"
              description="Check your connection and try again."
              actionLabel="Retry"
              onAction={refresh}
            />
          </View>
        ) : (
          <EmptyState
            title="No numbers found"
            description="Try another area, category, or search term."
          />
        )
      }
      renderItem={({ item }) => {
        const description = [item.city, item.description, item.address]
          .filter((part): part is string => Boolean(part))
          .join(' | ');
        return (
          <View style={styles.serviceItem}>
            <ServiceCard
              title={item.name}
              description={description || 'Local service contact'}
              badge={item.category}
              onPress={() => router.push(`/services/${item.id}`)}
            />
            <CallButton phoneNumber={item.phone_number} serviceId={item.id} />
          </View>
        );
      }}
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
    marginBottom: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  heading: {
    flex: 1,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: {
    marginTop: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    color: theme.colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  offlineBanner: {
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surfaceTint,
  },
  offlineText: {
    color: theme.colors.primaryPressed,
    fontSize: 14,
    fontWeight: '700',
  },
  accountAction: {
    maxWidth: 150,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceTint,
  },
  accountActionText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  sectionLabel: {
    marginTop: theme.spacing.xs,
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  categoryList: {
    gap: theme.spacing.sm,
    paddingRight: theme.spacing.md,
  },
  error: {
    color: theme.colors.danger,
    fontSize: 14,
  },
  serviceItem: {
    gap: theme.spacing.sm,
  },
  recentSection: {
    gap: theme.spacing.sm,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clearCalls: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  recentList: {
    gap: theme.spacing.sm,
  },
  recentError: {
    gap: theme.spacing.sm,
  },
  recentCall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  recentCallInfo: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  recentPhone: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  recentTime: {
    color: theme.colors.textMuted,
    fontSize: 12,
  },
  serviceErrorState: {
    gap: theme.spacing.sm,
  },
  separator: {
    height: theme.spacing.md,
  },
});
