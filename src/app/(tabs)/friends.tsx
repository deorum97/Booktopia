import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { Button, Card, EmptyState, Loading, Notice } from '@/components/ui';
import { radius, spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { useAuth } from '@/context/auth';
import { useFriends } from '@/hooks/use-friends';
import { messageForError } from '@/lib/errors';
import {
  cleanNickname,
  findUserByEmail,
  findUserByNickname,
  respondToFriendRequest,
  sendFriendRequest,
} from '@/lib/friends';
import type { Friend } from '@/types/friend';

type Feedback = { tone: 'info' | 'warning' | 'error'; title: string; message: string };

export default function FriendsScreen() {
  const router = useRouter();
  const { user, nickname } = useAuth();
  const { friends, loading, error } = useFriends(user?.uid);
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [responding, setResponding] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const accepted = friends.filter((friend) => friend.status === 'accepted');
  const received = friends.filter(
    (friend) => friend.status === 'pending' && friend.direction === 'received'
  );
  const sent = friends.filter(
    (friend) => friend.status === 'pending' && friend.direction === 'sent'
  );

  const myName = nickname;

  async function handleAdd() {
    if (!user || busy) return;

    const typed = cleanNickname(email);
    if (!typed) return;
    const isEmail = typed.includes('@');

    setBusy(true);
    setFeedback(null);
    try {
      const found = isEmail ? await findUserByEmail(typed) : await findUserByNickname(typed);

      if (!found || !found.uid) {
        setFeedback({
          tone: 'warning',
          title: isEmail ? 'No encontramos esa cuenta' : 'No encontramos ese nickname',
          message: isEmail
            ? 'Esa persona tiene que haber entrado alguna vez en Booktopia con ese email.'
            : 'Revisa cómo se escribe: cada persona puede cambiarlo desde su perfil.',
        });
        return;
      }
      if (found.uid === user.uid) {
        setFeedback({
          tone: 'warning',
          title: 'Ese eres tú',
          message: 'Escribe el email o el nickname de otra persona.',
        });
        return;
      }
      if (friends.some((friend) => friend.uid === found.uid)) {
        setFeedback({
          tone: 'info',
          title: 'Ya está en tu lista',
          message: 'Puedes abrir su biblioteca desde la lista de amigos.',
        });
        return;
      }

      await sendFriendRequest(
        { uid: user.uid, displayName: myName, email: user.email ?? '' },
        { uid: found.uid, displayName: found.displayName || typed, email: isEmail ? typed : '' }
      );
      setEmail('');
      setFeedback({
        tone: 'info',
        title: 'Solicitud enviada',
        message: `${found.displayName || typed} tiene que aceptarla para que veas su biblioteca.`,
      });
    } catch (addError) {
      setFeedback({
        tone: 'error',
        title: 'No se pudo enviar la solicitud',
        message: messageForError(addError),
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRespond(friend: Friend, accept: boolean) {
    if (!user) return;
    setResponding(friend.uid);
    try {
      await respondToFriendRequest(user.uid, friend.uid, accept);
    } catch (respondError) {
      setFeedback({
        tone: 'error',
        title: 'No se pudo actualizar la solicitud',
        message: messageForError(respondError),
      });
    } finally {
      setResponding(null);
    }
  }

  function openFriend(friend: Friend) {
    router.push({
      pathname: '/friend/[uid]',
      params: { uid: friend.uid, name: friend.displayName },
    });
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          kicker="TU CÍRCULO"
          title="Amigos"
          subtitle={
            accepted.length
              ? `${accepted.length} ${accepted.length === 1 ? 'amigo' : 'amigos'} · puedes ver sus listas`
              : 'Añade a alguien por su email o nickname para ver qué lee.'
          }
        />

        <Card>
          <Text style={styles.cardTitle}>Añadir un amigo</Text>
          <View style={styles.addRow}>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="email o @nickname"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="send"
              onSubmitEditing={handleAdd}
              accessibilityLabel="Email o nickname de tu amigo"
            />
            <Button label="Enviar" onPress={handleAdd} loading={busy} disabled={!email.trim()} />
          </View>
          <Text style={styles.hint}>
            Con su email o su nickname. Le llegará una solicitud; cuando la acepte verás sus
            pendientes y leídos.
          </Text>
        </Card>

        {feedback ? <Notice tone={feedback.tone} title={feedback.title} message={feedback.message} /> : null}

        {error ? <Notice tone="error" title="No se pudieron cargar tus amigos" message={error} /> : null}

        {received.length ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Solicitudes recibidas</Text>
            {received.map((friend) => (
              <Card key={friend.uid}>
                <Text style={styles.friendName}>{friend.displayName}</Text>
                {friend.email ? <Text style={styles.friendEmail}>{friend.email}</Text> : null}
                <View style={styles.respondRow}>
                  <Button
                    label="Aceptar"
                    onPress={() => handleRespond(friend, true)}
                    loading={responding === friend.uid}
                  />
                  <Button
                    label="Rechazar"
                    variant="secondary"
                    onPress={() => handleRespond(friend, false)}
                    disabled={responding === friend.uid}
                  />
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        {loading ? (
          <Loading label="Cargando tus amigos…" />
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tus amigos</Text>
            {accepted.length ? (
              accepted.map((friend) => (
                <Pressable
                  key={friend.uid}
                  onPress={() => openFriend(friend)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver la biblioteca de ${friend.displayName}`}
                  style={({ pressed }) => [styles.friendRow, pressed ? styles.pressed : null]}>
                  <View style={styles.friendAvatar}>
                    <Ionicons name="person" size={16} color={colors.accent} />
                  </View>
                  <View style={styles.friendText}>
                    <Text style={styles.friendName}>{friend.displayName}</Text>
                    {friend.email ? <Text style={styles.friendEmail}>{friend.email}</Text> : null}
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </Pressable>
              ))
            ) : (
              <EmptyState
                icon="people-outline"
                title="Todavía no tienes amigos"
                message="Escribe el email de alguien que ya use Booktopia y envíale una solicitud."
              />
            )}
          </View>
        )}

        {sent.length ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Enviadas</Text>
            {sent.map((friend) => (
              <View key={friend.uid} style={styles.sentRow}>
                <Ionicons name="time-outline" size={16} color={colors.textMuted} />
                <Text style={styles.sentText}>{friend.displayName} · esperando respuesta</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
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
    cardTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textMuted,
      letterSpacing: 0.4,
    },
    addRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    input: {
      flex: 1,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
      fontSize: 15,
      color: colors.text,
      minHeight: 48,
    },
    hint: {
      fontSize: 12,
      lineHeight: 17,
      color: colors.textMuted,
    },
    section: {
      gap: spacing.md,
    },
    sectionTitle: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: colors.textMuted,
    },
    friendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      padding: spacing.md,
    },
    friendAvatar: {
      width: 34,
      height: 34,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    friendText: {
      flex: 1,
      gap: 2,
    },
    friendName: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.text,
    },
    friendEmail: {
      fontSize: 12,
      color: colors.textMuted,
    },
    respondRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.xs,
    },
    sentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.xs,
    },
    sentText: {
      fontSize: 13,
      color: colors.textMuted,
    },
    pressed: {
      opacity: 0.8,
    },
  });
