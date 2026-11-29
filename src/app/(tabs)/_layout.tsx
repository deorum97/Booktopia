import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { UpdateModal } from '@/components/update-modal';
import { WhatsNew } from '@/components/whats-new';
import { useTheme } from '@/context/theme';
import { useAppUpdate } from '@/hooks/use-app-update';
import { useWhatsNew } from '@/hooks/use-whats-new';

export default function TabsLayout() {
  // Con edge-to-edge la barra del sistema se dibuja encima de la app: la altura
  // fija anula el inset que añadiría la librería, así que lo sumamos nosotros.
  const insets = useSafeAreaInsets();
  const whatsNew = useWhatsNew();
  const appUpdate = useAppUpdate();
  const { colors } = useTheme();

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: 64 + insets.bottom,
            paddingTop: 6,
            paddingBottom: 8 + insets.bottom,
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Biblioteca',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="library-outline" size={size} color={color as string} />
            ),
          }}
        />
        <Tabs.Screen
          name="add"
          options={{
            title: 'Añadir',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="add-circle-outline" size={size} color={color as string} />
            ),
          }}
        />
        <Tabs.Screen
          name="friends"
          options={{
            title: 'Amigos',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="people-outline" size={size} color={color as string} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Perfil',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person-outline" size={size} color={color as string} />
            ),
          }}
        />
      </Tabs>

      <WhatsNew visible={whatsNew.visible} onClose={whatsNew.close} />
      {/* El aviso de versión nueva espera a que se cierre la ventana de novedades. */}
      <UpdateModal
        update={appUpdate.update}
        visible={appUpdate.visible && !whatsNew.visible}
        onDismiss={appUpdate.dismiss}
      />
    </>
  );
}
