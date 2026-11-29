export type BookStatus = 'pending' | 'read';

export type BookSource = 'googlebooks' | 'openlibrary' | 'manual';

export interface Book {
  id: string;
  title: string;
  authors: string;
  synopsis: string;
  coverUrl: string | null;
  source: BookSource;
  sourceId: string | null;
  status: BookStatus;
  rating: number;
  createdAt: number | null;
  updatedAt: number | null;
}

export interface NewBook {
  title: string;
  authors: string;
  synopsis: string;
  coverUrl: string | null;
  source: BookSource;
  sourceId: string | null;
  status: BookStatus;
  rating: number;
}

export interface CatalogResult {
  source: 'googlebooks' | 'openlibrary';
  sourceId: string;
  title: string;
  authors: string;
  synopsis: string;
  coverUrl: string | null;
  year: string | null;
}
