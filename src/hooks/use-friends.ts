import { useEffect, useState } from 'react';

import { messageForError } from '@/lib/errors';
import { subscribeToFriends } from '@/lib/friends';
import type { Friend } from '@/types/friend';

export function useFriends(userId: string | undefined) {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setFriends([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeToFriends(
      userId,
      (nextFriends) => {
        setFriends(nextFriends);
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

  return { friends, loading, error };
}
