import { useCallback } from 'react';
import { Alert } from 'react-native';

import { useAuth } from '@/context/auth';
import {
  addBookToFolder,
  createFolder,
  deleteFolder,
  removeBookFromFolder,
  renameFolder,
} from '@/lib/folders';
import { messageForError } from '@/lib/errors';

export function useFolderMutations() {
  const { user } = useAuth();

  const create = useCallback(
    async (name: string): Promise<string | null> => {
      if (!user) return null;
      try {
        return await createFolder(user.uid, name);
      } catch (error) {
        Alert.alert('No se pudo crear la carpeta', messageForError(error));
        return null;
      }
    },
    [user]
  );

  const rename = useCallback(
    async (folderId: string, name: string): Promise<boolean> => {
      if (!user) return false;
      try {
        await renameFolder(user.uid, folderId, name);
        return true;
      } catch (error) {
        Alert.alert('No se pudo renombrar', messageForError(error));
        return false;
      }
    },
    [user]
  );

  const remove = useCallback(
    async (folderId: string): Promise<boolean> => {
      if (!user) return false;
      try {
        await deleteFolder(user.uid, folderId);
        return true;
      } catch (error) {
        Alert.alert('No se pudo eliminar la carpeta', messageForError(error));
        return false;
      }
    },
    [user]
  );

  const addBook = useCallback(
    async (folderId: string, bookId: string): Promise<boolean> => {
      if (!user) return false;
      try {
        await addBookToFolder(user.uid, folderId, bookId);
        return true;
      } catch (error) {
        Alert.alert('No se pudo añadir el libro', messageForError(error));
        return false;
      }
    },
    [user]
  );

  const removeBook = useCallback(
    async (folderId: string, bookId: string): Promise<boolean> => {
      if (!user) return false;
      try {
        await removeBookFromFolder(user.uid, folderId, bookId);
        return true;
      } catch (error) {
        Alert.alert('No se pudo quitar el libro', messageForError(error));
        return false;
      }
    },
    [user]
  );

  return { create, rename, remove, addBook, removeBook };
}