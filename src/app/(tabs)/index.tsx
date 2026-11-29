import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookCard, BookTile } from '@/components/book';
import { ConfirmModal } from '@/components/confirm-modal';
import { FolderNameModal } from '@/components/folder-name-modal';
import { FolderPickerModal } from '@/components/folder-picker-modal';
import { ScreenHeader } from '@/components/screen-header';
import { EmptyState, Loading, Notice, Segmented, type IconName } from '@/components/ui';
import { radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { useAuth } from '@/context/auth';
import { useBookMutations } from '@/hooks/use-book-mutations';
import { useBooks } from '@/hooks/use-books';
import { useFolderMutations } from '@/hooks/use-folder-mutations';
import { useFolders } from '@/hooks/use-folders';
import { useSuggestions } from '@/hooks/use-suggestions';
import type { Book, BookStatus } from '@/types/book';
import type { Folder } from '@/types/folder';

type FolderModal = { mode: 'create' } | { mode: 'rename'; folder: Folder } | null;

export default function LibraryScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { books, loading, error } = useBooks(user?.uid);
  const { folders } = useFolders(user?.uid);
  const { suggestions } = useSuggestions(user?.uid);
  const { update } = useBookMutations();
  const { create, rename, remove, addBook, removeBook } = useFolderMutations();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  const [status, setStatus] = useState<BookStatus>('pending');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'list' | 'grid'>('list');
  const [folderId, setFolderId] = useState<string | null>(null);
  const [folderModal, setFolderModal] = useState<FolderModal>(null);
  const [deleting, setDeleting] = useState<Folder | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [picking, setPicking] = useState<Book | null>(null);

  // El chip de sugeridos solo aparece cuando hay algo; el contador es lo que espera en la bandeja.
  const waitingSuggestions = suggestions.filter(
    (suggestion) => suggestion.direction === 'received' && suggestion.state === 'new'
  ).length;

  // Al cambiar de pestaña, de carpeta o de vista la lista entra con un fundido corto.
  const listOpacity = useSharedValue(1);
  const listShift = useSharedValue(0);
  useEffect(() => {
    listOpacity.value = 0;
    listShift.value = 6;
    listOpacity.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.quad) });
    listShift.value = withTiming(0, { duration: 240, easing: Easing.out(Easing.quad) });
  }, [status, folderId, mode, listOpacity, listShift]);

  const listStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.value,
    transform: [{ translateY: listShift.value }],
  }));

  const { width } = useWindowDimensions();
  const columns = 3;
  const tileWidth = Math.floor((width - spacing.xl * 2 - spacing.md * (columns - 1)) / columns);

  // Si la carpeta abierta se elimina, la pantalla vuelve a la biblioteca completa.
  const activeFolder = folderId ? (folders.find((folder) => folder.id === folderId) ?? null) : null;

  const scopedBooks = useMemo(
    () =>
      activeFolder ? books.filter((book) => activeFolder.bookIds.includes(book.id)) : books,
    [books, activeFolder]
  );

  const counts = useMemo(
    () => ({
      pending: scopedBooks.filter((book) => book.status === 'pending').length,
      read: scopedBooks.filter((book) => book.status === 'read').length,
    }),
    [scopedBooks]
  );

  const visibleBooks = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return scopedBooks.filter((book) => {
      if (book.status !== status) return false;
      if (!normalized) return true;
      return `${book.title} ${book.authors}`.toLowerCase().includes(normalized);
    });
  }, [scopedBooks, status, query]);

  const isSearching = query.trim().length > 0;

  /** Pulsación larga sobre un libro: meterlo o sacarlo de una carpeta. */
  async function toggleForPicking(folder: Folder): Promise<boolean> {
    if (!picking) return false;
    return folder.bookIds.includes(picking.id)
      ? removeBook(folder.id, picking.id)
      : addBook(folder.id, picking.id);
  }

  async function createFolderForPicking(name: string): Promise<boolean> {
    if (!picking) return false;
    const created = await create(name);
    if (!created) return false;
    return addBook(created, picking.id);
  }

  async function confirmRemoveFolder() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      if (await remove(deleting.id)) {
        setFolderId(null);
        setDeleting(null);
      }
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <ScreenHeader
          kicker="TU BIBLIOTECA"
          title="Mi biblioteca"
          subtitle={`${counts.pending} pendientes · ${counts.read} leídos`}
        />
      </View>

      <View style={styles.foldersBlock}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.folderRow}>
          <FolderChip
            label="Todo"
            count={books.length}
            icon="library-outline"
            active={!activeFolder}
            onPress={() => setFolderId(null)}
          />
          {suggestions.length ? (
            <FolderChip
              label="Sugeridos"
              count={waitingSuggestions}
              icon="sparkles-outline"
              active={false}
              onPress={() => router.push('/suggestions')}
            />
          ) : null}
          {folders.map((folder) => {
            const count = books.filter((book) => folder.bookIds.includes(book.id)).length;
            return (
              <FolderChip
                key={folder.id}
                label={folder.name}
                count={count}
                icon="folder-outline"
                active={activeFolder?.id === folder.id}
                onPress={() => setFolderId(folder.id)}
              />
            );
          })}
          <Pressable
            onPress={() => setFolderModal({ mode: 'create' })}
            accessibilityRole="button"
            accessibilityLabel="Crear una carpeta"
            style={({ pressed }) => [styles.newFolderChip, pressed ? styles.pressed : null]}>
            <Ionicons name="add" size={16} color={colors.accent} />
            <Text style={styles.newFolderLabel}>Nueva carpeta</Text>
          </Pressable>
        </ScrollView>

        {activeFolder ? (
          <View style={styles.folderActions}>
            <Pressable
              onPress={() => setFolderModal({ mode: 'rename', folder: activeFolder })}
              accessibilityRole="button"
              accessibilityLabel={`Cambiar el nombre de ${activeFolder.name}`}
              style={({ pressed }) => [styles.folderAction, pressed ? styles.pressed : null]}>
              <Ionicons name="create-outline" size={14} color={colors.accent} />
              <Text style={styles.folderActionLabel}>Renombrar</Text>
            </Pressable>
            <Pressable
              onPress={() => setDeleting(activeFolder)}
              accessibilityRole="button"
              accessibilityLabel={`Eliminar la carpeta ${activeFolder.name}`}
              style={({ pressed }) => [
                styles.folderAction,
                styles.folderActionDanger,
                pressed ? styles.pressed : null,
              ]}>
              <Ionicons name="trash-outline" size={14} color={colors.danger} />
              <Text style={[styles.folderActionLabel, styles.folderActionLabelDanger]}>
                Eliminar
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View style={styles.controls}>
        <Segmented
          value={status}
          onChange={setStatus}
          options={[
            { value: 'pending', label: 'Pendientes', count: counts.pending },
            { value: 'read', label: 'Leídos', count: counts.read },
          ]}
        />

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={16} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={activeFolder ? `Buscar en ${activeFolder.name}` : 'Buscar en mi biblioteca'}
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              autoCorrect={false}
              returnKeyType="search"
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
                <Ionicons name="close-circle" size={16} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            onPress={() => setMode((current) => (current === 'list' ? 'grid' : 'list'))}
            accessibilityRole="button"
            accessibilityLabel={
              mode === 'list' ? 'Ver los libros en cuadrícula' : 'Ver los libros en lista'
            }
            style={({ pressed }) => [styles.modeButton, pressed ? styles.pressed : null]}>
            <Ionicons
              name={mode === 'list' ? 'grid-outline' : 'list-outline'}
              size={18}
              color={colors.accent}
            />
          </Pressable>
        </View>
      </View>

      {error ? (
        <View style={styles.noticeWrap}>
          <Notice tone="error" title="No se pudo cargar la biblioteca" message={error} />
        </View>
      ) : null}

      {loading ? (
        <Loading label="Cargando tu biblioteca…" />
      ) : (
        <Animated.View style={[styles.listArea, listStyle]}>
          <FlatList
            key={mode}
            data={visibleBooks}
            keyExtractor={(item) => item.id}
            numColumns={mode === 'grid' ? columns : 1}
            columnWrapperStyle={mode === 'grid' ? styles.gridRow : undefined}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              // `exiting` + `layout`: la tarjeta se desvanece y el resto sube al cambiar
              // el estado del libro (pasa a la otra pestaña).
              <Animated.View
                exiting={FadeOut.duration(180)}
                layout={LinearTransition.duration(200)}>
                {mode === 'grid' ? (
                  <BookTile
                    book={item}
                    width={tileWidth}
                    onPress={() =>
                      router.push({ pathname: '/book/[id]', params: { id: item.id } })
                    }
                    onLongPress={() => setPicking(item)}
                  />
                ) : (
                  <BookCard
                    book={item}
                    onPress={() =>
                      router.push({ pathname: '/book/[id]', params: { id: item.id } })
                    }
                    onLongPress={() => setPicking(item)}
                    onToggleStatus={() =>
                      update(item.id, { status: item.status === 'read' ? 'pending' : 'read' })
                    }
                    onRate={(rating) => update(item.id, { rating })}
                  />
                )}
              </Animated.View>
            )}
            ListEmptyComponent={
              isSearching ? (
                <EmptyState
                  icon="search-outline"
                  title="Nada por aquí"
                  message="No hay libros que coincidan con esa búsqueda."
                />
              ) : activeFolder ? (
                <EmptyState
                  icon="folder-open-outline"
                  title={`${activeFolder.name} está vacía`}
                  message="Abre un libro de tu biblioteca y añádelo a esta carpeta desde la sección Carpetas."
                  actionLabel="Ver toda la biblioteca"
                  onAction={() => setFolderId(null)}
                />
              ) : (
                <EmptyState
                  icon={status === 'read' ? 'checkmark-done-outline' : 'bookmarks-outline'}
                  title={
                    status === 'read'
                      ? 'Todavía no has terminado ningún libro'
                      : 'Tu lista de pendientes está vacía'
                  }
                  message="Busca un libro en el catálogo o añádelo a mano para empezar."
                  actionLabel="Añadir un libro"
                  onAction={() => router.push('/add')}
                />
              )
            }
          />
        </Animated.View>
      )}

      <FolderPickerModal
        visible={picking !== null}
        book={picking}
        folders={folders}
        onClose={() => setPicking(null)}
        onToggle={toggleForPicking}
        onCreate={createFolderForPicking}
      />

      <ConfirmModal
        visible={deleting !== null}
        title={`Eliminar «${deleting?.name ?? ''}»`}
        message="La carpeta se eliminará, pero sus libros seguirán en tu biblioteca."
        confirmLabel="Eliminar carpeta"
        danger
        busy={deleteBusy}
        onConfirm={confirmRemoveFolder}
        onClose={() => setDeleting(null)}
      />

      <FolderNameModal
        visible={folderModal?.mode === 'create'}
        title="Nueva carpeta"
        submitLabel="Crear"
        onClose={() => setFolderModal(null)}
        onSubmit={async (name) => {
          const created = await create(name);
          return created !== null;
        }}
      />

      <FolderNameModal
        visible={folderModal?.mode === 'rename'}
        title="Cambiar el nombre"
        submitLabel="Guardar"
        initialName={folderModal?.mode === 'rename' ? folderModal.folder.name : ''}
        onClose={() => setFolderModal(null)}
        onSubmit={async (name) => {
          if (folderModal?.mode !== 'rename') return false;
          return rename(folderModal.folder.id, name);
        }}
      />
    </SafeAreaView>
  );
}

function FolderChip({
  label,
  count,
  icon,
  active,
  onPress,
}: {
  label: string;
  count: number;
  icon: IconName;
  active: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`${label}, ${count} ${count === 1 ? 'libro' : 'libros'}`}
      style={({ pressed }) => [
        styles.folderChip,
        active ? styles.folderChipActive : null,
        pressed ? styles.pressed : null,
      ]}>
      <Ionicons name={icon} size={14} color={active ? colors.onAccent : colors.accent} />
      <Text
        numberOfLines={1}
        style={[styles.folderChipLabel, active ? styles.folderChipLabelActive : null]}>
        {label}
      </Text>
      <Text style={[styles.folderChipCount, active ? styles.folderChipLabelActive : null]}>
        {count}
      </Text>
    </Pressable>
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
    },
    foldersBlock: {
      paddingTop: spacing.md,
      gap: spacing.sm,
    },
    folderRow: {
      paddingHorizontal: spacing.xl,
      gap: spacing.sm,
      alignItems: 'center',
    },
    folderChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      maxWidth: 200,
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
    folderChipCount: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.textMuted,
    },
    newFolderChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 8,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      minHeight: 38,
    },
    newFolderLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.accent,
    },
    folderActions: {
      flexDirection: 'row',
      gap: spacing.sm,
      paddingHorizontal: spacing.xl,
    },
    folderAction: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 6,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
    },
    folderActionDanger: {
      backgroundColor: colors.dangerSoft,
    },
    folderActionLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.accent,
    },
    folderActionLabelDanger: {
      color: colors.danger,
    },
    controls: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      gap: spacing.md,
    },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    modeButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
    },
    gridRow: {
      gap: spacing.md,
    },
    searchBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.pill,
      paddingHorizontal: spacing.lg,
      minHeight: 44,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: colors.text,
      paddingVertical: 10,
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
    listArea: {
      flex: 1,
    },
    separator: {
      height: spacing.md,
    },
    pressed: {
      opacity: 0.8,
    },
  });
