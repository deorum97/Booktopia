import { useEffect, useState } from 'react';

import { messageForError } from '@/lib/errors';
import { subscribeToSuggestions } from '@/lib/suggestions';
import type { Suggestion } from '@/types/suggestion';

export function useSuggestions(userId: string | undefined) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeToSuggestions(
      userId,
      (nextSuggestions) => {
        setSuggestions(nextSuggestions);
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

  return { suggestions, loading, error };
}
