import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { currentVersion, releaseNotes } from '@/constants/changelog';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';

export function WhatsNew({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          accessibilityViewIsModal
          style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.kicker}>VERSIÓN {currentVersion}</Text>
              <Text style={styles.title}>Novedades</Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cerrar novedades"
              hitSlop={10}
              style={styles.close}>
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}>
            {releaseNotes.map((note) => {
              const isCurrent = note.version === currentVersion;
              return (
                <View key={note.version} style={styles.note}>
                  <View style={styles.noteHead}>
                    <Text style={styles.version}>Versión {note.version}</Text>
                    <Text style={styles.date}>{note.date}</Text>
                    {isCurrent ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeLabel}>Actual</Text>
                      </View>
                    ) : null}
                  </View>
                  {note.changes.map((change) => (
                    <View key={change} style={styles.changeRow}>
                      <View style={styles.dot} />
                      <Text style={styles.change}>{change}</Text>
                    </View>
                  ))}
                </View>
              );
            })}
          </ScrollView>

          <Button label="Entendido" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: colors.overlay,
    },
    sheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: radius.lg,
      borderTopRightRadius: radius.lg,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xl,
      gap: spacing.lg,
      maxHeight: '85%',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: spacing.md,
    },
    headerText: {
      flex: 1,
      gap: spacing.xs,
    },
    kicker: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.8,
      color: colors.textMuted,
    },
    title: {
      fontFamily: fonts.serif,
      fontSize: 26,
      color: colors.text,
    },
    close: {
      padding: spacing.xs,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceAlt,
    },
    list: {
      flexShrink: 1,
    },
    listContent: {
      gap: spacing.lg,
      paddingBottom: spacing.xs,
    },
    note: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: spacing.lg,
      gap: spacing.sm,
    },
    noteHead: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginBottom: spacing.xs,
    },
    version: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    date: {
      flex: 1,
      fontSize: 12,
      color: colors.textMuted,
    },
    badge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
    },
    badgeLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: colors.accent,
    },
    changeRow: {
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
    change: {
      flex: 1,
      fontSize: 13,
      lineHeight: 19,
      color: colors.text,
    },
  });
