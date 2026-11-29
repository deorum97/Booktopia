import { useCallback } from 'react';
import { Alert } from 'react-native';

import { useAuth } from '@/context/auth';
import { deleteBook, updateBook } from '@/lib/books';
import { removeBookFromAllFolders } from '@/lib/folders';
import { messageForError } from '@/lib/errors';
import type { BookStatus } from '@/types/book';

export type BookPatch = {
  status?: BookStatus;
  rating?: number;
  synopsis?: string;
  coverUrl?: string | null;
};

export function useBookMutations() {
  const { user } = useAuth();

  const update = useCallback(
    async (bookId: string, patch: BookPatch) => {
      if (!user) return;
      try {
        await updateBook(user.uid, bookId, patch);
      } catch (error) {
        Alert.alert('No se pudo guardar', messageForError(error));
      }
    },
    [user]
  );

  const remove = useCallback(
    async (bookId: string): Promise<boolean> => {
      if (!user) return false;
      try {
        await deleteBook(user.uid, bookId);
        // El libro desaparece de sus carpetas para no dejar huecos sin título.
        await removeBookFromAllFolders(user.uid, bookId).catch(() => undefined);
        return true;
      } catch (error) {
        Alert.alert('No se pudo quitar', messageForError(error));
        return false;
      }
    },
    [user]
  );

  return { update, remove };
}
