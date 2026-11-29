import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button, Notice, TextField } from '@/components/ui';
import { spacing, type Palette } from '@/constants/theme';
import { useStyles, useTheme } from '@/context/theme';
import { useAuth } from '@/context/auth';
import { messageForError } from '@/lib/errors';
import { missingFirebaseVars } from '@/lib/firebase';

export default function LoginScreen() {
  const { signIn, signInWithGoogle, resetPassword, configured } = useAuth();
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useStyles(makeStyles);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSignIn() {
    if (!configured) {
      setError('Añade primero tus claves de Firebase en el archivo .env.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Escribe tu email y tu contraseña.');
      return;
    }
    setBusy('email');
    setError(null);
    setInfo(null);
    try {
      await signIn(email, password);
      router.replace('/');
    } catch (signInError) {
      setError(messageForError(signInError));
    } finally {
      setBusy(null);
    }
  }

  async function handleGoogle() {
    setBusy('google');
    setError(null);
    setInfo(null);
    try {
      await signInWithGoogle();
      router.replace('/');
    } catch (googleError) {
      setError(messageForError(googleError));
    } finally {
      setBusy(null);
    }
  }

  async function handleReset() {
    if (!email.trim()) {
      setError('Escribe tu email para poder enviarte el enlace de recuperación.');
      return;
    }
    setError(null);
    try {
      await resetPassword(email);
      setInfo('Te hemos enviado un email para restablecer la contraseña.');
    } catch (resetError) {
      setError(messageForError(resetError));
    }
  }

  return (
    <AuthShell
      withMark
      title="Booktopia"
      subtitle="Tu biblioteca personal: guarda, valora y ordena lo que lees."
      footerText="¿Todavía no tienes cuenta?"
      footerLinkLabel="Crear una cuenta"
      footerHref="/register">
      {!configured ? (
        <Notice
          tone="warning"
          title="Falta conectar Firebase"
          message={`Añade estas variables a .env y reinicia el servidor: ${missingFirebaseVars.join(', ')}.`}
        />
      ) : null}

      {error ? <Notice tone="error" title="No se pudo entrar" message={error} /> : null}
      {info ? <Notice tone="info" title="Revisa tu correo" message={info} /> : null}

      <View style={styles.form}>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="tu@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          editable={!busy}
        />

        <View style={styles.passwordWrapper}>
          <TextField
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            placeholder="Tu contraseña"
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoComplete="current-password"
            editable={!busy}
          />
          <Pressable
            onPress={() => setShowPassword((current) => !current)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            style={styles.eyeButton}>
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        </View>

        <Button
          label="Entrar"
          onPress={handleSignIn}
          loading={busy === 'email'}
          disabled={!configured || busy !== null}
        />

        <Pressable onPress={handleReset} hitSlop={8} style={styles.forgot}>
          <Text style={styles.linkText}>¿Has olvidado tu contraseña?</Text>
        </Pressable>
      </View>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerLabel}>o</Text>
        <View style={styles.dividerLine} />
      </View>

      <Button
        label="Continuar con Google"
        onPress={handleGoogle}
        variant="secondary"
        icon="logo-google"
        loading={busy === 'google'}
        disabled={!configured || busy !== null}
      />
    </AuthShell>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    form: {
      gap: spacing.md,
    },
    passwordWrapper: {
      position: 'relative',
    },
    eyeButton: {
      position: 'absolute',
      right: spacing.md,
      bottom: 14,
    },
    forgot: {
      alignSelf: 'center',
      paddingVertical: spacing.xs,
    },
    linkText: {
      fontSize: 13,
      color: colors.accent,
      fontWeight: '600',
    },
    divider: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: colors.border,
    },
    dividerLabel: {
      fontSize: 12,
      color: colors.textMuted,
    },
  });
