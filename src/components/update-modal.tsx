import { Ionicons } from '@expo/vector-icons';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ModalShell } from '@/components/modal-shell';
import { Button } from '@/components/ui';
import { currentVersion } from '@/constants/changelog';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import type { AppUpdate } from '@/lib/updates';

/** Las notas de la release vienen en Markdown: quitamos los adornos para mostrarlas como texto. */
function plainNotes(markdown: string): string[] {
  return markdown
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^\s*#{1,6}\s*/, '')
        .replace(/^\s*[-*+]\s+/, '')
        .replace(/\*\*|__|`/g, '')
        .trim()
    )
    .filter(Boolean)
    .slice(0, 12);
}

/** Aviso de versión nueva: abre la descarga del APK en el navegador. */
export function UpdateModal({
  update,
  visible,
  onDismiss,
}: {
  update: AppUpdate | null;
  visible: boolean;
  onDismiss: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  if (!update) return null;
  const notes = plainNotes(update.notes);

  function handleDownload() {
    if (!update) return;
    void Linking.openURL(update.pageUrl);
    onDismiss();
  }

  return (
    <ModalShell visible={visible} onClose={onDismiss}>
      <View style={styles.header}>
        <View style={styles.icon}>
          <Ionicons name="cloud-download-outline" size={22} color={colors.accent} />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.kicker}>
            VERSIÓN {update.version} · TIENES {currentVersion}
          </Text>
          <Text style={styles.title}>Hay una versión nueva</Text>
        </View>
      </View>

      <Text style={styles.message}>
        Se abrirá la versión en GitHub: pulsa Booktopia.apk para descargarlo e instálalo encima. Tu
        biblioteca se queda como está.
      </Text>

      {notes.length > 0 ? (
        <ScrollView style={styles.notes} contentContainerStyle={styles.notesContent}>
          {notes.map((note, index) => (
            <View key={`${index}-${note}`} style={styles.noteRow}>
              <View style={styles.dot} />
              <Text style={styles.note}>{note}</Text>
            </View>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label="Más tarde" variant="secondary" onPress={onDismiss} />
        </View>
        <View style={styles.action}>
          <Button label="Ir a GitHub" icon="logo-github" onPress={handleDownload} />
        </View>
      </View>
    </ModalShell>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    icon: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerText: {
      flex: 1,
      gap: 2,
    },
    kicker: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.8,
      color: colors.textMuted,
    },
    title: {
      fontFamily: fonts.serif,
      fontSize: 22,
      color: colors.text,
    },
    message: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
    },
    notes: {
      maxHeight: 220,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
    },
    notesContent: {
      padding: spacing.md,
      gap: spacing.sm,
    },
    noteRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      alignItems: 'flex-start',
    },
    dot: {
      width: 5,
      height: 5,
      marginTop: 7,
      borderRadius: radius.pill,
      backgroundColor: colors.gold,
    },
    note: {
      flex: 1,
      fontSize: 13,
      lineHeight: 19,
      color: colors.text,
    },
    actions: {
      flexDirection: 'row',
      gap: spacing.sm,
    },
    action: {
      flex: 1,
    },
  });
