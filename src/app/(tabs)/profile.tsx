import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NicknameModal } from '@/components/nickname-modal';
import { ScreenHeader } from '@/components/screen-header';
import { Button, Card, Notice } from '@/components/ui';
import { WhatsNew } from '@/components/whats-new';
import { currentVersion } from '@/constants/changelog';
import { fonts, radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { useAuth } from '@/context/auth';
import { useBooks } from '@/hooks/use-books';
import { UpdateModal } from '@/components/update-modal';
import { useAppUpdate } from '@/hooks/use-app-update';
import { useWhatsNew } from '@/hooks/use-whats-new';
import { messageForError } from '@/lib/errors';
import { initialsFrom } from '@/lib/format';

const infoRows = [
  {
    icon: 'cloud-done-outline',
    title: 'Tus datos en Firebase',
    description: 'Solo tú puedes leer y escribir tu biblioteca.',
  },
  {
    icon: 'search-outline',
    title: 'Catálogo de libros',
    description: 'Google Books con Open Library como respaldo.',
  },
] as const;

export default function ProfileScreen() {
  const { user, nickname, updateNickname, signOutUser, configured } = useAuth();
  const { books } = useBooks(user?.uid);
  const [busy, setBusy] = useState(false);
  const [nicknameOpen, setNicknameOpen] = useState(false);
  const whatsNew = useWhatsNew({ autoOpen: false });
  const appUpdate = useAppUpdate({ autoCheck: false });
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);

  async function handleCheckUpdate() {
    setUpdateStatus(null);
    try {
      const found = await appUpdate.checkNow();
      if (!found) setUpdateStatus(`Estás al día: tienes la última versión (${currentVersion}).`);
    } catch {
      setUpdateStatus('No se ha podido consultar GitHub. Revisa tu conexión.');
    }
  }
  const { colors, isDark, setMode } = useTheme();
  const styles = useStyles(makeStyles);

  const pending = books.filter((book) => book.status === 'pending').length;
  const read = books.filter((book) => book.status === 'read').length;
  const rated = books.filter((book) => book.rating > 0);
  const average = rated.length
    ? (rated.reduce((total, book) => total + book.rating, 0) / rated.length).toFixed(1)
    : '—';

  const displayName = nickname;

  async function handleSignOut() {
    setBusy(true);
    try {
      await signOutUser();
    } catch (signOutError) {
      Alert.alert('No se pudo cerrar sesión', messageForError(signOutError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader kicker="TU CUENTA" title="Perfil" />

        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarLabel}>{initialsFrom(displayName)}</Text>
          </View>
          <View style={styles.identityText}>
            <Pressable
              style={styles.nameRow}
              onPress={() => setNicknameOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={`Editar nickname, ahora ${displayName}`}>
              <Text numberOfLines={1} style={styles.name}>
                {displayName}
              </Text>
              <Ionicons name="pencil" size={14} color={colors.textMuted} />
            </Pressable>
            <Text style={styles.email}>{user?.email ?? 'Sin email'}</Text>
          </View>
        </View>

        {!configured ? (
          <Notice
            tone="warning"
            title="Firebase sin configurar"
            message="Los datos no se guardarán hasta que añadas tus claves en el archivo .env."
          />
        ) : null}

        <Card>
          <Text style={styles.cardTitle}>Tu lectura</Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{pending}</Text>
              <Text style={styles.statLabel}>Pendientes</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{read}</Text>
              <Text style={styles.statLabel}>Leídos</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statValue}>{average}</Text>
              <Text style={styles.statLabel}>Nota media</Text>
            </View>
          </View>
        </Card>

        <Card>
          {infoRows.map((row) => (
            <View key={row.title} style={styles.rowItem}>
              <Ionicons name={row.icon} size={18} color={colors.accent} />
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{row.title}</Text>
                <Text style={styles.rowSubtitle}>{row.description}</Text>
              </View>
            </View>
          ))}
        </Card>

        <Card>
          <View style={[styles.rowItem, styles.rowItemCentered]}>
            <Ionicons name="moon-outline" size={18} color={colors.accent} />
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Modo oscuro</Text>
              <Text style={styles.rowSubtitle}>
                Fondo oscuro y letra clara en toda la app.
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={(next) => setMode(next ? 'dark' : 'light')}
              accessibilityLabel="Modo oscuro"
              trackColor={{ false: colors.border, true: colors.accentFill }}
              thumbColor={colors.surface}
              ios_backgroundColor={colors.border}
            />
          </View>
        </Card>

        <Card>
          <Pressable
            style={styles.rowItem}
            onPress={whatsNew.open}
            accessibilityRole="button"
            accessibilityLabel="Ver novedades">
            <Ionicons name="sparkles-outline" size={18} color={colors.accent} />
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Novedades</Text>
              <Text style={styles.rowSubtitle}>
                Qué cambia en cada versión · ahora {currentVersion}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
          <Pressable
            style={styles.rowItem}
            onPress={handleCheckUpdate}
            disabled={appUpdate.checking}
            accessibilityRole="button"
            accessibilityLabel="Buscar actualizaciones">
            <Ionicons name="cloud-download-outline" size={18} color={colors.accent} />
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Buscar actualizaciones</Text>
              <Text style={styles.rowSubtitle}>
                {appUpdate.checking
                  ? 'Consultando GitHub…'
                  : updateStatus ?? 'Comprueba si hay un APK nuevo en GitHub.'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        </Card>

        <Button
          label="Cerrar sesión"
          onPress={handleSignOut}
          variant="secondary"
          loading={busy}
          icon="log-out-outline"
        />
      </ScrollView>

      <NicknameModal
        visible={nicknameOpen}
        current={displayName}
        onClose={() => setNicknameOpen(false)}
        onSave={updateNickname}
      />

      <WhatsNew visible={whatsNew.visible} onClose={whatsNew.close} />
      <UpdateModal
        update={appUpdate.update}
        visible={appUpdate.visible}
        onDismiss={appUpdate.close}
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
    content: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.lg,
      paddingBottom: spacing.xxl,
      gap: spacing.lg,
    },
    identity: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarLabel: {
      fontFamily: fonts.serif,
      fontSize: 24,
      color: colors.accent,
    },
    identityText: {
      flex: 1,
      gap: 2,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      alignSelf: 'flex-start',
      maxWidth: '100%',
    },
    name: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      flexShrink: 1,
    },
    email: {
      fontSize: 13,
      color: colors.textMuted,
    },
    cardTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textMuted,
      letterSpacing: 0.4,
    },
    statsRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    stat: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
    },
    statValue: {
      fontFamily: fonts.serif,
      fontSize: 26,
      color: colors.text,
    },
    statLabel: {
      fontSize: 11,
      color: colors.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    statDivider: {
      width: 1,
      height: 32,
      backgroundColor: colors.border,
    },
    rowItem: {
      flexDirection: 'row',
      gap: spacing.md,
      alignItems: 'flex-start',
    },
    rowItemCentered: {
      alignItems: 'center',
    },
    rowText: {
      flex: 1,
      gap: 2,
    },
    rowTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
    },
    rowSubtitle: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.textMuted,
    },
  });
