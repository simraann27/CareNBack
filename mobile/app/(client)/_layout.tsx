import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { ScreenContainer } from '@/components/ScreenContainer';
import { StatusNotice } from '@/components/StatusNotice';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useAuth } from '@/hooks/useAuth';
import { resolveHighestRole } from '@/types/auth';

export default function ClientPortalLayout() {
  const { colors } = useAppTheme();
  const {
    session,
    sessionLoading,
    profileState,
    profileError,
    roles,
    roleState,
    roleError,
    refreshAccount,
    signOut,
  } = useAuth();

  if (sessionLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <View style={styles.center}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.statusText, { color: colors.textMuted }]}>
            Checking your session…
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (
    profileState === 'idle' ||
    profileState === 'loading' ||
    roleState === 'idle' ||
    roleState === 'loading'
  ) {
    return (
      <ScreenContainer scrollable={false}>
        <View style={styles.center}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.statusText, { color: colors.textMuted }]}>
            Verifying your profile and permissions…
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (profileState === 'error' || roleState === 'error') {
    return (
      <ScreenContainer scrollable={false}>
        <View style={styles.guardBox}>
          <StatusNotice
            kind="error"
            title="Could not verify account permissions"
            message={
              profileError ??
              roleError ??
              'Please retry checking your profile and client role.'
            }
          />
          <Button label="Retry" onPress={refreshAccount} />
          <Button
            label="Sign Out"
            variant="outline"
            onPress={() => void signOut()}
          />
        </View>
      </ScreenContainer>
    );
  }

  if (profileState === 'missing') {
    return (
      <ScreenContainer scrollable={false}>
        <View style={styles.guardBox}>
          <StatusNotice
            kind="error"
            title="Account profile missing"
            message="Your profile record is missing. Client portal access cannot be granted."
          />
          <Button label="Retry" onPress={refreshAccount} />
          <Button
            label="Sign Out"
            variant="outline"
            onPress={() => void signOut()}
          />
        </View>
      </ScreenContainer>
    );
  }

  const highestRole = resolveHighestRole(roles);
  if (highestRole === 'provider' || highestRole === 'agency_admin') {
    return <Redirect href="/(auth)/portal-unavailable" />;
  }

  if (!roles.includes('client')) {
    return (
      <ScreenContainer scrollable={false}>
        <View style={styles.guardBox}>
          <StatusNotice
            kind="error"
            title="Client access required"
            message="Your account does not have an active client role for this portal."
          />
          <Button label="Retry" onPress={refreshAccount} />
          <Button
            label="Sign Out"
            variant="outline"
            onPress={() => void signOut()}
          />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Overview',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="grid-outline"
              size={size}
              color={typeof color === 'string' ? color : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="journey"
        options={{
          title: 'Journey',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="compass-outline"
              size={size}
              color={typeof color === 'string' ? color : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: 'Services',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="layers-outline"
              size={size}
              color={typeof color === 'string' ? color : colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="person-outline"
              size={size}
              color={typeof color === 'string' ? color : colors.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  statusText: {
    fontSize: 14,
  },
  guardBox: {
    flex: 1,
    justifyContent: 'center',
    gap: 14,
  },
});
