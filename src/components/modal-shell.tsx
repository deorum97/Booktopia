import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, type Palette } from '@/constants/theme';
import { useStyles } from '@/context/theme';

/**
 * Andamiaje común de los modales: la ventana, el fondo que cierra al tocar y la tarjeta
 * centrada. `behavior="padding"` también en Android: sin esto el teclado tapa los campos.
 */
export function ModalShell({
  visible,
  onClose,
  dismissible = true,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  /** Si es false, tocar fuera de la tarjeta no cierra (por ejemplo mientras se guarda). */
  dismissible?: boolean;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles(makeStyles);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismissible ? onClose : undefined}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
        />
        <View style={[styles.card, { marginVertical: Math.max(insets.bottom, spacing.lg) }]}>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      // Centrado: el modal queda en medio de la pantalla, no pegado abajo.
      justifyContent: 'center',
      backgroundColor: colors.overlay,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xl,
    },
    card: {
      backgroundColor: colors.background,
      borderRadius: radius.lg,
      padding: spacing.xl,
      gap: spacing.md,
      maxHeight: '100%',
    },
  });
