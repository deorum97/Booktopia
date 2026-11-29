import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import type { Book } from '@/types/book';

export function StarRating({
  value,
  onChange,
  size = 20,
  disabled = false,
}: {
  value: number;
  onChange?: (value: number) => void;
  size?: number;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const interactive = Boolean(onChange) && !disabled;

  return (
    <View
      style={styles.stars}
      accessibilityRole={interactive ? 'adjustable' : undefined}
      accessibilityLabel={`Valoración: ${value} de 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        const icon = (
          <Ionicons
            name={filled ? 'star' : 'star-outline'}
            size={size}
            color={filled ? colors.gold : colors.border}
          />
        );

        // Cuando solo se muestra (biblioteca de un amigo) no son botones: evitamos
        // botones anidados dentro de la fila pulsable.
        if (!interactive) return <View key={star}>{icon}</View>;

        return (
          <Pressable
            key={star}
            hitSlop={8}
            onPress={() => onChange?.(star === value ? 0 : star)}
            accessibilityRole="button"
            accessibilityLabel={`${star} ${star === 1 ? 'estrella' : 'estrellas'}`}
            style={({ pressed }) => (pressed ? styles.starPressed : null)}>
            {icon}
          </Pressable>
        );
      })}
    </View>
  );
}

export function BookCover({
  uri,
  title,
  width = 56,
}: {
  uri: string | null;
  title: string;
  width?: number;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const height = Math.round(width * 1.5);

  if (!uri) {
    return (
      <View style={[styles.coverFallback, { width, height, borderRadius: radius.sm }]}>
        <Text
          numberOfLines={3}
          style={[styles.coverFallbackText, { fontSize: Math.max(9, Math.round(width / 6)) }]}>
          {title}
        </Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={{ width, height, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }}
      contentFit="cover"
      transition={150}
      accessibilityLabel={`Portada de ${title}`}
    />
  );
}

export function BookTile({
  book,
  width,
  onPress,
  onLongPress,
}: {
  book: Book;
  width: number;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const styles = useStyles(makeStyles);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={400}
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${book.title}`}
      accessibilityHint="Mantén pulsado para meterlo en una carpeta"
      style={({ pressed }) => [{ width }, pressed ? styles.pressed : null]}>
      <BookCover uri={book.coverUrl} title={book.title} width={width} />
    </Pressable>
  );
}

export function BookCard({
  book,
  onPress,
  onLongPress,
  onToggleStatus,
  onRate,
}: {
  book: Book;
  onPress: () => void;
  onLongPress?: () => void;
  onToggleStatus: () => void;
  onRate: (rating: number) => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const isRead = book.status === 'read';

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={400}
        accessibilityRole="button"
        accessibilityLabel={`Abrir ${book.title}`}
        accessibilityHint="Mantén pulsado para meterlo en una carpeta"
        style={({ pressed }) => [styles.cardMain, pressed ? styles.pressed : null]}>
        <BookCover uri={book.coverUrl} title={book.title} width={60} />
        <View style={styles.cardInfo}>
          <Text numberOfLines={2} style={styles.cardTitle}>
            {book.title}
          </Text>
          <Text numberOfLines={1} style={styles.cardAuthors}>
            {book.authors || 'Autor desconocido'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.border} />
      </Pressable>

      <View style={styles.cardFooter}>
        <StarRating value={book.rating} onChange={onRate} size={18} />
        <Pressable
          onPress={onToggleStatus}
          accessibilityRole="button"
          accessibilityLabel={isRead ? 'Marcar como pendiente' : 'Marcar como leído'}
          style={({ pressed }) => [
            styles.statusPill,
            isRead ? styles.statusRead : styles.statusPending,
            pressed ? styles.pressed : null,
          ]}>
          <Ionicons
            name={isRead ? 'checkmark-circle' : 'time-outline'}
            size={14}
            color={isRead ? colors.accent : colors.textMuted}
          />
          <Text style={[styles.statusLabel, { color: isRead ? colors.accent : colors.textMuted }]}>
            {isRead ? 'Leído' : 'Pendiente'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    stars: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    starPressed: {
      opacity: 0.6,
    },
    coverFallback: {
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 6,
    },
    coverFallbackText: {
      color: colors.accent,
      fontWeight: '700',
      textAlign: 'center',
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
    },
    cardMain: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.md,
    },
    cardInfo: {
      flex: 1,
      gap: 2,
    },
    cardTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
      lineHeight: 20,
    },
    cardAuthors: {
      fontSize: 12,
      color: colors.textMuted,
    },
    cardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      backgroundColor: colors.background,
    },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 6,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
    },
    statusRead: {
      backgroundColor: colors.accentSoft,
    },
    statusPending: {
      backgroundColor: colors.surfaceAlt,
    },
    statusLabel: {
      fontSize: 12,
      fontWeight: '700',
    },
    pressed: {
      opacity: 0.8,
    },
  });
