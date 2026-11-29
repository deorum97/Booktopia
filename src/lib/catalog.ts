import type { CatalogResult } from '@/types/book';

const GOOGLE_BOOKS_KEY = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY ?? '';

const HAS_GOOGLE_BOOKS_KEY = Boolean(GOOGLE_BOOKS_KEY);

export function catalogSourceLabel(source: CatalogResult['source']): string {
  return source === 'googlebooks' ? 'Google Books' : 'Open Library';
}

/** Fuente que se usará por defecto según haya o no key de Google Books. */
export const catalogName = catalogSourceLabel(HAS_GOOGLE_BOOKS_KEY ? 'googlebooks' : 'openlibrary');

async function getJson<T>(url: string, timeoutMs = 12000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function toHttps(url?: string | null): string | null {
  if (!url) return null;
  return url.startsWith('http://') ? `https://${url.slice('http://'.length)}` : url;
}

function stripHtml(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

interface GoogleVolume {
  id: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    description?: string;
    publishedDate?: string;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
}

export async function searchGoogleBooks(term: string): Promise<CatalogResult[]> {
  const url =
    'https://www.googleapis.com/books/v1/volumes?q=' +
    encodeURIComponent(term) +
    `&maxResults=20&printType=books&key=${encodeURIComponent(GOOGLE_BOOKS_KEY)}`;

  const data = await getJson<{ items?: GoogleVolume[] }>(url);

  return (data.items ?? [])
    .filter((item) => Boolean(item.volumeInfo?.title))
    .map((item) => {
      const info = item.volumeInfo ?? {};
      return {
        source: 'googlebooks' as const,
        sourceId: item.id,
        title: [info.title, info.subtitle].filter(Boolean).join(': '),
        authors: (info.authors ?? []).join(', '),
        synopsis: stripHtml(info.description),
        coverUrl: toHttps(info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail),
        year: info.publishedDate ? info.publishedDate.slice(0, 4) : null,
      };
    });
}

interface OpenLibraryDoc {
  key: string;
  title: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
}

export async function searchOpenLibrary(term: string): Promise<CatalogResult[]> {
  const url =
    'https://openlibrary.org/search.json?q=' +
    encodeURIComponent(term) +
    '&limit=20&fields=key,title,author_name,cover_i,first_publish_year';

  const data = await getJson<{ docs?: OpenLibraryDoc[] }>(url);

  return (data.docs ?? [])
    .filter((doc): doc is OpenLibraryDoc => Boolean(doc.key && doc.title))
    .map((doc) => ({
      source: 'openlibrary' as const,
      sourceId: doc.key,
      title: doc.title,
      authors: (doc.author_name ?? []).join(', '),
      synopsis: '',
      coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : null,
      year: doc.first_publish_year ? String(doc.first_publish_year) : null,
    }));
}

export interface CatalogSearchResult {
  results: CatalogResult[];
  source: 'googlebooks' | 'openlibrary';
}

export async function searchCatalog(term: string): Promise<CatalogSearchResult> {
  const query = term.trim();
  if (!query) return { results: [], source: 'openlibrary' };

  if (HAS_GOOGLE_BOOKS_KEY) {
    try {
      const results = await searchGoogleBooks(query);
      if (results.length > 0) return { results, source: 'googlebooks' };
    } catch {
      // Google Books sin cuota o sin red: probamos Open Library.
    }
  }

  try {
    return { results: await searchOpenLibrary(query), source: 'openlibrary' };
  } catch {
    throw new Error('No se ha podido buscar en el catálogo. Revisa tu conexión.');
  }
}

/** Open Library no devuelve la sinopsis en la búsqueda: la pedimos al añadir el libro. */
export async function enrichWithSynopsis(result: CatalogResult): Promise<CatalogResult> {
  if (result.synopsis || result.source !== 'openlibrary' || !result.sourceId) return result;

  try {
    const data = await getJson<{ description?: string | { value?: string } }>(
      `https://openlibrary.org${result.sourceId}.json`
    );
    const description =
      typeof data.description === 'string' ? data.description : (data.description?.value ?? '');
    return { ...result, synopsis: stripHtml(description) };
  } catch {
    return result;
  }
}
