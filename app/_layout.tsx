import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { theme } from '../lib/theme';

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.root}>
      <Stack screenOptions={{ headerShown: false }} />
      {showSplash ? (
        <View accessibilityViewIsModal style={styles.splash}>
          <Image source={require('../assets/icon.png')} style={styles.icon} />
          <Text style={styles.brand}>LocalScope</Text>
          <Text style={styles.tagline}>Help in one tap</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  splash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
  },
  icon: {
    width: 144,
    height: 144,
    marginBottom: theme.spacing.lg,
  },
  brand: {
    color: theme.colors.primary,
    fontSize: 32,
    fontWeight: '800',
  },
  tagline: {
    marginTop: theme.spacing.sm,
    color: theme.colors.textMuted,
    fontSize: 16,
  },
});
