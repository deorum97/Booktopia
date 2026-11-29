import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ModalShell } from '@/components/modal-shell';
import { Button, TextField } from '@/components/ui';
import { fonts, spacing, type Palette } from '@/constants/theme';
import { useStyles } from '@/context/theme';
import { messageForError } from '@/lib/errors';

/** Nombre para crear o renombrar una carpeta. */
export function FolderNameModal({
  visible,
  title,
  submitLabel,
  initialName = '',
  onClose,
  onSubmit,
}: {
  visible: boolean;
  title: string;
  submitLabel: string;
  initialName?: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<boolean>;
}) {
  const styles = useStyles(makeStyles);
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que se abre, parte del nombre actual (o vacío si es nueva).
  useEffect(() => {
    if (visible) {
      setName(initialName);
      setError(null);
    }
  }, [visible, initialName]);

  const clean = name.trim();

  async function handleSubmit() {
    if (!clean) return;
    setBusy(true);
    setError(null);
    try {
      const ok = await onSubmit(clean);
      if (ok) onClose();
      else setError('No se pudo guardar el nombre. Inténtalo otra vez.');
    } catch (submitError) {
      setError(messageForError(submitError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell visible={visible} onClose={onClose} dismissible={!busy}>
      <Text style={styles.kicker}>CARPETAS</Text>
      <Text style={styles.title}>{title}</Text>

      <TextField
        value={name}
        onChangeText={setName}
        placeholder="Novela negra, pendientes de verano…"
        autoFocus
        maxLength={40}
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
        editable={!busy}
        accessibilityLabel="Nombre de la carpeta"
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Button label="Cancelar" variant="secondary" onPress={onClose} disabled={busy} />
        <Button
          label={submitLabel}
          onPress={handleSubmit}
          loading={busy}
          disabled={busy || !clean}
        />
      </View>

      <Pressable
        onPress={onClose}
        hitSlop={8}
        disabled={busy}
        style={styles.close}
        accessibilityLabel="Cerrar ventana">
        <Text style={styles.closeLabel}>Cerrar</Text>
      </Pressable>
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
      fontSize: 22,
      color: colors.text,
    },
    error: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.danger,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    close: {
      alignSelf: 'center',
      paddingVertical: spacing.xs,
    },
    closeLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textMuted,
    },
  });