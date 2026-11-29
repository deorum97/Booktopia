import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { checkForUpdate, type AppUpdate } from '@/lib/updates';

const DISMISSED_KEY = 'booktopia:dismissed-update';

/**
 * Busca en GitHub si hay una versión nueva del APK.
 * Con `autoCheck` lo hace al abrir la app y avisa solo una vez por versión
 * (si pulsas "Más tarde" no vuelve a salir hasta que haya otra más nueva).
 */
export function useAppUpdate({ autoCheck = true }: { autoCheck?: boolean } = {}) {
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  const [visible, setVisible] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    // El APK solo existe para Android; en la web siempre se carga la última versión.
    if (!autoCheck || Platform.OS !== 'android') return;

    let active = true;
    (async () => {
      try {
        const found = await checkForUpdate();
        if (!active || !found) return;
        const dismissed = await AsyncStorage.getItem(DISMISSED_KEY);
        if (!active || dismissed === found.version) return;
        setUpdate(found);
        setVisible(true);
      } catch {
        // Sin red o GitHub caído: ya avisaremos la próxima vez.
      }
    })();

    return () => {
      active = false;
    };
  }, [autoCheck]);

  /** Comprobación manual. Devuelve la actualización encontrada o `null` si estás al día. */
  const checkNow = useCallback(async () => {
    setChecking(true);
    try {
      const found = await checkForUpdate();
      setUpdate(found);
      if (found) setVisible(true);
      return found;
    } finally {
      setChecking(false);
    }
  }, []);

  const dismiss = useCallback(() => {
    setVisible(false);
    if (update) AsyncStorage.setItem(DISMISSED_KEY, update.version).catch(() => undefined);
  }, [update]);

  const close = useCallback(() => setVisible(false), []);

  return { update, visible, checking, checkNow, dismiss, close };
}
