import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookCover, StarRating } from '@/components/book';
import { BookEditModal } from '@/components/book-edit-modal';
import { FolderNameModal } from '@/components/folder-name-modal';
import { SuggestModal } from '@/components/suggest-modal';
import { Button, Loading, Notice } from '@/components/ui';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { useAuth } from '@/context/auth';
import { useBookMutations, type BookPatch } from '@/hooks/use-book-mutations';
import { useBooks } from '@/hooks/use-books';
import { useFolderMutations } from '@/hooks/use-folder-mutations';
import { useFolders } from '@/hooks/use-folders';
import { useFriends } from '@/hooks/use-friends';
import { useSuggestions } from '@/hooks/use-suggestions';
import { isSameBook, updateBook } from '@/lib/books';
import { formatDate, ratingLabel } from '@/lib/format';
import { sendSuggestion } from '@/lib/suggestions';
import type { Folder } from '@/types/folder';

export default function BookDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, nickname } = useAuth();
  const { books, loading, error } = useBooks(user?.uid);
  const { folders } = useFolders(user?.uid);
  const { friends } = useFriends(user?.uid);
  const { suggestions } = useSuggestions(user?.uid);
  const { update, remove } = useBookMutations();
  const { create: createFolder, addBook, removeBook } = useFolderMutations();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [movingFolder, setMovingFolder] = useState<string | null>(null);
  const [suggesting, setSuggesting] = useState(false);

  const book = books.find((item) => item.id === id);
  const isRead = book?.status === 'read';

  const acceptedFriends = friends.filter((friend) => friend.status === 'accepted');

  // A quién se lo he mandado ya, para no repetirlo desde el modal.
  const suggestedTo = useMemo(
    () =>
      book
        ? suggestions
            .filter(
              (suggestion) =>
                suggestion.direction === 'sent' &&
                isSameBook(book, {
                  sourceId: suggestion.book.sourceId,
                  title: suggestion.book.title,
                  authors: suggestion.book.authors,
                })
            )
            .map((suggestion) => suggestion.personUid)
        : [],
    [book, suggestions]
  );

  // Pequeño rebote del botón de estado al pasar de pendiente a leído y al revés.
  const statusScale = useSharedValue(1);
  const previousRead = useRef(isRead);
  useEffect(() => {
    if (previousRead.current !== isRead) {
      previousRead.current = isRead;
      statusScale.value = withSequence(
        withTiming(0.97, { duration: 90 }),
        withSpring(1, { damping: 14, stiffness: 240 })
      );
    }
  }, [isRead, statusScale]);

  const statusScaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: statusScale.value }],
  }));

  async function patch(values: BookPatch) {
    if (!book) return;
    setBusy(true);
    try {
      await update(book.id, values);
    } finally {
      setBusy(false);
    }
  }

  async function saveEdits(values: BookPatch) {
    if (!book || !user) return;
    await updateBook(user.uid, book.id, values);
  }

  /** Meter o sacar el libro de una carpeta; nunca lo quita de la biblioteca. */
  async function toggleFolder(folder: Folder) {
    if (!book) return;
    setMovingFolder(folder.id);
    try {
      if (folder.bookIds.includes(book.id)) await removeBook(folder.id, book.id);
      else await addBook(folder.id, book.id);
    } finally {
      setMovingFolder(null);
    }
  }

  async function createFolderWithBook(name: string): Promise<boolean> {
    if (!book) return false;
    const folderId = await createFolder(name);
    if (!folderId) return false;
    return addBook(folderId, book.id);
  }

  function confirmDelete() {
    if (!book) return;
    Alert.alert('Quitar libro', `¿Seguro que quieres quitar «${book.title}» de tu biblioteca?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: async () => {
          if (await remove(book.id)) router.back();
        },
      },
    ]);
  }

  if (loading && !book) {
    return (
      <>
        <Stack.Screen options={{ title: 'Detalle' }} />
        <Loading label="Cargando libro…" />
      </>
    );
  }

  if (!book) {
    return (
      <>
        <Stack.Screen options={{ title: 'Detalle' }} />
        <SafeAreaView style={styles.missing} edges={['bottom']}>
          <Notice
            tone="info"
            title="Este libro ya no está en tu biblioteca"
            message={error ?? 'Puede que lo hayas quitado desde otro dispositivo.'}
          />
          <Button label="Volver" onPress={() => router.back()} variant="secondary" />
        </SafeAreaView>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: '' }} />
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.coverWrap}>
            <BookCover uri={book.coverUrl} title={book.title} width={150} />
            <Pressable
              onPress={() => setEditing(true)}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Editar portada y sinopsis"
              style={({ pressed }) => [styles.editButton, pressed ? styles.pressed : null]}>
              <Ionicons name="create-outline" size={16} color={colors.accent} />
              <Text style={styles.editLabel}>Editar portada y sinopsis</Text>
            </Pressable>
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.title}>{book.title}</Text>
            <Text style={styles.authors}>{book.authors || 'Autor desconocido'}</Text>
          </View>

          <View style={styles.ratingBlock}>
            <StarRating
              value={book.rating}
              onChange={(rating) => patch({ rating })}
              size={32}
              disabled={busy}
            />
            <Text style={styles.ratingText}>{ratingLabel(book.rating)}</Text>
          </View>

          <Animated.View style={statusScaleStyle}>
            <Pressable
              onPress={() => patch({ status: isRead ? 'pending' : 'read' })}
              disabled={busy}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.statusButton,
                isRead ? styles.statusButtonRead : null,
                pressed ? styles.pressed : null,
              ]}>
              <Text style={[styles.statusButtonLabel, isRead ? styles.statusButtonLabelRead : null]}>
                {isRead ? '✓ Leído · marcar como pendiente' : 'Marcar como leído'}
              </Text>
            </Pressable>
          </Animated.View>

          <Pressable
            onPress={() => setSuggesting(true)}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Sugerir este libro a un amigo"
            style={({ pressed }) => [styles.suggestButton, pressed ? styles.pressed : null]}>
            <Ionicons name="paper-plane-outline" size={16} color={colors.accent} />
            <Text style={styles.suggestLabel}>Sugerir a un amigo</Text>
          </Pressable>

          <View style={styles.synopsisBlock}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Sinopsis</Text>
              <Pressable
                onPress={() => setEditing(true)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel="Editar sinopsis"
                hitSlop={8}
                style={({ pressed }) => (pressed ? styles.pressed : null)}>
                <Ionicons name="create-outline" size={16} color={colors.accent} />
              </Pressable>
            </View>
            <Text style={styles.synopsis}>
              {book.synopsis || 'Este libro no tiene sinopsis guardada.'}
            </Text>
          </View>

          <View style={styles.synopsisBlock}>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Carpetas</Text>
              <Pressable
                onPress={() => setCreatingFolder(true)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel="Crear una carpeta con este libro"
                hitSlop={8}
                style={({ pressed }) => (pressed ? styles.pressed : null)}>
                <Ionicons name="add-circle-outline" size={20} color={colors.accent} />
              </Pressable>
            </View>
            {folders.length ? (
              <View style={styles.folderChips}>
                {folders.map((folder) => {
                  const inside = folder.bookIds.includes(book.id);
                  return (
                    <Pressable
                      key={folder.id}
                      onPress={() => toggleFolder(folder)}
                      disabled={movingFolder === folder.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: inside }}
                      accessibilityLabel={
                        inside
                          ? `Sacar de la carpeta ${folder.name}`
                          : `Meter en la carpeta ${folder.name}`
                      }
                      style={({ pressed }) => [
                        styles.folderChip,
                        inside ? styles.folderChipActive : null,
                        pressed ? styles.pressed : null,
                      ]}>
                      <Ionicons
                        name={inside ? 'checkmark' : 'folder-outline'}
                        size={14}
                        color={inside ? colors.onAccent : colors.accent}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.folderChipLabel,
                          inside ? styles.folderChipLabelActive : null,
                        ]}>
                        {folder.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.folderHint}>
                Todavía no tienes carpetas. Crea una para agrupar tus libros sin sacarlos de la
                biblioteca.
              </Text>
            )}
            <Text style={styles.folderHint}>
              Toca una carpeta para meter o sacar este libro.
            </Text>
          </View>

          <View style={styles.metaBlock}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Origen</Text>
              <Text style={styles.metaValue}>
                {book.source === 'manual'
                  ? 'Añadido a mano'
                  : book.source === 'googlebooks'
                    ? 'Google Books'
                    : 'Open Library'}
              </Text>
            </View>
            {book.createdAt ? (
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Añadido el</Text>
                <Text style={styles.metaValue}>{formatDate(book.createdAt)}</Text>
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={confirmDelete}
            accessibilityRole="button"
            style={({ pressed }) => [styles.deleteButton, pressed ? styles.pressed : null]}>
            <Text style={styles.deleteLabel}>Quitar de mi biblioteca</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
      <BookEditModal
        visible={editing}
        book={book}
        onClose={() => setEditing(false)}
        onSave={saveEdits}
      />
      <FolderNameModal
        visible={creatingFolder}
        title="Nueva carpeta"
        submitLabel="Crear y añadir"
        onClose={() => setCreatingFolder(false)}
        onSubmit={createFolderWithBook}
      />
      <SuggestModal
        visible={suggesting}
        book={book}
        friends={acceptedFriends}
        suggestedTo={suggestedTo}
        onClose={() => setSuggesting(false)}
        onSend={async (uids) => {
          if (!user || !book) return false;
          try {
            for (const uid of uids) {
              const friend = acceptedFriends.find((item) => item.uid === uid);
              if (!friend) continue;
              await sendSuggestion(
                { uid: user.uid, displayName: nickname },
                { uid: friend.uid, displayName: friend.displayName },
                book
              );
            }
            return true;
          } catch {
            return false;
          }
        }}
      />
    </>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: spacing.xxl,
      gap: spacing.lg,
    },
    coverWrap: {
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.sm,
    },
    titleBlock: {
      alignItems: 'center',
      gap: spacing.xs,
    },
    title: {
      fontFamily: fonts.serif,
      fontSize: 26,
      lineHeight: 32,
      color: colors.text,
      textAlign: 'center',
    },
    authors: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
    },
    ratingBlock: {
      alignItems: 'center',
      gap: spacing.xs,
    },
    ratingText: {
      fontSize: 12,
      color: colors.textMuted,
    },
    statusButton: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 14,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      minHeight: 48,
    },
    statusButtonRead: {
      backgroundColor: colors.accentSoft,
      borderColor: colors.accentSoft,
    },
    statusButtonLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.text,
    },
    statusButtonLabelRead: {
      color: colors.accent,
    },
    suggestButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      alignSelf: 'center',
      paddingVertical: 10,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      minHeight: 40,
    },
    suggestLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.accent,
    },
    synopsisBlock: {
      gap: spacing.sm,
    },
    sectionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    editButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingVertical: 10,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      minHeight: 40,
    },
    editLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.accent,
    },
    sectionTitle: {
      fontSize: 11,
      letterSpacing: 1.4,
      fontWeight: '700',
      color: colors.accent,
    },
    synopsis: {
      fontSize: 15,
      lineHeight: 23,
      color: colors.text,
    },
    folderChips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    folderChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      maxWidth: '100%',
      paddingVertical: 8,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      minHeight: 38,
    },
    folderChipActive: {
      backgroundColor: colors.accentFill,
      borderColor: colors.accentFill,
    },
    folderChipLabel: {
      flexShrink: 1,
      fontSize: 13,
      fontWeight: '700',
      color: colors.text,
    },
    folderChipLabelActive: {
      color: colors.onAccent,
    },
    folderHint: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.textMuted,
    },
    metaBlock: {
      gap: spacing.sm,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: spacing.lg,
    },
    metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: spacing.md,
    },
    metaLabel: {
      fontSize: 12,
      color: colors.textMuted,
    },
    metaValue: {
      fontSize: 12,
      fontWeight: '600',
      color: colors.text,
    },
    deleteButton: {
      alignItems: 'center',
      paddingVertical: 14,
      borderRadius: radius.md,
      backgroundColor: colors.dangerSoft,
      minHeight: 48,
      justifyContent: 'center',
    },
    deleteLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.danger,
    },
    missing: {
      flex: 1,
      padding: spacing.xl,
      gap: spacing.lg,
      justifyContent: 'center',
      backgroundColor: colors.background,
    },
    pressed: {
      opacity: 0.8,
    },
  });
