import { Redirect, Stack } from 'expo-router';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';

export default function AuthGroupLayout() {
  const { colors } = useAppTheme();
  const { session, sessionLoading, roleState, roles } = useAuth();

  if (
    !sessionLoading &&
    session &&
    roleState === 'ready' &&
    roles.includes('client')
  ) {
    return <Redirect href="/(client)" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot-password" />
    </Stack>
  );
}
