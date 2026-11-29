import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';

import { ModalShell } from '@/components/modal-shell';
import { Button } from '@/components/ui';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { initialsFrom } from '@/lib/format';
import type { Book } from '@/types/book';
import type { Friend } from '@/types/friend';

/**
 * Se abre desde el detalle de un libro: marcas amigos y se les manda la
 * sugerencia. Los que ya la tienen no se pueden volver a marcar.
 */
export function SuggestModal({
  visible,
  book,
  friends,
  suggestedTo,
  onClose,
  onSend,
}: {
  visible: boolean;
  book: Book | null;
  friends: Friend[];
  suggestedTo: string[];
  onClose: () => void;
  onSend: (uids: string[]) => Promise<boolean>;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);
  const [selected, setSelected] = useState<Record<string, true>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Cada vez que se abre, empieza limpia con el libro nuevo.
  useEffect(() => {
    if (visible) {
      setSelected({});
      setBusy(false);
      setSent(null);
      setError(null);
    }
  }, [visible, book?.id]);

  const chosen = Object.keys(selected);

  function toggle(uid: string) {
    setSelected((previous) => {
      const next = { ...previous };
      if (next[uid]) delete next[uid];
      else next[uid] = true;
      return next;
    });
  }

  async function handleSend() {
    if (!chosen.length || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (await onSend(chosen)) {
        setSent(chosen.length);
        setSelected({});
      } else {
        setError('No se pudo enviar la sugerencia. Inténtalo otra vez.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell visible={visible} onClose={onClose} dismissible={!busy}>
      <Text style={styles.kicker}>SUGERIR</Text>
      <Text style={styles.title}>Sugerir a un amigo</Text>
      <Text numberOfLines={2} style={styles.subtitle}>
        {book ? `«${book.title}»` : ''} · elige a quién se lo recomiendas
      </Text>

      {sent !== null ? (
        <View style={styles.done}>
          <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
          <Text style={styles.doneText}>
            {sent === 1 ? 'Sugerencia enviada' : `Enviadas ${sent} sugerencias`}
          </Text>
        </View>
      ) : null}

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}>
        {friends.length ? (
          friends.map((friend) => {
            const already = suggestedTo.includes(friend.uid);
            const marked = Boolean(selected[friend.uid]);
            return (
              <Pressable
                key={friend.uid}
                onPress={() => toggle(friend.uid)}
                disabled={already || busy}
                accessibilityRole="button"
                accessibilityState={{ selected: marked, disabled: already }}
                accessibilityLabel={
                  already
                    ? `Ya le has sugerido este libro a ${friend.displayName}`
                    : `Sugerir a ${friend.displayName}`
                }
                style={({ pressed }) => [
                  styles.row,
                  marked ? styles.rowActive : null,
                  already ? styles.rowDone : null,
                  pressed ? styles.pressed : null,
                ]}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarLabel}>{initialsFrom(friend.displayName)}</Text>
                </View>
                <Text numberOfLines={1} style={styles.rowLabel}>
                  {friend.displayName}
                </Text>
                {already ? (
                  <Text style={styles.alreadyLabel}>Ya sugerido</Text>
                ) : marked ? (
                  <View style={styles.check}>
                    <Ionicons name="checkmark" size={14} color={colors.onAccent} />
                  </View>
                ) : null}
              </Pressable>
            );
          })
        ) : (
          <Text style={styles.hint}>
            Todavía no tienes amigos aceptados. Añade a alguien desde la pestaña Amigos y vuelve
            aquí.
          </Text>
        )}
      </ScrollView>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        <Button
          label="Enviar"
          onPress={handleSend}
          loading={busy}
          disabled={!chosen.length || friends.length === 0}
        />
        <Button label={sent !== null ? 'Hecho' : 'Cancelar'} variant="secondary" onPress={onClose} disabled={busy} />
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
    subtitle: {
      fontSize: 13,
      lineHeight: 18,
      color: colors.textMuted,
    },
    done: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.accentSoft,
    },
    doneText: {
      flex: 1,
      fontSize: 13,
      fontWeight: '700',
      color: colors.accent,
    },
    list: {
      flexShrink: 1,
      maxHeight: 300,
    },
    listContent: {
      gap: spacing.sm,
      paddingVertical: 2,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: 10,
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
    rowDone: {
      opacity: 0.6,
    },
    avatar: {
      width: 30,
      height: 30,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarLabel: {
      fontFamily: fonts.serif,
      fontSize: 14,
      color: colors.accent,
    },
    rowLabel: {
      flex: 1,
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    alreadyLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.textMuted,
    },
    check: {
      width: 22,
      height: 22,
      borderRadius: radius.pill,
      backgroundColor: colors.accentFill,
      alignItems: 'center',
      justifyContent: 'center',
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
    actions: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    pressed: {
      opacity: 0.8,
    },
  });
