import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookCover } from '@/components/book';
import { EmptyState, Loading, Notice, Segmented } from '@/components/ui';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { useAuth } from '@/context/auth';
import { useBooks } from '@/hooks/use-books';
import { useSuggestions } from '@/hooks/use-suggestions';
import { isSameBook } from '@/lib/books';
import { messageForError } from '@/lib/errors';
import { formatRelative, initialsFrom } from '@/lib/format';
import { acceptSuggestion, dismissSuggestion, removeSuggestion } from '@/lib/suggestions';
import type { SuggestedBook, Suggestion } from '@/types/suggestion';

type Tab = 'received' | 'sent';

export default function SuggestionsScreen() {
  const { user } = useAuth();
  const { suggestions, loading, error } = useSuggestions(user?.uid);
  const { books } = useBooks(user?.uid);
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  const [tab, setTab] = useState<Tab>('received');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const received = suggestions.filter(
    (suggestion) => suggestion.direction === 'received' && suggestion.state !== 'dismissed'
  );
  const sent = suggestions.filter((suggestion) => suggestion.direction === 'sent');
  // El aviso cuenta solo lo que sigue sin añadir; las añadidas se quedan en la lista.
  const waiting = received.filter((suggestion) => suggestion.state === 'new').length;
  const visible = tab === 'received' ? received : sent;

  function inMyLibrary(book: SuggestedBook) {
    return books.some((mine) =>
      isSameBook(mine, {
        sourceId: book.sourceId,
        title: book.title,
        authors: book.authors,
      })
    );
  }

  async function run(suggestion: Suggestion, action: () => Promise<void>) {
    if (busyId) return;
    setBusyId(suggestion.id);
    setFeedback(null);
    try {
      await action();
    } catch (actionError) {
      setFeedback(messageForError(actionError));
    } finally {
      setBusyId(null);
    }
  }

  function renderReceived(item: Suggestion) {
    const added = item.state === 'added';
    const already = inMyLibrary(item.book);
    const working = busyId === item.id;

    return (
      <View style={styles.row}>
        <BookCover uri={item.book.coverUrl} title={item.book.title} width={48} />
        <View style={styles.rowText}>
          <Text numberOfLines={2} style={styles.bookTitle}>
            {item.book.title}
          </Text>
          <Text numberOfLines={1} style={styles.bookAuthors}>
            {item.book.authors || 'Autor desconocido'}
          </Text>
          <View style={styles.fromRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLabel}>{initialsFrom(item.personName)}</Text>
            </View>
            <Text numberOfLines={1} style={styles.fromText}>
              {item.personName} te lo sugirió {formatRelative(item.createdAt)}
            </Text>
          </View>
          {/* Si el libro ya está en tu biblioteca también se puede descartar: si no,
              la sugerencia se queda en la bandeja y el contador no baja nunca. */}
          {added ? null : (
            <Pressable
              onPress={() =>
                user &&
                run(item, async () => {
                  await dismissSuggestion(user.uid, item);
                })
              }
              disabled={working}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Descartar la sugerencia de ${item.book.title}`}
              style={({ pressed }) => [styles.dismiss, pressed ? styles.pressed : null]}>
              <Text style={styles.dismissLabel}>Descartar</Text>
            </Pressable>
          )}
        </View>

        {added || already ? (
          <View style={styles.statePill}>
            <Ionicons name="checkmark" size={14} color={colors.textMuted} />
            <Text style={styles.stateLabel}>{added ? 'Añadido' : 'En tu lista'}</Text>
          </View>
        ) : (
          <Pressable
            onPress={() =>
              user &&
              run(item, async () => {
                await acceptSuggestion(user.uid, item);
              })
            }
            disabled={working}
            accessibilityRole="button"
            accessibilityLabel={`Añadir ${item.book.title} a pendientes`}
            style={({ pressed }) => [styles.addButton, pressed ? styles.pressed : null]}>
            {working ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Ionicons name="add" size={20} color={colors.accent} />
            )}
          </Pressable>
        )}
      </View>
    );
  }

  function renderSent(item: Suggestion) {
    const working = busyId === item.id;

    return (
      <View style={styles.row}>
        <BookCover uri={item.book.coverUrl} title={item.book.title} width={48} />
        <View style={styles.rowText}>
          <Text numberOfLines={2} style={styles.bookTitle}>
            {item.book.title}
          </Text>
          <Text numberOfLines={1} style={styles.bookAuthors}>
            {item.book.authors || 'Autor desconocido'}
          </Text>
          <Text numberOfLines={1} style={styles.fromText}>
            Para {item.personName} · {formatRelative(item.createdAt)}
          </Text>
        </View>

        <View style={styles.sentActions}>
          <View style={[styles.statePill, item.state === 'added' ? styles.stateAdded : null]}>
            <Text
              style={[styles.stateLabel, item.state === 'added' ? styles.stateLabelAdded : null]}>
              {item.state === 'added' ? 'Añadido' : 'Sin abrir'}
            </Text>
          </View>
          <Pressable
            onPress={() =>
              user &&
              run(item, async () => {
                await removeSuggestion(user.uid, item);
              })
            }
            disabled={working}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Quitar la sugerencia de ${item.book.title}`}
            style={({ pressed }) => [styles.dismiss, pressed ? styles.pressed : null]}>
            <Text style={styles.dismissLabel}>Quitar</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.kicker}>ENTRE LECTORES</Text>
        <Text style={styles.title}>Sugeridos</Text>
        <Text style={styles.subtitle}>
          {waiting
            ? `${waiting} ${waiting === 1 ? 'libro esperando' : 'libros esperando'} en tu bandeja.`
            : received.length
              ? 'Ya tienes en tu biblioteca todo lo que te han sugerido.'
              : 'Lo que te recomiendan tus amigos, y lo que les recomiendas tú.'}
        </Text>
      </View>

      <View style={styles.controls}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'received', label: 'Para ti', count: received.length },
            { value: 'sent', label: 'Enviados', count: sent.length },
          ]}
        />
      </View>

      {feedback ? (
        <View style={styles.noticeWrap}>
          <Notice tone="error" title="No se pudo completar" message={feedback} />
        </View>
      ) : null}

      {error ? (
        <View style={styles.noticeWrap}>
          <Notice tone="error" title="No se pudieron cargar las sugerencias" message={error} />
        </View>
      ) : null}

      {loading ? (
        <Loading label="Abriendo tus sugerencias…" />
      ) : (
        <FlatList
          key={tab}
          data={visible}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (tab === 'received' ? renderReceived(item) : renderSent(item))}
          ListEmptyComponent={
            tab === 'received' ? (
              <EmptyState
                icon="paper-plane-outline"
                title="Nada en la bandeja"
                message="Cuando un amigo te recomiende un libro, aparecerá aquí para que lo pases a pendientes."
              />
            ) : (
              <EmptyState
                icon="sparkles-outline"
                title="Todavía no has sugerido nada"
                message="Abre un libro de tu biblioteca y usa «Sugerir a un amigo»."
              />
            )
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
      fontFamily: fonts.serif,
      fontSize: 26,
      color: colors.text,
    },
    subtitle: {
      fontSize: 13,
      lineHeight: 19,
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
      gap: spacing.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: spacing.md,
    },
    rowText: {
      flex: 1,
      gap: 2,
    },
    bookTitle: {
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 20,
      color: colors.text,
    },
    bookAuthors: {
      fontSize: 12,
      color: colors.textMuted,
    },
    fromRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingTop: spacing.xs,
    },
    avatar: {
      width: 22,
      height: 22,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarLabel: {
      fontFamily: fonts.serif,
      fontSize: 11,
      color: colors.accent,
    },
    fromText: {
      flexShrink: 1,
      fontSize: 12,
      color: colors.textMuted,
    },
    addButton: {
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sentActions: {
      alignItems: 'flex-end',
      gap: spacing.sm,
    },
    statePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 5,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceAlt,
    },
    stateAdded: {
      backgroundColor: colors.accentSoft,
    },
    stateLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textMuted,
    },
    stateLabelAdded: {
      color: colors.accent,
    },
    dismiss: {
      paddingVertical: 2,
    },
    dismissLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textMuted,
    },
    pressed: {
      opacity: 0.7,
    },
  });
