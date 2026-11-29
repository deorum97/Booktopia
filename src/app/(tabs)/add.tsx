import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookCover } from '@/components/book';
import { IsbnScanner } from '@/components/isbn-scanner';
import { ScreenHeader } from '@/components/screen-header';
import { EmptyState, Notice } from '@/components/ui';
import { radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { useAuth } from '@/context/auth';
import { useBooks } from '@/hooks/use-books';
import { addBook, isSameBook } from '@/lib/books';
import {
  catalogName,
  catalogSourceLabel,
  enrichWithSynopsis,
  searchCatalog,
} from '@/lib/catalog';
import { messageForError } from '@/lib/errors';
import type { CatalogResult } from '@/types/book';

function resultKey(result: CatalogResult) {
  return `${result.source}:${result.sourceId}`;
}

export default function AddScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { books } = useBooks(user?.uid);
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  const [term, setTerm] = useState('');
  const [results, setResults] = useState<CatalogResult[]>([]);
  const [sourceName, setSourceName] = useState(catalogName);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const requestRef = useRef(0);

  const runSearch = useCallback(async (value: string) => {
    const query = value.trim();
    if (query.length < 2) return;

    const requestId = ++requestRef.current;
    setSearching(true);
    setError(null);

    try {
      const response = await searchCatalog(query);
      if (requestId !== requestRef.current) return;
      setResults(response.results);
      setSourceName(catalogSourceLabel(response.source));
      setHasSearched(true);
    } catch (searchError) {
      if (requestId !== requestRef.current) return;
      setResults([]);
      setError(messageForError(searchError));
    } finally {
      if (requestId === requestRef.current) setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (term.trim().length < 2) {
      setResults([]);
      setHasSearched(false);
      return;
    }
    const timeout = setTimeout(() => {
      void runSearch(term);
    }, 550);
    return () => clearTimeout(timeout);
  }, [term, runSearch]);

  // Escanear un código equivale a escribirlo en el buscador: se listan los resultados
  // y desde ahí decides si lo añades o no.
  function handleScan(code: string) {
    setScannerOpen(false);
    setTerm(code);
    if (term.trim() === code) void runSearch(code);
  }

  async function handleAdd(result: CatalogResult) {
    if (!user) return;
    const key = resultKey(result);
    setAddingKey(key);
    setError(null);
    try {
      const enriched = await enrichWithSynopsis(result);
      await addBook(user.uid, {
        title: enriched.title,
        authors: enriched.authors,
        synopsis: enriched.synopsis,
        coverUrl: enriched.coverUrl,
        source: enriched.source,
        sourceId: enriched.sourceId,
        status: 'pending',
        rating: 0,
      });
      setAdded((current) => [...current, key]);
    } catch (addError) {
      setError(messageForError(addError));
    } finally {
      setAddingKey(null);
    }
  }

  const libraryKeys = useMemo(
    () => results.filter((result) => books.some((book) => isSameBook(book, result))).map(resultKey),
    [results, books]
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={results}
        keyExtractor={resultKey}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader
              kicker="CATÁLOGO"
              title="Añadir un libro"
              subtitle={`Busca por título, autor o ISBN en ${sourceName}, o escanea el código de barras.`}
            />

            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                value={term}
                onChangeText={setTerm}
                placeholder="Cien años de soledad, Orwell, 9788437604947…"
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
                autoCorrect={false}
                returnKeyType="search"
                onSubmitEditing={() => void runSearch(term)}
              />
              {searching ? <ActivityIndicator size="small" color={colors.accent} /> : null}
              {!searching && term ? (
                <Pressable
                  onPress={() => setTerm('')}
                  hitSlop={10}
                  accessibilityLabel="Borrar búsqueda">
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>

            {Platform.OS === 'web' ? null : (
              <Pressable
                onPress={() => setScannerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Escanear el código de barras del libro"
                style={({ pressed }) => [styles.scanButton, pressed ? styles.pressed : null]}>
                <Ionicons name="barcode-outline" size={18} color={colors.accent} />
                <Text style={styles.scanButtonLabel}>Escanear el código de barras</Text>
              </Pressable>
            )}

            {error ? <Notice tone="error" title="La búsqueda falló" message={error} /> : null}

            {hasSearched && !searching && !error ? (
              <Text style={styles.resultCount}>
                {results.length} {results.length === 1 ? 'resultado' : 'resultados'} · {sourceName}
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => {
          const key = resultKey(item);
          const inLibrary = libraryKeys.includes(key);
          const justAdded = added.includes(key);

          return (
            <View style={styles.resultCard}>
              <View style={styles.resultRow}>
                <BookCover uri={item.coverUrl} title={item.title} width={56} />
                <View style={styles.resultInfo}>
                  <Text numberOfLines={2} style={styles.resultTitle}>
                    {item.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.resultMeta}>
                    {[item.authors, item.year].filter(Boolean).join(' · ') || 'Autor desconocido'}
                  </Text>
                  <Text numberOfLines={2} style={styles.resultSynopsis}>
                    {item.synopsis || 'Sin sinopsis disponible'}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => handleAdd(item)}
                disabled={inLibrary || justAdded || addingKey === key}
                accessibilityRole="button"
                accessibilityLabel={
                  inLibrary || justAdded ? 'Libro ya añadido' : `Añadir ${item.title}`
                }
                style={({ pressed }) => [
                  styles.addButton,
                  inLibrary || justAdded ? styles.addButtonDone : null,
                  pressed ? styles.pressed : null,
                ]}>
                {addingKey === key ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : (
                  <Ionicons
                    name={inLibrary || justAdded ? 'checkmark-circle' : 'add-circle-outline'}
                    size={16}
                    color={inLibrary || justAdded ? colors.accent : colors.onAccent}
                  />
                )}
                <Text
                  style={[
                    styles.addButtonLabel,
                    inLibrary || justAdded ? styles.addButtonLabelDone : null,
                  ]}>
                  {inLibrary ? 'Ya en tu biblioteca' : justAdded ? 'Añadido a pendientes' : 'Añadir'}
                </Text>
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            {searching ? (
              <Text style={styles.searchingText}>Buscando…</Text>
            ) : (
              <EmptyState
                icon="search-outline"
                title={hasSearched ? 'Sin resultados' : 'Encuentra tu próximo libro'}
                message={
                  hasSearched
                    ? 'Prueba con el título en otro idioma, el autor o el ISBN.'
                    : 'Escribe al menos dos letras para buscar en el catálogo.'
                }
              />
            )}
          </View>
        }
        ListFooterComponent={
          <View style={styles.manualCard}>
            <View style={styles.manualHeader}>
              <Ionicons name="create-outline" size={18} color={colors.accent} />
              <Text style={styles.manualTitle}>¿No lo encuentras?</Text>
            </View>
            <Text style={styles.manualText}>
              Añádelo tú mismo con el título que quieras, su sinopsis y una portada.
            </Text>
            <Pressable
              onPress={() => router.push('/add-manual')}
              accessibilityRole="button"
              style={({ pressed }) => [styles.manualButton, pressed ? styles.pressed : null]}>
              <Text style={styles.manualButtonLabel}>Añadir a mano</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.accent} />
            </Pressable>
          </View>
        }
      />

      <IsbnScanner
        visible={scannerOpen}
        onScan={handleScan}
        onClose={() => setScannerOpen(false)}
      />
    </SafeAreaView>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    listContent: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xxl,
      flexGrow: 1,
    },
    header: {
      gap: spacing.md,
      marginBottom: spacing.lg,
    },
    searchBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      minHeight: 48,
    },
    searchInput: {
      flex: 1,
      fontSize: 14,
      color: colors.text,
      paddingVertical: 12,
    },
    scanButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingVertical: 12,
      minHeight: 48,
    },
    scanButtonLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.accent,
    },
    resultCount: {
      fontSize: 12,
      color: colors.textMuted,
    },
    separator: {
      height: spacing.md,
    },
    resultCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
      gap: spacing.md,
    },
    resultRow: {
      flexDirection: 'row',
      gap: spacing.md,
    },
    resultInfo: {
      flex: 1,
      gap: 2,
    },
    resultTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
      lineHeight: 20,
    },
    resultMeta: {
      fontSize: 12,
      color: colors.textMuted,
    },
    resultSynopsis: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.textMuted,
      marginTop: 2,
    },
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      backgroundColor: colors.accentFill,
      borderRadius: radius.md,
      paddingVertical: 10,
      minHeight: 44,
    },
    addButtonDone: {
      backgroundColor: colors.accentSoft,
    },
    addButtonLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.onAccent,
    },
    addButtonLabelDone: {
      color: colors.accent,
    },
    pressed: {
      opacity: 0.8,
    },
    emptyWrap: {
      paddingTop: spacing.xl,
    },
    searchingText: {
      fontSize: 13,
      color: colors.textMuted,
      textAlign: 'center',
      paddingVertical: spacing.xl,
    },
    manualCard: {
      marginTop: spacing.xl,
      padding: spacing.lg,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: colors.border,
      backgroundColor: colors.surfaceAlt,
      gap: spacing.sm,
    },
    manualHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    manualTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    manualText: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.textMuted,
    },
    manualButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      alignSelf: 'flex-start',
      paddingVertical: spacing.xs,
    },
    manualButtonLabel: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.accent,
    },
  });
