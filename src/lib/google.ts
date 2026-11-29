import { GoogleAuthProvider, signInWithCredential, signInWithPopup } from 'firebase/auth';
import { Platform } from 'react-native';

import { auth } from '@/lib/firebase';

export const isGoogleSignInConfigured = Boolean(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);

interface GoogleSignInResponse {
  data?: { idToken?: string | null };
  idToken?: string | null;
}

/**
 * Acceso con Google.
 * - Web: popup de Firebase (no necesita código nativo).
 * - Android/iOS: módulo nativo de Google Sign-In, que exige un development build
 *   (no funciona en Expo Go) y los client IDs configurados en Firebase.
 */
export async function signInWithGoogleCredential(): Promise<void> {
  if (!auth) throw new Error('Firebase no está configurado todavía.');

  if (Platform.OS === 'web') {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
    return;
  }

  if (!isGoogleSignInConfigured) {
    throw new Error(
      'Falta configurar Google Sign-In. Añade EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID y compila un development build.'
    );
  }

  const module = await import('@react-native-google-signin/google-signin');

  module.GoogleSignin.configure({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined,
  });

  await module.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

  const response = (await module.GoogleSignin.signIn()) as unknown as GoogleSignInResponse;
  const idToken = response.data?.idToken ?? response.idToken ?? null;

  if (!idToken) {
    throw new Error('Google no ha devuelto un token válido. Revisa la configuración de OAuth.');
  }

  await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
}
