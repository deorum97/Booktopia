import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { Folder } from '@/types/folder';

function requireDb() {
  if (!db) throw new Error('Firebase no está configurado todavía.');
  return db;
}

function foldersCollection(userId: string) {
  return collection(requireDb(), 'users', userId, 'folders');
}

function toMillis(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (value && typeof value === 'object' && 'toMillis' in value) {
    const fn = (value as { toMillis?: unknown }).toMillis;
    if (typeof fn === 'function') return (fn as () => number).call(value);
  }
  return null;
}

function mapFolder(id: string, data: Record<string, unknown>): Folder {
  return {
    id,
    name: String(data.name ?? 'Carpeta').trim() || 'Carpeta',
    bookIds: Array.isArray(data.bookIds)
      ? data.bookIds.filter((value): value is string => typeof value === 'string')
      : [],
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

export function subscribeToFolders(
  userId: string,
  onChange: (folders: Folder[]) => void,
  onError?: (error: Error) => void
) {
  const foldersQuery = query(foldersCollection(userId), orderBy('createdAt', 'desc'));

  return onSnapshot(
    foldersQuery,
    (snapshot) => {
      onChange(snapshot.docs.map((document) => mapFolder(document.id, document.data())));
    },
    (error) => onError?.(error)
  );
}

export async function createFolder(userId: string, name: string): Promise<string> {
  const reference = await addDoc(foldersCollection(userId), {
    name: name.trim() || 'Carpeta',
    bookIds: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return reference.id;
}

export async function renameFolder(userId: string, folderId: string, name: string): Promise<void> {
  await updateDoc(doc(requireDb(), 'users', userId, 'folders', folderId), {
    name: name.trim() || 'Carpeta',
    updatedAt: serverTimestamp(),
  });
}

export async function deleteFolder(userId: string, folderId: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'users', userId, 'folders', folderId));
}

export async function addBookToFolder(userId: string, folderId: string, bookId: string): Promise<void> {
  await updateDoc(doc(requireDb(), 'users', userId, 'folders', folderId), {
    bookIds: arrayUnion(bookId),
    updatedAt: serverTimestamp(),
  });
}

export async function removeBookFromFolder(userId: string, folderId: string, bookId: string): Promise<void> {
  await updateDoc(doc(requireDb(), 'users', userId, 'folders', folderId), {
    bookIds: arrayRemove(bookId),
    updatedAt: serverTimestamp(),
  });
}

/** Quita un libro de todas las carpetas al borrarlo de la biblioteca. */
export async function removeBookFromAllFolders(userId: string, bookId: string): Promise<void> {
  const snapshot = await getDocs(foldersCollection(userId));
  const updates = snapshot.docs
    .filter((document) => {
      const data = document.data();
      return Array.isArray(data.bookIds) && data.bookIds.includes(bookId);
    })
    .map((document) =>
      updateDoc(document.ref, {
        bookIds: arrayRemove(bookId),
        updatedAt: serverTimestamp(),
      })
    );
  await Promise.all(updates);
}