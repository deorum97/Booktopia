import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { Book, BookStatus, NewBook } from '@/types/book';

function requireDb() {
  if (!db) throw new Error('Firebase no está configurado todavía.');
  return db;
}

function booksCollection(userId: string) {
  return collection(requireDb(), 'users', userId, 'books');
}

function toMillis(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (value && typeof value === 'object' && 'toMillis' in value) {
    const fn = (value as { toMillis?: unknown }).toMillis;
    if (typeof fn === 'function') return (fn as () => number).call(value);
  }
  return null;
}

function mapBook(id: string, data: Record<string, unknown>): Book {
  return {
    id,
    title: String(data.title ?? 'Sin título'),
    authors: String(data.authors ?? ''),
    synopsis: String(data.synopsis ?? ''),
    coverUrl: typeof data.coverUrl === 'string' && data.coverUrl ? data.coverUrl : null,
    source: (data.source as Book['source']) ?? 'manual',
    sourceId: typeof data.sourceId === 'string' ? data.sourceId : null,
    status: data.status === 'read' ? 'read' : 'pending',
    rating: typeof data.rating === 'number' ? data.rating : 0,
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

export function subscribeToBooks(
  userId: string,
  onChange: (books: Book[]) => void,
  onError?: (error: Error) => void
) {
  const booksQuery = query(booksCollection(userId), orderBy('createdAt', 'desc'));

  return onSnapshot(
    booksQuery,
    (snapshot) => {
      onChange(snapshot.docs.map((document) => mapBook(document.id, document.data())));
    },
    (error) => onError?.(error)
  );
}

export async function addBook(userId: string, book: NewBook): Promise<string> {
  const reference = await addDoc(booksCollection(userId), {
    ...book,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return reference.id;
}

export async function updateBook(
  userId: string,
  bookId: string,
  patch: { status?: BookStatus; rating?: number; synopsis?: string; coverUrl?: string | null }
): Promise<void> {
  await updateDoc(doc(requireDb(), 'users', userId, 'books', bookId), {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteBook(userId: string, bookId: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'users', userId, 'books', bookId));
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function isSameBook(
  book: Book,
  candidate: { sourceId: string | null; title: string; authors: string }
): boolean {
  if (candidate.sourceId && book.sourceId && candidate.sourceId === book.sourceId) return true;

  const sameTitle = normalizeText(book.title) === normalizeText(candidate.title);
  if (!sameTitle) return false;

  const bookAuthors = normalizeText(book.authors);
  const candidateAuthors = normalizeText(candidate.authors);
  return !bookAuthors || !candidateAuthors || bookAuthors === candidateAuthors;
}
