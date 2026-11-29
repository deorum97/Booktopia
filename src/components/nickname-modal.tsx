import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { ModalShell } from '@/components/modal-shell';
import { Button } from '@/components/ui';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { messageForError } from '@/lib/errors';
import { cleanNickname } from '@/lib/friends';

export function NicknameModal({
  visible,
  current,
  onClose,
  onSave,
}: {
  visible: boolean;
  current: string;
  onClose: () => void;
  onSave: (nickname: string) => Promise<void>;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const [value, setValue] = useState(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que se abre, parte del nickname actual y sin errores de la vez anterior.
  useEffect(() => {
    if (visible) {
      setValue(current);
      setError(null);
    }
  }, [visible, current]);

  const cleaned = cleanNickname(value);
  const canSave = cleaned.length > 0 && cleaned !== current && !busy;

  async function handleSave() {
    setBusy(true);
    setError(null);
    try {
      await onSave(cleaned);
      onClose();
    } catch (saveError) {
      setError(messageForError(saveError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell visible={visible} onClose={onClose} dismissible={!busy}>
      <Text style={styles.kicker}>TU NOMBRE EN BOOKTOPIA</Text>
      <Text style={styles.title}>Editar nickname</Text>

      <TextInput
        value={value}
        onChangeText={setValue}
        placeholder="tu_nickname"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        style={styles.input}
        accessibilityLabel="Nickname"
        onSubmitEditing={canSave ? handleSave : undefined}
        returnKeyType="done"
      />

      <Text style={styles.hint}>
        De 3 a 20 caracteres: letras, números, puntos, guiones o guiones bajos. Tus amigos
        podrán buscarte por él.
      </Text>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Button label="Cancelar" variant="secondary" onPress={onClose} disabled={busy} />
        <Button label="Guardar" onPress={handleSave} loading={busy} disabled={!canSave} />
      </View>
    </ModalShell>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    kicker: {
      fontSize: 11,
      letterSpacing: 1.2,
      fontWeight: '700',
      color: colors.accent,
    },
    title: {
      fontFamily: fonts.serif,
      fontSize: 24,
      color: colors.text,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
      fontSize: 16,
      color: colors.text,
      minHeight: 48,
    },
    hint: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.textMuted,
    },
    error: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.danger,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.xs,
    },
  });
