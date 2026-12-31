import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '../lib/theme';

type SearchBarProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  onSubmitEditing?: () => void;
};

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
  accessibilityLabel = 'Search',
  onSubmitEditing,
}: SearchBarProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityElementsHidden importantForAccessibility="no" style={styles.searchIcon}>
        {'⌕'}
      </Text>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        returnKeyType="search"
        style={styles.input}
        value={value}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityLabel="Clear search"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => onChangeText('')}
          style={styles.clearButton}
        >
          <Text style={styles.clearLabel}>Clear</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  searchIcon: {
    color: theme.colors.primary,
    fontSize: 25,
    lineHeight: 28,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: 16,
  },
  clearButton: {
    padding: theme.spacing.xs,
  },
  clearLabel: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});
