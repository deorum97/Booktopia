import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StarRating } from '@/components/book';
import { EmptyState, Loading, Notice, Segmented } from '@/components/ui';
import { radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { useAuth } from '@/context/auth';
import { useBooks } from '@/hooks/use-books';
import { addBook, isSameBook } from '@/lib/books';
import { messageForError } from '@/lib/errors';
import type { Book, BookStatus } from '@/types/book';

type Tab = BookStatus | 'common';

function statusLabel(status: BookStatus) {
  return status === 'read' ? 'Leído' : 'Pendiente';
}

export default function FriendLibraryScreen() {
  const { uid, name } = useLocalSearchParams<{ uid: string; name?: string }>();
  const { user } = useAuth();
  const friendUid = Array.isArray(uid) ? uid[0] : uid;
  const friendName = (Array.isArray(name) ? name[0] : name) || 'tu amigo';

  const { books, loading, error } = useBooks(friendUid);
  const { books: myBooks } = useBooks(user?.uid);
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  const [tab, setTab] = useState<Tab>('pending');
  const [openId, setOpenId] = useState<string | null>(null);
  const [added, setAdded] = useState<Record<string, true>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Para cada libro del amigo, el mismo libro en mi biblioteca (si lo tengo).
  const myCopies = useMemo(() => {
    const copies = new Map<string, Book>();
    for (const book of books) {
      const mine = myBooks.find((candidate) => isSameBook(candidate, book));
      if (mine) copies.set(book.id, mine);
    }
    return copies;
  }, [books, myBooks]);

  const counts = useMemo(
    () => ({
      pending: books.filter((book) => book.status === 'pending').length,
      read: books.filter((book) => book.status === 'read').length,
      common: myCopies.size,
    }),
    [books, myCopies]
  );

  const visibleBooks = useMemo(
    () =>
      tab === 'common'
        ? books.filter((book) => myCopies.has(book.id))
        : books.filter((book) => book.status === tab),
    [books, myCopies, tab]
  );

  const emptyState =
    tab === 'common'
      ? {
          icon: 'people-outline' as const,
          title: 'Ningún libro en común todavía',
          message: `Cuando ${friendName} y tú tengáis el mismo libro, aparecerá aquí.`,
        }
      : tab === 'read'
        ? {
            icon: 'checkmark-done-outline' as const,
            title: 'Sin libros leídos todavía',
            message: `${friendName} no tiene libros en esta lista.`,
          }
        : {
            icon: 'bookmarks-outline' as const,
            title: 'Sin pendientes todavía',
            message: `${friendName} no tiene libros en esta lista.`,
          };

  async function handleAdd(book: Book) {
    if (!user || busyId) return;
    setBusyId(book.id);
    setFeedback(null);
    try {
      await addBook(user.uid, {
        title: book.title,
        authors: book.authors,
        synopsis: book.synopsis,
        coverUrl: book.coverUrl,
        source: book.source,
        sourceId: book.sourceId,
        status: 'pending',
        rating: 0,
      });
      setAdded((previous) => ({ ...previous, [book.id]: true }));
    } catch (addError) {
      setFeedback(messageForError(addError));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen options={{ title: friendName }} />

      <View style={styles.header}>
        <Text style={styles.kicker}>BIBLIOTECA DE</Text>
        <Text style={styles.title}>{friendName}</Text>
        <Text style={styles.subtitle}>
          {counts.pending} pendientes · {counts.read} leídos · {counts.common} en común
        </Text>
      </View>

      <View style={styles.controls}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'pending', label: 'Pendientes', count: counts.pending },
            { value: 'read', label: 'Leídos', count: counts.read },
            { value: 'common', label: 'En común', count: counts.common },
          ]}
        />
      </View>

      {feedback ? (
        <View style={styles.noticeWrap}>
          <Notice tone="error" title="No se pudo añadir el libro" message={feedback} />
        </View>
      ) : null}

      {error ? (
        <View style={styles.noticeWrap}>
          <Notice tone="error" title="No se pudo abrir esta biblioteca" message={error} />
        </View>
      ) : null}

      {loading ? (
        <Loading label="Abriendo su biblioteca…" />
      ) : (
        <FlatList
          data={visibleBooks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isOpen = openId === item.id;
            const myCopy = myCopies.get(item.id);
            const inLibrary = Boolean(myCopy) || Boolean(added[item.id]);
            const showComparison = tab === 'common' && myCopy;

            return (
              <View style={styles.row}>
                <Pressable
                  onPress={() => setOpenId(isOpen ? null : item.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${isOpen ? 'Ocultar' : 'Ver'} la sinopsis de ${item.title}`}
                  style={({ pressed }) => [styles.rowMain, pressed ? styles.pressed : null]}>
                  <View style={styles.rowText}>
                    <Text style={styles.bookTitle}>{item.title}</Text>
                    {showComparison ? (
                      <View style={styles.comparison}>
                        <View style={styles.comparisonRow}>
                          <Text style={styles.comparisonLabel} numberOfLines={1}>
                            Tú · {statusLabel(myCopy.status)}
                          </Text>
                          <StarRating value={myCopy.rating} size={13} />
                        </View>
                        <View style={styles.comparisonRow}>
                          <Text style={styles.comparisonLabel} numberOfLines={1}>
                            {friendName} · {statusLabel(item.status)}
                          </Text>
                          <StarRating value={item.rating} size={13} />
                        </View>
                      </View>
                    ) : (
                      <StarRating value={item.rating} size={14} />
                    )}
                    {isOpen ? (
                      <Text style={styles.synopsis}>
                        {item.synopsis.trim() || 'Sin sinopsis disponible.'}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons
                    name={isOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={colors.textMuted}
                  />
                </Pressable>

                {tab === 'common' ? null : (
                  <Pressable
                    onPress={() => handleAdd(item)}
                    disabled={inLibrary || busyId === item.id}
                    accessibilityRole="button"
                    accessibilityLabel={
                      inLibrary
                        ? `${item.title} ya está en tu biblioteca`
                        : `Añadir ${item.title} a mi lista`
                    }
                    style={({ pressed }) => [
                      styles.addButton,
                      inLibrary ? styles.addButtonDone : null,
                      pressed ? styles.pressed : null,
                    ]}>
                    <Ionicons
                      name={inLibrary ? 'checkmark' : 'add'}
                      size={20}
                      color={inLibrary ? colors.textMuted : colors.accent}
                    />
                  </Pressable>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon={emptyState.icon}
              title={emptyState.title}
              message={emptyState.message}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      gap: 2,
    },
    kicker: {
      fontSize: 11,
      letterSpacing: 1.4,
      fontWeight: '700',
      color: colors.accent,
    },
    title: {
      fontSize: 26,
      fontWeight: '700',
      color: colors.text,
    },
    subtitle: {
      fontSize: 13,
      color: colors.textMuted,
    },
    controls: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
    },
    noticeWrap: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
    },
    listContent: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xxl,
      flexGrow: 1,
    },
    separator: {
      height: spacing.sm,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: spacing.md,
    },
    rowMain: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.sm,
    },
    rowText: {
      flex: 1,
      gap: spacing.xs,
    },
    bookTitle: {
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 20,
      color: colors.text,
    },
    comparison: {
      gap: 4,
    },
    comparisonRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    comparisonLabel: {
      flexShrink: 1,
      fontSize: 12,
      fontWeight: '600',
      color: colors.textMuted,
    },
    synopsis: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
      marginTop: spacing.xs,
    },
    addButton: {
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    addButtonDone: {
      backgroundColor: colors.surfaceAlt,
    },
    pressed: {
      opacity: 0.7,
    },
  });
