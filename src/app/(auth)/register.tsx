import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button, Notice, TextField } from '@/components/ui';
import { spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth';
import { messageForError } from '@/lib/errors';

export default function RegisterScreen() {
  const { signUp, configured } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRegister() {
    if (!configured) {
      setError('Añade primero tus claves de Firebase en el archivo .env.');
      return;
    }
    if (!email.trim()) {
      setError('Escribe tu email.');
      return;
    }
    if (password.length < 6) {
      setError('La contraseña necesita al menos 6 caracteres.');
      return;
    }
    if (password !== confirmation) {
      setError('Las dos contraseñas no coinciden.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await signUp(name, email, password);
      router.replace('/');
    } catch (registerError) {
      setError(messageForError(registerError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Crea tu cuenta"
      subtitle="Un sitio para todos esos libros que quieres leer y los que ya has terminado."
      footerText="¿Ya tienes cuenta?"
      footerLinkLabel="Entrar"
      footerHref="/login">
      {error ? (
        <Notice tone="error" title="No se pudo crear la cuenta" message={error} />
      ) : null}

      <View style={styles.form}>
        <TextField
          label="Nombre"
          value={name}
          onChangeText={setName}
          placeholder="¿Cómo te llamas?"
          autoCapitalize="words"
          editable={!busy}
        />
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
        <TextField
          label="Contraseña"
          value={password}
          onChangeText={setPassword}
          placeholder="Mínimo 6 caracteres"
          secureTextEntry
          autoCapitalize="none"
          editable={!busy}
        />
        <TextField
          label="Repite la contraseña"
          value={confirmation}
          onChangeText={setConfirmation}
          placeholder="Otra vez"
          secureTextEntry
          autoCapitalize="none"
          editable={!busy}
        />

        <Button
          label="Crear cuenta"
          onPress={handleRegister}
          loading={busy}
          disabled={!configured || busy}
        />
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
});
