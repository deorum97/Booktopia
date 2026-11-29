import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { ModalShell } from '@/components/modal-shell';
import { Button } from '@/components/ui';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import type { Book } from '@/types/book';
import type { Folder } from '@/types/folder';

/**
 * Se abre manteniendo pulsado un libro: toca una carpeta para meterlo o sacarlo,
 * o crea una carpeta nueva con el libro ya dentro.
 */
export function FolderPickerModal({
  visible,
  book,
  folders,
  onClose,
  onToggle,
  onCreate,
}: {
  visible: boolean;
  book: Book | null;
  folders: Folder[];
  onClose: () => void;
  onToggle: (folder: Folder) => Promise<boolean>;
  onCreate: (name: string) => Promise<boolean>;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const [busyFolder, setBusyFolder] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que se abre, empieza limpia con el libro nuevo.
  useEffect(() => {
    if (visible) {
      setBusyFolder(null);
      setCreating(false);
      setName('');
      setError(null);
    }
  }, [visible, book?.id]);

  const busy = creatingBusy || busyFolder !== null;
  const clean = name.trim();

  async function handleToggle(folder: Folder) {
    if (!book || busy) return;
    setBusyFolder(folder.id);
    setError(null);
    try {
      if (!(await onToggle(folder))) setError('No se pudo actualizar la carpeta. Inténtalo otra vez.');
    } finally {
      setBusyFolder(null);
    }
  }

  async function handleCreate() {
    if (!clean || busy) return;
    setCreatingBusy(true);
    setError(null);
    try {
      if (await onCreate(clean)) {
        setName('');
        setCreating(false);
      } else {
        setError('No se pudo crear la carpeta. Inténtalo otra vez.');
      }
    } finally {
      setCreatingBusy(false);
    }
  }

  return (
    <ModalShell visible={visible} onClose={onClose} dismissible={!busy}>
      <Text style={styles.kicker}>CARPETAS</Text>
      <Text style={styles.title}>Meter en una carpeta</Text>
      <Text numberOfLines={2} style={styles.subtitle}>
        {book ? `«${book.title}»` : ''} · toca para meterlo o sacarlo
      </Text>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {folders.length ? (
          folders.map((folder) => {
            const inside = book ? folder.bookIds.includes(book.id) : false;
            const working = busyFolder === folder.id;
            return (
              <Pressable
                key={folder.id}
                onPress={() => handleToggle(folder)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityState={{ selected: inside }}
                accessibilityLabel={
                  inside
                    ? `Sacar de la carpeta ${folder.name}`
                    : `Meter en la carpeta ${folder.name}`
                }
                style={({ pressed }) => [
                  styles.row,
                  inside ? styles.rowActive : null,
                  pressed ? styles.pressed : null,
                ]}>
                <Ionicons
                  name={inside ? 'folder' : 'folder-outline'}
                  size={18}
                  color={colors.accent}
                />
                <Text numberOfLines={1} style={styles.rowLabel}>
                  {folder.name}
                </Text>
                {working ? (
                  <Ionicons name="ellipsis-horizontal" size={16} color={colors.textMuted} />
                ) : inside ? (
                  <View style={styles.check}>
                    <Ionicons name="checkmark" size={14} color={colors.onAccent} />
                  </View>
                ) : (
                  <Ionicons name="add" size={16} color={colors.textMuted} />
                )}
              </Pressable>
            );
          })
        ) : (
          <Text style={styles.hint}>
            Todavía no tienes carpetas. Crea una aquí mismo y el libro entra dentro.
          </Text>
        )}
      </ScrollView>

      {creating ? (
        <View style={styles.createRow}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nombre de la carpeta"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            autoFocus
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={handleCreate}
            editable={!creatingBusy}
            accessibilityLabel="Nombre de la carpeta nueva"
          />
          <Button
            label="Crear"
            onPress={handleCreate}
            loading={creatingBusy}
            disabled={!clean || busyFolder !== null}
          />
        </View>
      ) : (
        <Pressable
          onPress={() => setCreating(true)}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="Crear una carpeta nueva con este libro"
          style={({ pressed }) => [styles.newRow, pressed ? styles.pressed : null]}>
          <Ionicons name="add-circle-outline" size={18} color={colors.accent} />
          <Text style={styles.newLabel}>Nueva carpeta con este libro</Text>
        </Pressable>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button label="Hecho" variant="secondary" onPress={onClose} disabled={busy} />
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
    subtitle: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    list: {
      flexShrink: 1,
      maxHeight: 320,
    },
    listContent: {
      gap: spacing.sm,
      paddingVertical: 2,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: 12,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      minHeight: 48,
    },
    rowActive: {
      backgroundColor: colors.accentSoft,
      borderColor: colors.accent,
    },
    rowLabel: {
      flex: 1,
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    check: {
      width: 22,
      height: 22,
      borderRadius: radius.pill,
      backgroundColor: colors.accentFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    newRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: 12,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.accentSoft,
      minHeight: 48,
    },
    newLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.accent,
    },
    createRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    input: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
      fontSize: 15,
      color: colors.text,
      minHeight: 48,
    },
    hint: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
    error: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.danger,
    },
    pressed: {
      opacity: 0.8,
    },
  });