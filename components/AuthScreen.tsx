import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AppButton } from './AppButton';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';
import { theme } from '../lib/theme';

type AuthMode = 'login' | 'signup';

type AuthScreenProps = {
  mode: AuthMode;
};

export function AuthScreen({ mode }: AuthScreenProps) {
  const router = useRouter();
  const isSignup = mode === 'signup';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setNotice(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError('Enter your email and password.');
      return;
    }
    if (isSignup && password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    if (isSignup && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      if (isSignup) {
        const { data, error: authError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
        });
        if (authError) {
          setError(authError.message);
        } else if (data.session) {
          router.replace('/(tabs)');
        } else {
          setPassword('');
          setConfirmPassword('');
          setNotice('Check your email to confirm your account, then continue with login.');
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (authError) {
          setError(authError.message);
        } else {
          router.replace('/(tabs)');
        }
      }
    } catch (authError: unknown) {
      setError(authError instanceof Error ? authError.message : 'Authentication failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandMark}>
            <Text style={styles.brandInitial}>L</Text>
          </View>
          <Text style={styles.brand}>Local Scope</Text>
          <Text style={styles.heading}>{isSignup ? 'Create your account' : 'Welcome back'}</Text>
          <Text style={styles.subtitle}>
            {isSignup ? 'Sign up with your email to save services and favorites.' : 'Sign in to access your saved services.'}
          </Text>

          <View style={styles.form}>
            {!isSupabaseConfigured ? (
              <Text accessibilityRole="alert" style={styles.notice}>
                Add your Supabase URL and anon key to the root .env file to enable email login.
              </Text>
            ) : null}
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            {notice ? <Text accessibilityRole="alert" style={styles.notice}>{notice}</Text> : null}

            <Text style={styles.label}>Email</Text>
            <TextInput
              accessibilityLabel="Email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              editable={!submitting}
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={theme.colors.textMuted}
              selectionColor={theme.colors.primary}
              style={styles.input}
              textContentType="emailAddress"
              value={email}
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              accessibilityLabel="Password"
              autoCapitalize="none"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              editable={!submitting}
              onChangeText={setPassword}
              placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'}
              placeholderTextColor={theme.colors.textMuted}
              secureTextEntry
              selectionColor={theme.colors.primary}
              style={styles.input}
              textContentType={isSignup ? 'newPassword' : 'password'}
              value={password}
            />

            {isSignup ? (
              <>
                <Text style={styles.label}>Confirm password</Text>
                <TextInput
                  accessibilityLabel="Confirm password"
                  autoCapitalize="none"
                  autoComplete="new-password"
                  editable={!submitting}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter your password"
                  placeholderTextColor={theme.colors.textMuted}
                  secureTextEntry
                  selectionColor={theme.colors.primary}
                  style={styles.input}
                  textContentType="newPassword"
                  value={confirmPassword}
                />
              </>
            ) : null}

            <AppButton
              title={isSignup ? 'Create account' : 'Continue with login'}
              loading={submitting}
              onPress={() => void submit()}
              style={styles.submitButton}
            />

            <Pressable
              accessibilityRole="link"
              disabled={submitting}
              onPress={() => router.push(isSignup ? '/login' : '/signup')}
              style={styles.textAction}
            >
              <Text style={styles.actionText}>
                {isSignup ? 'Already have an account? Continue with login' : "New here? Create an account"}
              </Text>
            </Pressable>

            <View style={styles.separator}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>OR</Text>
              <View style={styles.separatorLine} />
            </View>

            <AppButton
              title="Continue as guest"
              variant="outline"
              disabled={submitting}
              onPress={() => router.replace('/(tabs)')}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xxl,
  },
  brandMark: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
  },
  brandInitial: {
    color: theme.colors.onPrimary,
    fontSize: 24,
    fontWeight: '800',
  },
  brand: {
    marginTop: theme.spacing.sm,
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.6,
  },
  heading: {
    marginTop: theme.spacing.xl,
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    marginTop: theme.spacing.sm,
    color: theme.colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  form: {
    marginTop: theme.spacing.xl,
    gap: theme.spacing.sm,
  },
  label: {
    marginTop: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 50,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    color: theme.colors.text,
    fontSize: 16,
  },
  error: {
    padding: theme.spacing.md,
    borderRadius: theme.radius.sm,
    backgroundColor: '#FCE8EB',
    color: theme.colors.danger,
    fontSize: 14,
  },
  notice: {
    padding: theme.spacing.md,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceTint,
    color: theme.colors.primaryPressed,
    fontSize: 14,
    lineHeight: 20,
  },
  submitButton: {
    marginTop: theme.spacing.md,
  },
  textAction: {
    alignSelf: 'center',
    paddingVertical: theme.spacing.sm,
  },
  actionText: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginVertical: theme.spacing.sm,
  },
  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  separatorText: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
});
