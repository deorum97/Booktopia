import type { BookSource } from '@/types/book';

/** `sent` = se la mandé yo; `received` = me la han mandado a mí. */
export type SuggestionDirection = 'sent' | 'received';

/** `new` sin abrir; `added` pasada a pendientes; `dismissed` descartada en la bandeja. */
export type SuggestionState = 'new' | 'added' | 'dismissed';

/**
 * Copia del libro en el momento de sugerirlo: la sugerencia sigue teniendo
 * sentido aunque quien la envió lo quite después de su biblioteca.
 */
export interface SuggestedBook {
  title: string;
  authors: string;
  synopsis: string;
  coverUrl: string | null;
  source: BookSource;
  sourceId: string | null;
}

export interface Suggestion {
  id: string;
  direction: SuggestionDirection;
  /** La otra persona: quien me la manda (`received`) o a quién se la mando (`sent`). */
  personUid: string;
  personName: string;
  book: SuggestedBook;
  state: SuggestionState;
  createdAt: number | null;
}
