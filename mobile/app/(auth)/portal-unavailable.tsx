import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { BrandHeader } from '@/components/BrandHeader';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { SurfaceCard } from '@/components/SurfaceCard';
import { FONTS } from '@/constants/theme';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import { resolveHighestRole } from '@/types/auth';

export default function PortalUnavailableScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { roles, signOut } = useAuth();
  const activeRole = resolveHighestRole(roles);
  const roleLabel =
    activeRole === 'agency_admin'
      ? 'Agency Admin'
      : activeRole === 'provider'
        ? 'Service Provider'
        : 'Account';

  async function handleSignOut() {
    await signOut();
    router.replace('/(auth)/sign-in');
  }

  return (
    <ScreenContainer scrollable>
      <BrandHeader compact />

      <SurfaceCard tone="paper">
        <Text
          style={[
            styles.heading,
            { color: colors.text, fontFamily: FONTS.serif },
          ]}
        >
          {roleLabel} Mobile Portal Not Available
        </Text>
        <StatusNotice
          kind="info"
          message={`Your account is signed in with the ${roleLabel} role. Only the Client mobile portal is active in this release; please use the Care & Back web platform for ${roleLabel.toLowerCase()} workflows.`}
        />
        <View style={styles.actions}>
          <Button
            label="Explore Public Overview"
            variant="outline"
            onPress={() => router.replace('/(public)')}
          />
          <Button label="Sign Out" onPress={() => void handleSignOut()} />
        </View>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 23,
    fontWeight: '700',
  },
  actions: {
    gap: 10,
    marginTop: 6,
  },
});
