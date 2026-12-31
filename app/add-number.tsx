import { useEffect, useState } from 'react';
import { router, Stack } from 'expo-router';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppButton } from '../components/AppButton';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';
import { theme } from '../lib/theme';

type CustomNumber = {
  id: string;
  label: string;
  category: string;
  city: string | null;
  phone_number: string;
  created_at: string;
  updated_at: string;
};

function isCustomNumber(value: unknown): value is CustomNumber {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const number = value as Record<string, unknown>;
  return (
    typeof number.id === 'string' &&
    typeof number.label === 'string' &&
    typeof number.category === 'string' &&
    (number.city === null || typeof number.city === 'string') &&
    typeof number.phone_number === 'string' &&
    typeof number.created_at === 'string' &&
    typeof number.updated_at === 'string'
  );
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export default function AddNumberScreen() {
  const [userId, setUserId] = useState<string | null>(null);
  const [numbers, setNumbers] = useState<CustomNumber[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadNumbers() {
      setError(null);
      if (!isSupabaseConfigured) {
        setError('Configure Supabase to save custom numbers to your account.');
        setLoading(false);
        return;
      }

      try {
        const client = getSupabaseClient();
        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw new Error(sessionError.message);
        const currentUserId = sessionData.session?.user.id;
        if (!currentUserId) return;
        if (active) setUserId(currentUserId);

        const { data, error: queryError } = await client
          .from('custom_numbers')
          .select('*')
          .eq('user_id', currentUserId)
          .order('created_at', { ascending: false });
        if (queryError) throw new Error(queryError.message);
        if (!Array.isArray(data) || !data.every(isCustomNumber)) {
          throw new Error('Supabase returned invalid custom numbers.');
        }
        if (active) setNumbers(data);
      } catch (loadError: unknown) {
        if (active) setError(errorMessage(loadError, 'Could not load custom numbers.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadNumbers();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function reloadNumbers() {
    setReloadKey((key) => key + 1);
  }

  async function saveNumber() {
    const trimmedName = name.trim();
    const trimmedCategory = category.trim();
    const trimmedArea = area.trim();
    const digits = phone.replace(/\D/g, '');

    if (!trimmedName || !trimmedCategory || !trimmedArea) {
      Alert.alert('Missing details', 'Enter a name, category, and area.');
      return;
    }
    if (!/^\d{10}$/.test(digits)) {
      Alert.alert('Invalid phone number', 'Enter a valid 10-digit phone number.');
      return;
    }
    if (!userId) {
      Alert.alert(
        'Sign in required',
        'Sign in to save custom numbers to your account.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign in', onPress: () => router.push('/login') },
        ],
      );
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const client = getSupabaseClient();
      const values = {
        label: trimmedName,
        category: trimmedCategory,
        city: trimmedArea,
        phone_number: digits,
      };
      const result = editingId
        ? await client
          .from('custom_numbers')
          .update(values)
          .eq('id', editingId)
          .eq('user_id', userId)
          .select('*')
          .single()
        : await client
          .from('custom_numbers')
          .insert({
            user_id: userId,
            ...values,
          })
          .select('*')
          .single();
      if (result.error) throw new Error(result.error.message);
      if (!isCustomNumber(result.data)) {
        throw new Error('Supabase returned invalid custom number data.');
      }

      if (editingId) {
        setNumbers((current) =>
          current.map((number) => (number.id === editingId ? result.data : number)),
        );
        Alert.alert('Custom number updated', 'Your changes have been saved.');
      } else {
        setNumbers((current) => [result.data, ...current]);
        Alert.alert('Custom number saved', 'Your number is now tagged as Custom.');
      }
      clearForm();
    } catch (saveError: unknown) {
      setError(errorMessage(saveError, 'Could not save this number.'));
    } finally {
      setSaving(false);
    }
  }

  function clearForm() {
    setEditingId(null);
    setName('');
    setCategory('');
    setArea('');
    setPhone('');
  }

  function startEditing(number: CustomNumber) {
    setEditingId(number.id);
    setName(number.label);
    setCategory(number.category);
    setArea(number.city ?? '');
    setPhone(number.phone_number);
    setError(null);
  }

  async function deleteNumber(number: CustomNumber) {
    if (!userId || deletingId) return;

    setDeletingId(number.id);
    setError(null);
    try {
      const { error: deleteError } = await getSupabaseClient()
        .from('custom_numbers')
        .delete()
        .eq('id', number.id)
        .eq('user_id', userId);
      if (deleteError) throw new Error(deleteError.message);

      setNumbers((current) => current.filter((item) => item.id !== number.id));
      if (editingId === number.id) clearForm();
    } catch (deleteError: unknown) {
      setError(errorMessage(deleteError, 'Could not delete this number.'));
    } finally {
      setDeletingId(null);
    }
  }

  function confirmDelete(number: CustomNumber) {
    Alert.alert(
      'Delete custom number?',
      `Delete ${number.label}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => void deleteNumber(number),
        },
      ],
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Add a number' }} />
      {loading ? (
        <LoadingState label="Loading your custom numbers..." />
      ) : !userId ? (
        <EmptyState
          title={error ? 'Could not load your account' : 'Sign in to add a number'}
          description={error ?? 'Custom numbers are saved to your account.'}
          actionLabel={error && isSupabaseConfigured ? 'Retry' : 'Sign in'}
          onAction={error && isSupabaseConfigured
            ? reloadNumbers
            : () => router.push('/login')}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>
            {editingId ? 'Edit custom number' : 'Add a custom number'}
          </Text>
          <Text style={styles.subtitle}>
            {editingId ? 'Update your saved contact details.' : 'Save a local contact to your account.'}
          </Text>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Name</Text>
              <TextInput
                accessibilityLabel="Name"
                onChangeText={setName}
                placeholder="e.g. Neighborhood clinic"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
                value={name}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Category</Text>
              <TextInput
                accessibilityLabel="Category"
                onChangeText={setCategory}
                placeholder="e.g. Clinic, electrician"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
                value={category}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Area</Text>
              <TextInput
                accessibilityLabel="Area"
                onChangeText={setArea}
                placeholder="e.g. Cuddalore"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
                value={area}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Phone number</Text>
              <TextInput
                accessibilityLabel="10-digit phone number"
                keyboardType="phone-pad"
                onChangeText={setPhone}
                placeholder="10-digit number"
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
                value={phone}
              />
            </View>
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            <AppButton
              title={editingId ? 'Save changes' : 'Save number'}
              loading={saving}
              onPress={() => void saveNumber()}
            />
            {editingId ? (
              <AppButton
                title="Cancel edit"
                variant="outline"
                disabled={saving}
                onPress={clearForm}
              />
            ) : null}
          </View>

          <Text style={styles.sectionTitle}>Saved custom numbers</Text>
          {numbers.length === 0 ? (
            <EmptyState
              title={error ? 'Custom numbers unavailable' : 'No custom numbers yet'}
              description={error ?? 'Your custom numbers will appear here after you add one.'}
              actionLabel={error ? 'Retry' : undefined}
              onAction={error ? reloadNumbers : undefined}
            />
          ) : (
            <View style={styles.numberList}>
              {numbers.map((number) => (
                <View key={number.id} style={styles.numberCard}>
                  <View style={styles.numberHeading}>
                    <Text style={styles.numberName}>{number.label}</Text>
                    <Text style={styles.customTag}>CUSTOM</Text>
                  </View>
                  <Text style={styles.numberMeta}>
                    {number.category} · {number.city ?? 'Area not set'}
                  </Text>
                  <Text style={styles.phone}>{number.phone_number}</Text>
                  <View style={styles.numberActions}>
                    <AppButton
                      title="Edit"
                      variant="outline"
                      disabled={saving || Boolean(deletingId)}
                      onPress={() => startEditing(number)}
                      style={styles.numberAction}
                    />
                    <AppButton
                      title="Delete"
                      variant="outline"
                      loading={deletingId === number.id}
                      disabled={saving || Boolean(deletingId && deletingId !== number.id)}
                      onPress={() => confirmDelete(number)}
                      style={styles.numberAction}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    backgroundColor: theme.colors.background,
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
  form: {
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  field: {
    gap: theme.spacing.xs,
  },
  label: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    color: theme.colors.text,
    fontSize: 16,
  },
  error: {
    color: theme.colors.danger,
    fontSize: 14,
  },
  sectionTitle: {
    marginTop: theme.spacing.md,
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  numberList: {
    gap: theme.spacing.md,
  },
  numberCard: {
    gap: theme.spacing.xs,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  numberHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  numberName: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  customTag: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceTint,
    color: theme.colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  numberMeta: {
    color: theme.colors.textMuted,
    fontSize: 14,
  },
  phone: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: '600',
  },
  numberActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  numberAction: {
    flex: 1,
  },
});
