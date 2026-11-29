import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BookCover } from '@/components/book';
import { ModalShell } from '@/components/modal-shell';
import { Button, TextField } from '@/components/ui';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import type { BookPatch } from '@/hooks/use-book-mutations';
import { pickCoverFromGallery } from '@/lib/cover';
import { messageForError } from '@/lib/errors';
import type { Book } from '@/types/book';

export function BookEditModal({
  visible,
  book,
  onClose,
  onSave,
}: {
  visible: boolean;
  book: Book | undefined;
  onClose: () => void;
  onSave: (values: BookPatch) => Promise<void>;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [synopsis, setSynopsis] = useState('');
  const [cover, setCover] = useState('');
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que se abre, parte de lo que tiene el libro ahora.
  useEffect(() => {
    if (visible && book) {
      setSynopsis(book.synopsis ?? '');
      setCover(book.coverUrl ?? '');
      setError(null);
    }
  }, [visible, book]);

  const dirty =
    !!book && (synopsis.trim() !== (book.synopsis ?? '').trim() || cover !== (book.coverUrl ?? ''));

  async function handlePick() {
    setPicking(true);
    setError(null);
    try {
      const result = await pickCoverFromGallery();
      if (result.kind === 'picked') {
        setCover(result.cover);
      } else if (result.kind === 'denied') {
        Alert.alert(
          'Permiso necesario',
          'Necesitamos acceso a tus fotos para usar una imagen como portada.'
        );
      } else if (result.kind === 'error') {
        Alert.alert('No se pudo usar la imagen', 'Prueba con otra foto de la galería.');
      }
    } finally {
      setPicking(false);
    }
  }

  async function handleSave() {
    setBusy(true);
    setError(null);
    try {
      await onSave({ synopsis: synopsis.trim(), coverUrl: cover.trim() || null });
      onClose();
    } catch (saveError) {
      setError(messageForError(saveError));
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || picking;

  return (
    <ModalShell visible={visible} onClose={onClose} dismissible={!disabled}>
      <Text style={styles.kicker}>TU EJEMPLAR</Text>
      <Text style={styles.title}>Editar portada y sinopsis</Text>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.coverRow}>
          <BookCover uri={cover || null} title={book?.title ?? 'Portada'} width={64} />
          <View style={styles.coverActions}>
            <Pressable
              onPress={handlePick}
              disabled={disabled}
              accessibilityRole="button"
              style={({ pressed }) => [styles.smallButton, pressed ? styles.pressed : null]}>
              <Ionicons name="image-outline" size={16} color={colors.accent} />
              <Text style={styles.smallButtonLabel}>
                {picking ? 'Procesando…' : 'Elegir foto'}
              </Text>
            </Pressable>
            {cover ? (
              <Pressable
                onPress={() => setCover('')}
                disabled={disabled}
                accessibilityRole="button"
                style={styles.smallButtonGhost}>
                <Text style={styles.smallButtonGhostLabel}>Quitar portada</Text>
              </Pressable>
            ) : null}
            <Text style={styles.hint}>También puedes pegar la URL de una imagen.</Text>
          </View>
        </View>

        <TextField
          value={cover.startsWith('data:') ? '' : cover}
          onChangeText={setCover}
          placeholder="https://…/portada.jpg"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          editable={!disabled}
          onFocus={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
        />

        <TextField
          label="Sinopsis"
          value={synopsis}
          onChangeText={setSynopsis}
          placeholder="De qué va el libro…"
          multiline
          numberOfLines={6}
          style={styles.multiline}
          editable={!disabled}
          // Al escribir la sinopsis, la ventana se desplaza para que el texto quede a la vista.
          onFocus={() => scrollRef.current?.scrollToEnd({ animated: true })}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>

      <View style={styles.actions}>
        <Button label="Cancelar" variant="secondary" onPress={onClose} disabled={disabled} />
        <Button
          label="Guardar"
          onPress={handleSave}
          loading={busy}
          disabled={disabled || !dirty}
        />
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
      fontSize: 22,
      color: colors.text,
    },
    scroll: {
      maxHeight: 420,
      flexShrink: 1,
    },
    scrollContent: {
      gap: spacing.md,
      paddingBottom: spacing.xs,
    },
    coverRow: {
      flexDirection: 'row',
      gap: spacing.md,
      alignItems: 'flex-start',
    },
    coverActions: {
      flex: 1,
      gap: spacing.sm,
    },
    smallButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      alignSelf: 'flex-start',
      paddingVertical: 8,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      minHeight: 40,
    },
    smallButtonLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.accent,
    },
    smallButtonGhost: {
      alignSelf: 'flex-start',
      paddingVertical: 4,
    },
    smallButtonGhostLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textMuted,
    },
    hint: {
      fontSize: 11,
      lineHeight: 16,
      color: colors.textMuted,
    },
    multiline: {
      minHeight: 120,
      textAlignVertical: 'top',
      paddingTop: 12,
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
    pressed: {
      opacity: 0.8,
    },
  });
