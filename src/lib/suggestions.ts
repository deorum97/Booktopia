import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { addBook } from '@/lib/books';
import { db } from '@/lib/firebase';
import type { Book } from '@/types/book';
import type { SuggestedBook, Suggestion, SuggestionState } from '@/types/suggestion';

function requireDb() {
  if (!db) throw new Error('Firebase no está configurado todavía.');
  return db;
}

function suggestionsCollection(userId: string) {
  return collection(requireDb(), 'users', userId, 'suggestions');
}

function toMillis(value: unknown): number | null {
  if (typeof value === 'number') return value;
  if (value && typeof value === 'object' && 'toMillis' in value) {
    const fn = (value as { toMillis?: unknown }).toMillis;
    if (typeof fn === 'function') return (fn as () => number).call(value);
  }
  return null;
}

function mapSuggestedBook(value: unknown): SuggestedBook {
  const data = (value ?? {}) as Record<string, unknown>;
  return {
    title: String(data.title ?? 'Sin título'),
    authors: String(data.authors ?? ''),
    synopsis: String(data.synopsis ?? ''),
    coverUrl: typeof data.coverUrl === 'string' && data.coverUrl ? data.coverUrl : null,
    source: (data.source as SuggestedBook['source']) ?? 'manual',
    sourceId: typeof data.sourceId === 'string' ? data.sourceId : null,
  };
}

function mapSuggestion(id: string, data: Record<string, unknown>): Suggestion {
  const direction = data.direction === 'sent' ? 'sent' : 'received';
  const state: SuggestionState =
    data.state === 'added' ? 'added' : data.state === 'dismissed' ? 'dismissed' : 'new';

  return {
    id,
    direction,
    personUid: String(direction === 'sent' ? (data.toUid ?? '') : (data.fromUid ?? '')),
    personName:
      String(direction === 'sent' ? (data.toName ?? '') : (data.fromName ?? '')).trim() || 'Lector',
    book: mapSuggestedBook(data.book),
    state,
    createdAt: toMillis(data.createdAt),
  };
}

export function subscribeToSuggestions(
  userId: string,
  onChange: (suggestions: Suggestion[]) => void,
  onError?: (error: Error) => void
) {
  const suggestionsQuery = query(suggestionsCollection(userId), orderBy('createdAt', 'desc'));

  return onSnapshot(
    suggestionsQuery,
    (snapshot) => {
      onChange(snapshot.docs.map((document) => mapSuggestion(document.id, document.data())));
    },
    (error) => onError?.(error)
  );
}

/**
 * Escribe las dos mitades (la mía como enviada y la suya como recibida) en un
 * solo lote: o llegan las dos o ninguna.
 */
export async function sendSuggestion(
  me: { uid: string; displayName: string },
  to: { uid: string; displayName: string },
  book: Book
): Promise<void> {
  const database = requireDb();
  const mine = doc(suggestionsCollection(me.uid));
  const theirs = doc(database, 'users', to.uid, 'suggestions', mine.id);

  const snapshot: SuggestedBook = {
    title: book.title,
    authors: book.authors,
    synopsis: book.synopsis,
    coverUrl: book.coverUrl,
    source: book.source,
    sourceId: book.sourceId,
  };

  const shared = {
    fromUid: me.uid,
    fromName: me.displayName,
    toUid: to.uid,
    toName: to.displayName,
    book: snapshot,
    state: 'new',
    createdAt: serverTimestamp(),
  };

  const batch = writeBatch(database);
  batch.set(mine, { ...shared, direction: 'sent' });
  batch.set(theirs, { ...shared, direction: 'received' });
  await batch.commit();
}

export async function setSuggestionState(
  meUid: string,
  suggestion: Suggestion,
  state: SuggestionState
): Promise<void> {
  await updateDoc(doc(requireDb(), 'users', meUid, 'suggestions', suggestion.id), {
    state,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Pasa la sugerencia a pendientes y avisa a la otra mitad de que se ha añadido,
 * para que lo vea en «Enviados».
 */
export async function acceptSuggestion(meUid: string, suggestion: Suggestion): Promise<void> {
  const database = requireDb();
  const { book } = suggestion;

  await addBook(meUid, {
    title: book.title,
    authors: book.authors,
    synopsis: book.synopsis,
    coverUrl: book.coverUrl,
    source: book.source,
    sourceId: book.sourceId,
    status: 'pending',
    rating: 0,
  });

  await setSuggestionState(meUid, suggestion, 'added');

  try {
    await updateDoc(doc(database, 'users', suggestion.personUid, 'suggestions', suggestion.id), {
      state: 'added',
      updatedAt: serverTimestamp(),
    });
  } catch {
    // La otra persona puede haber borrado su mitad; el libro ya está en pendientes.
  }
}

export async function dismissSuggestion(meUid: string, suggestion: Suggestion): Promise<void> {
  await setSuggestionState(meUid, suggestion, 'dismissed');
}

/** Al quitar una enviada se borran las dos mitades, para que no le quede colgando. */
export async function removeSuggestion(meUid: string, suggestion: Suggestion): Promise<void> {
  const database = requireDb();
  const batch = writeBatch(database);

  batch.delete(doc(database, 'users', meUid, 'suggestions', suggestion.id));
  if (suggestion.direction === 'sent') {
    batch.delete(doc(database, 'users', suggestion.personUid, 'suggestions', suggestion.id));
  }

  await batch.commit();
}
