import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { currentVersion } from '@/constants/changelog';

const LAST_SEEN_KEY = 'booktopia:last-seen-version';

/**
 * Controla la ventana de novedades.
 * Con `autoOpen` se abre sola cuando la versión instalada no coincide con la última vista.
 */
export function useWhatsNew({ autoOpen = true }: { autoOpen?: boolean } = {}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!autoOpen) return;

    let active = true;
    AsyncStorage.getItem(LAST_SEEN_KEY)
      .then((seen) => {
        if (active && seen !== currentVersion) setVisible(true);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [autoOpen]);

  const open = useCallback(() => setVisible(true), []);

  const close = useCallback(() => {
    setVisible(false);
    AsyncStorage.setItem(LAST_SEEN_KEY, currentVersion).catch(() => undefined);
  }, []);

  return { visible, open, close };
}
