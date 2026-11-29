import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { fonts, spacing, type Palette } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/auth';
import { ThemeProvider, useStyles, useTheme } from '@/context/theme';

function RootNavigator() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  const inAuthGroup = segments[0] === '(auth)';

  useEffect(() => {
    if (loading) return;
    if (!user && !inAuthGroup) {
      router.replace('/login');
      return;
    }
    if (user && inAuthGroup) {
      router.replace('/');
    }
  }, [user, loading, inAuthGroup, router]);

  if (loading) {
    return (
      <View style={styles.splash}>
        <Text style={styles.brand}>Booktopia</Text>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.serif, fontSize: 17 },
      }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="book/[id]" options={{ headerShown: true, title: 'Detalle' }} />
      <Stack.Screen name="friend/[uid]" options={{ headerShown: true, title: 'Biblioteca' }} />
      <Stack.Screen name="suggestions" options={{ headerShown: true, title: 'Sugeridos' }} />
      <Stack.Screen
        name="add-manual"
        options={{ headerShown: true, title: 'Añadir a mano', presentation: 'modal' }}
      />
    </Stack>
  );
}

function ThemedRoot() {
  const { colors, isDark } = useTheme();

  // El hueco que deja el sistema (transiciones, teclado) usa el fondo del modo activo.
  useEffect(() => {
    if (Platform.OS === 'android') {
      SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
    }
  }, [colors.background]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootNavigator />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ThemedRoot />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    splash: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.lg,
      backgroundColor: colors.background,
    },
    brand: {
      fontFamily: fonts.serif,
      fontSize: 34,
      color: colors.text,
    },
  });
