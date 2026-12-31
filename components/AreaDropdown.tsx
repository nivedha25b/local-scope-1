import { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { theme } from '../lib/theme';

type AreaDropdownProps = {
  value: string;
  options: readonly string[];
  onSelect: (area: string) => void;
};

export function AreaDropdown({ value, options, onSelect }: AreaDropdownProps) {
  const [visible, setVisible] = useState(false);

  function selectArea(area: string) {
    onSelect(area);
    setVisible(false);
  }

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>Area</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: visible }}
          onPress={() => setVisible(true)}
          style={styles.trigger}
        >
          <Text style={styles.value}>{value}</Text>
          <Text style={styles.chevron}>⌄</Text>
        </Pressable>
      </View>
      <Modal
        animationType="fade"
        onRequestClose={() => setVisible(false)}
        transparent
        visible={visible}
      >
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityLabel="Close area selector"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Choose an area</Text>
            <FlatList
              data={options}
              keyExtractor={(area) => area}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: item === value }}
                  onPress={() => selectArea(item)}
                  style={[styles.option, item === value && styles.selectedOption]}
                >
                  <Text style={[styles.optionText, item === value && styles.selectedText]}>
                    {item}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: theme.spacing.sm,
  },
  label: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  trigger: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
  },
  value: {
    color: theme.colors.text,
    fontSize: 15,
  },
  chevron: {
    color: theme.colors.primary,
    fontSize: 20,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.xl,
    backgroundColor: 'rgba(45, 26, 29, 0.35)',
  },
  dialog: {
    maxHeight: '75%',
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  dialogTitle: {
    marginBottom: theme.spacing.md,
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  option: {
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.sm,
  },
  selectedOption: {
    backgroundColor: theme.colors.surfaceTint,
  },
  optionText: {
    color: theme.colors.text,
    fontSize: 15,
  },
  selectedText: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
});
