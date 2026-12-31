import { useCallback, useState } from 'react';
import { router, Stack, useFocusEffect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/AppButton';
import { AreaDropdown } from '../../components/AreaDropdown';
import { LoadingState } from '../../components/LoadingState';
import { serviceAreas } from '../../hooks/useServices';
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabaseClient';
import { theme } from '../../lib/theme';

const profileAreas = serviceAreas.filter((area) => area !== 'All areas');

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function ProfileScreen() {
  const [userId, setUserId] = useState<string | null>(null);
  const [name, setName] = useState('Guest');
  const [email, setEmail] = useState<string | null>(null);
  const [area, setArea] = useState<string | null>(null);
  const [selectedArea, setSelectedArea] = useState<string>(profileAreas[0]);
  const [editingArea, setEditingArea] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingArea, setSavingArea] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function loadProfile() {
        setLoading(true);
        setError(null);
        setUserId(null);
        setEmail(null);
        setName('Guest');
        setArea(null);
        setEditingArea(false);

        if (!isSupabaseConfigured) {
          setLoading(false);
          return;
        }

        try {
          const client = getSupabaseClient();
          const { data: sessionData, error: sessionError } = await client.auth.getSession();
          if (sessionError) throw new Error(sessionError.message);
          const user = sessionData.session?.user;
          if (!user) return;

          if (active) {
            setUserId(user.id);
            setEmail(user.email ?? null);
            const metadataName = user.user_metadata.full_name ?? user.user_metadata.name;
            setName(typeof metadataName === 'string' && metadataName.trim()
              ? metadataName.trim()
              : user.email ?? 'Your profile');
          }

          const { data, error: profileError } = await client
            .from('profiles')
            .select('full_name, area')
            .eq('id', user.id)
            .maybeSingle();
          if (profileError) throw new Error(profileError.message);

          if (active) {
            if (typeof data?.full_name === 'string' && data.full_name.trim()) {
              setName(data.full_name.trim());
            }
            setArea(typeof data?.area === 'string' && data.area ? data.area : null);
          }
        } catch (loadError: unknown) {
          if (active) setError(errorMessage(loadError, 'Could not load your profile.'));
        } finally {
          if (active) setLoading(false);
        }
      }

      void loadProfile();
      return () => {
        active = false;
      };
    }, []),
  );

  function startEditingArea() {
    setSelectedArea(profileAreas.find((item) => item === area) ?? profileAreas[0]);
    setEditingArea(true);
  }

  async function saveArea() {
    if (!userId) return;

    setSavingArea(true);
    setError(null);
    try {
      const { data, error: updateError } = await getSupabaseClient()
        .from('profiles')
        .update({ area: selectedArea })
        .eq('id', userId)
        .select('area')
        .single();
      if (updateError) throw new Error(updateError.message);
      if (typeof data?.area !== 'string') throw new Error('Supabase did not save your area.');

      setArea(data.area);
      setEditingArea(false);
    } catch (saveError: unknown) {
      setError(errorMessage(saveError, 'Could not save your area.'));
    } finally {
      setSavingArea(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setError(null);
    try {
      const { error: signOutError } = await getSupabaseClient().auth.signOut();
      if (signOutError) throw new Error(signOutError.message);

      setUserId(null);
      setName('Guest');
      setEmail(null);
      setArea(null);
      setEditingArea(false);
    } catch (signOutError: unknown) {
      setError(errorMessage(signOutError, 'Could not sign out.'));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Profile' }} />
      {loading ? (
        <LoadingState label="Loading your profile..." />
      ) : (
        <View style={styles.content}>
          <Text style={styles.title}>Profile</Text>
          <View style={styles.card}>
            <View style={styles.profileField}>
              <Text style={styles.label}>Name</Text>
              <Text style={styles.value}>{name}</Text>
            </View>
            <View style={styles.profileField}>
              <Text style={styles.label}>Email</Text>
              <Text style={styles.value}>{email ?? 'Not signed in'}</Text>
            </View>

            <View style={styles.profileField}>
              <View style={styles.areaHeading}>
                <Text style={styles.label}>Area</Text>
                {userId && !editingArea ? (
                  <AppButton
                    title="Edit"
                    variant="outline"
                    onPress={startEditingArea}
                    style={styles.editButton}
                  />
                ) : null}
              </View>
              {editingArea ? (
                <>
                  <AreaDropdown
                    value={selectedArea}
                    options={profileAreas}
                    onSelect={setSelectedArea}
                  />
                  <View style={styles.areaActions}>
                    <AppButton
                      title="Save area"
                      loading={savingArea}
                      onPress={() => void saveArea()}
                      style={styles.areaAction}
                    />
                    <AppButton
                      title="Cancel"
                      variant="outline"
                      disabled={savingArea}
                      onPress={() => setEditingArea(false)}
                      style={styles.areaAction}
                    />
                  </View>
                </>
              ) : (
                <Text style={styles.value}>
                  {area ?? (userId ? 'Not set' : 'Sign in to set your area')}
                </Text>
              )}
            </View>

            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            {userId ? (
              <AppButton
                title="Log out"
                variant="outline"
                loading={signingOut}
                onPress={() => void signOut()}
              />
            ) : (
              <AppButton
                title="Login"
                onPress={() => router.push('/login')}
              />
            )}
          </View>
          <Text style={styles.cacheNote}>
            Your downloaded services remain available from the local cache after logout.
          </Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    gap: theme.spacing.lg,
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.background,
  },
  title: {
    color: theme.colors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  card: {
    gap: theme.spacing.lg,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  profileField: {
    gap: theme.spacing.xs,
  },
  areaHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  value: {
    color: theme.colors.text,
    fontSize: 16,
  },
  editButton: {
    minHeight: 36,
    paddingHorizontal: theme.spacing.md,
  },
  areaActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  areaAction: {
    flex: 1,
  },
  error: {
    color: theme.colors.danger,
    fontSize: 14,
  },
  cacheNote: {
    color: theme.colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
});
