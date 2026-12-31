import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CallButton } from '../../components/CallButton';
import { theme } from '../../lib/theme';

const emergencyContacts = [
  { number: '100', service: 'Police' },
  { number: '101', service: 'Fire' },
  { number: '108', service: 'Ambulance' },
] as const;

export default function SosScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>EMERGENCY</Text>
      <Text style={styles.title}>SOS</Text>
      <Text style={styles.description}>
        For immediate help, tap a number to open your phone dialer.
      </Text>

      <View style={styles.primaryAction}>
        <CallButton
          phoneNumber="112"
          title="SOS"
          prominent
          style={styles.sosButton}
          labelStyle={styles.sosLabel}
        />
        <Text style={styles.primaryNumber}>Call 112</Text>
        <Text style={styles.primaryDescription}>Emergency response</Text>
      </View>

      <Text style={styles.sectionTitle}>Emergency numbers</Text>
      <View style={styles.contactList}>
        {emergencyContacts.map((contact) => (
          <View key={contact.number} style={styles.contactCard}>
            <View style={styles.contactInfo}>
              <Text style={styles.contactService}>{contact.service}</Text>
              <Text style={styles.contactNumber}>{contact.number}</Text>
            </View>
            <CallButton phoneNumber={contact.number} title="Call" />
          </View>
        ))}
      </View>
    </ScrollView>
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
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: {
    color: theme.colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  description: {
    color: theme.colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  primaryAction: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginVertical: theme.spacing.xl,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sosButton: {
    width: 168,
    height: 168,
    minHeight: 168,
    borderRadius: theme.radius.pill,
  },
  sosLabel: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 1,
  },
  primaryNumber: {
    color: theme.colors.text,
    fontSize: 21,
    fontWeight: '800',
  },
  primaryDescription: {
    color: theme.colors.textMuted,
    fontSize: 14,
  },
  sectionTitle: {
    marginTop: theme.spacing.sm,
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  contactList: {
    gap: theme.spacing.md,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  contactInfo: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  contactService: {
    color: theme.colors.textMuted,
    fontSize: 14,
  },
  contactNumber: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
});
