import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BookCover, StarRating } from '@/components/book';
import { Button, Notice, Segmented, TextField } from '@/components/ui';
import { radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { useAuth } from '@/context/auth';
import { addBook } from '@/lib/books';
import { pickCoverFromGallery } from '@/lib/cover';
import { messageForError } from '@/lib/errors';
import type { BookStatus, NewBook } from '@/types/book';

export default function AddManualScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [status, setStatus] = useState<BookStatus>('pending');
  const [rating, setRating] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [picking, setPicking] = useState(false);

  async function pickFromLibrary() {
    setPicking(true);
    setError(null);
    try {
      const result = await pickCoverFromGallery();
      if (result.kind === 'picked') {
        setCoverUrl(result.cover);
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
    if (!user) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('El título es obligatorio.');
      return;
    }

    const book: NewBook = {
      title: trimmedTitle,
      authors: authors.trim(),
      synopsis: synopsis.trim(),
      coverUrl: coverUrl.trim() || null,
      source: 'manual',
      sourceId: null,
      status,
      rating,
    };

    setSaving(true);
    setError(null);
    try {
      await addBook(user.uid, book);
      router.back();
    } catch (saveError) {
      setError(messageForError(saveError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Añadir a mano' }} />
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Text style={styles.intro}>
              Escribe los datos del libro. Solo el título es obligatorio.
            </Text>

            {error ? <Notice tone="error" title="Revisa el formulario" message={error} /> : null}

            <TextField
              label="Título *"
              value={title}
              onChangeText={setTitle}
              placeholder="El nombre del viento"
              editable={!saving}
            />
            <TextField
              label="Autor"
              value={authors}
              onChangeText={setAuthors}
              placeholder="Patrick Rothfuss"
              editable={!saving}
            />
            <TextField
              label="Sinopsis"
              value={synopsis}
              onChangeText={setSynopsis}
              placeholder="De qué va el libro…"
              multiline
              numberOfLines={5}
              style={styles.multiline}
              editable={!saving}
            />

            <View style={styles.coverBlock}>
              <Text style={styles.label}>Portada</Text>
              <View style={styles.coverRow}>
                <BookCover uri={coverUrl || null} title={title || 'Portada'} width={72} />
                <View style={styles.coverActions}>
                  <TextField
                    value={coverUrl.startsWith('data:') ? '' : coverUrl}
                    onChangeText={setCoverUrl}
                    placeholder="Pega la URL de una imagen"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    editable={!saving}
                    style={styles.urlInput}
                  />
                  <View style={styles.coverButtons}>
                    <Pressable
                      onPress={pickFromLibrary}
                      disabled={picking || saving}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.smallButton,
                        pressed ? styles.pressed : null,
                      ]}>
                      <Ionicons name="image-outline" size={16} color={colors.accent} />
                      <Text style={styles.smallButtonLabel}>
                        {picking ? 'Procesando…' : 'Elegir foto'}
                      </Text>
                    </Pressable>
                    {coverUrl ? (
                      <Pressable
                        onPress={() => setCoverUrl('')}
                        accessibilityRole="button"
                        style={styles.smallButtonGhost}>
                        <Text style={styles.smallButtonGhostLabel}>Quitar</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  {coverUrl.startsWith('data:') ? (
                    <Text style={styles.hint}>Imagen de tu galería (comprimida)</Text>
                  ) : null}
                </View>
              </View>
            </View>

            <View style={styles.block}>
              <Text style={styles.label}>Estado</Text>
              <Segmented
                value={status}
                onChange={setStatus}
                options={[
                  { value: 'pending', label: 'Pendiente' },
                  { value: 'read', label: 'Leído' },
                ]}
              />
            </View>

            <View style={styles.block}>
              <Text style={styles.label}>Valoración</Text>
              <StarRating value={rating} onChange={setRating} size={30} disabled={saving} />
            </View>

            <Button label="Guardar en mi biblioteca" onPress={handleSave} loading={saving} />
            <Button
              label="Cancelar"
              onPress={() => router.back()}
              variant="ghost"
              disabled={saving}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    flex: {
      flex: 1,
    },
    content: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: spacing.xxl,
      gap: spacing.lg,
    },
    intro: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.textMuted,
    },
    multiline: {
      minHeight: 110,
      textAlignVertical: 'top',
      paddingTop: 12,
    },
    label: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textMuted,
    },
    coverBlock: {
      gap: spacing.sm,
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
    urlInput: {
      fontSize: 13,
    },
    coverButtons: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    smallButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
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
      paddingVertical: 8,
    },
    smallButtonGhostLabel: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.textMuted,
    },
    hint: {
      fontSize: 11,
      color: colors.textMuted,
    },
    block: {
      gap: spacing.sm,
    },
    pressed: {
      opacity: 0.8,
    },
  });
