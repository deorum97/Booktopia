import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import type { Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

/** Variables que faltan en .env; la app arranca pero muestra un aviso de configuración. */
export const missingFirebaseVars = (
  [
    ['EXPO_PUBLIC_FIREBASE_API_KEY', firebaseConfig.apiKey],
    ['EXPO_PUBLIC_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
    ['EXPO_PUBLIC_FIREBASE_APP_ID', firebaseConfig.appId],
  ] as const
)
  .filter(([, value]) => !value)
  .map(([name]) => name);

export const isFirebaseConfigured = missingFirebaseVars.length === 0;

function createAuth(firebaseApp: FirebaseApp): Auth {
  if (Platform.OS !== 'web') {
    const getPersistence = (
      firebaseAuth as unknown as {
        getReactNativePersistence?: (storage: unknown) => firebaseAuth.Persistence;
      }
    ).getReactNativePersistence;

    if (getPersistence) {
      try {
        return firebaseAuth.initializeAuth(firebaseApp, {
          persistence: getPersistence(AsyncStorage),
        });
      } catch {
        // Ya inicializado (Fast Refresh): reutilizamos la instancia existente.
      }
    }
  }
  return firebaseAuth.getAuth(firebaseApp);
}

let authInstance: Auth | null = null;
let firestoreInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  authInstance = createAuth(app);
  firestoreInstance = getFirestore(app);
}

export const auth = authInstance;
export const db = firestoreInstance;
