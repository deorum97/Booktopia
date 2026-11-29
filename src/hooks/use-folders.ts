import { useEffect, useState } from 'react';

import { subscribeToFolders } from '@/lib/folders';
import { messageForError } from '@/lib/errors';
import type { Folder } from '@/types/folder';

export function useFolders(userId: string | undefined) {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setFolders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeToFolders(
      userId,
      (nextFolders) => {
        setFolders(nextFolders);
        setError(null);
        setLoading(false);
      },
      (snapshotError) => {
        setError(messageForError(snapshotError));
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [userId]);

  return { folders, loading, error };
}