import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ModalShell } from '@/components/modal-shell';
import { Button } from '@/components/ui';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles } from '@/context/theme';

/** Confirmación en la app (en la web Alert.alert no muestra nada). */
export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  danger = false,
  busy = false,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const styles = useStyles(makeStyles);

  return (
    <ModalShell visible={visible} onClose={onClose} dismissible={!busy}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      <View style={styles.actions}>
        <Button label={cancelLabel} variant="secondary" onPress={onClose} disabled={busy} />
        <Pressable
          onPress={onConfirm}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={confirmLabel}
          style={({ pressed }) => [
            styles.confirm,
            danger ? styles.confirmDanger : null,
            pressed ? styles.pressed : null,
            busy ? styles.disabled : null,
          ]}>
          <Text style={[styles.confirmLabel, danger ? styles.confirmLabelDanger : null]}>
            {confirmLabel}
          </Text>
        </Pressable>
      </View>
    </ModalShell>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    title: {
      fontFamily: fonts.serif,
      fontSize: 22,
      color: colors.text,
    },
    message: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    confirm: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.md,
      backgroundColor: colors.accentFill,
      minHeight: 48,
    },
    confirmDanger: {
      backgroundColor: colors.dangerSoft,
    },
    confirmLabel: {
      fontSize: 15,
      fontWeight: '600',
      color: colors.onAccent,
    },
    confirmLabelDanger: {
      color: colors.danger,
    },
    pressed: {
      opacity: 0.85,
    },
    disabled: {
      opacity: 0.5,
    },
  });