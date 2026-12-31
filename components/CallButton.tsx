import { useState } from 'react';
import { Alert, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import * as Linking from 'expo-linking';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';
import { AppButton } from './AppButton';

type CallButtonProps = {
  phoneNumber: string;
  serviceId?: string;
  customNumberId?: string;
  title?: string;
  prominent?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  onCallLogged?: () => void;
};

export function CallButton({
  phoneNumber,
  serviceId,
  customNumberId,
  title = 'Call',
  prominent = false,
  style,
  labelStyle,
  onCallLogged,
}: CallButtonProps) {
  const [opening, setOpening] = useState(false);

  async function openDialer() {
    const dialableNumber = phoneNumber.replace(/[^\d+]/g, '');
    if (!/^\+?\d{3,15}$/.test(dialableNumber)) {
      Alert.alert('Invalid phone number', 'This service does not have a usable phone number.');
      return;
    }

    setOpening(true);
    try {
      try {
        await Linking.openURL(`tel:${dialableNumber}`);
      } catch (error: unknown) {
        Alert.alert(
          'Could not open the dialer',
          error instanceof Error ? error.message : 'Try calling this number from your phone app.',
        );
        return;
      }

      if (!isSupabaseConfigured) return;

      const client = getSupabaseClient();
      const { data, error: sessionError } = await client.auth.getSession();
      if (sessionError) throw new Error(sessionError.message);
      if (!data.session) return;

      const callLog = {
        user_id: data.session.user.id,
        phone_number: dialableNumber,
        outcome: 'initiated' as const,
        ...(serviceId ? { service_id: serviceId } : {}),
        ...(customNumberId ? { custom_number_id: customNumberId } : {}),
      };
      const { error: logError } = await client.from('call_logs').insert(callLog);
      if (logError) throw new Error(logError.message);
      onCallLogged?.();
    } catch (error: unknown) {
      Alert.alert(
        'Call started, but not saved',
        error instanceof Error ? error.message : 'Could not save this call to your history.',
      );
    } finally {
      setOpening(false);
    }
  }

  return (
    <AppButton
      title={title}
      variant={prominent ? 'primary' : 'secondary'}
      loading={opening}
      onPress={() => void openDialer()}
      style={style}
      labelStyle={labelStyle}
    />
  );
}
