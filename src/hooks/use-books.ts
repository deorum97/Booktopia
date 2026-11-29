import { useEffect, useState } from 'react';

import { subscribeToBooks } from '@/lib/books';
import { messageForError } from '@/lib/errors';
import type { Book } from '@/types/book';

export function useBooks(userId: string | undefined) {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setBooks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeToBooks(
      userId,
      (nextBooks) => {
        setBooks(nextBooks);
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

  return { books, loading, error };
}
