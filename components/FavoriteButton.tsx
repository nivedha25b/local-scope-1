import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { theme } from '../lib/theme';

type FavoriteButtonProps = {
  isFavorite: boolean;
  loading?: boolean;
  onPress: () => void;
};

export function FavoriteButton({
  isFavorite,
  loading = false,
  onPress,
}: FavoriteButtonProps) {
  return (
    <Pressable
      accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: loading, selected: isFavorite }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && !loading && styles.pressed]}
    >
      {loading ? (
        <ActivityIndicator color={theme.colors.primary} />
      ) : (
        <Text style={[styles.heart, isFavorite && styles.selected]}>{isFavorite ? '♥' : '♡'}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  pressed: {
    opacity: 0.75,
  },
  heart: {
    color: theme.colors.textMuted,
    fontSize: 28,
    lineHeight: 34,
  },
  selected: {
    color: theme.colors.primary,
  },
});
