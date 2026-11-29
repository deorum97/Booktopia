import { currentVersion } from '@/constants/changelog';

/**
 * Repositorio de GitHub donde se publican las versiones (pestaña Releases).
 * Tiene que ser público: la app consulta la API sin token.
 */
export const UPDATE_REPO = process.env.EXPO_PUBLIC_UPDATE_REPO || 'deorum97/Booktopia';

export const releasesPageUrl = `https://github.com/${UPDATE_REPO}/releases/latest`;

export interface AppUpdate {
  version: string;
  /** Enlace directo al .apk de la release o, si no lleva ninguno, a la página de la release. */
  downloadUrl: string;
  pageUrl: string;
  notes: string;
  publishedAt: string | null;
}

interface GitHubRelease {
  tag_name?: string;
  html_url?: string;
  body?: string | null;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string | null;
  assets?: { name?: string; browser_download_url?: string }[];
}

/** "v1.0.14" → [1, 0, 14]. Ignora sufijos como "-beta". */
function parseVersion(value: string): number[] {
  return value
    .trim()
    .replace(/^v/i, '')
    .split(/[-+]/)[0]
    .split('.')
    .map((part) => Number.parseInt(part, 10) || 0);
}

/** Positivo si `a` es más nueva que `b`. */
export function compareVersions(a: string, b: string): number {
  const left = parseVersion(a);
  const right = parseVersion(b);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * Mira la última release de GitHub. Devuelve la actualización si es más nueva que la
 * versión instalada, o `null` si ya estás al día. Lanza si no se ha podido consultar.
 */
export async function checkForUpdate(): Promise<AppUpdate | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    // 404: el repo no tiene releases todavía (o no es público).
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`GitHub respondió ${response.status}`);

    const release = (await response.json()) as GitHubRelease;
    if (!release.tag_name || release.draft || release.prerelease) return null;
    if (compareVersions(release.tag_name, currentVersion) <= 0) return null;

    const pageUrl = release.html_url || releasesPageUrl;
    const apk = release.assets?.find((asset) => asset.name?.toLowerCase().endsWith('.apk'));

    return {
      version: release.tag_name.replace(/^v/i, ''),
      downloadUrl: apk?.browser_download_url || pageUrl,
      pageUrl,
      notes: (release.body ?? '').trim(),
      publishedAt: release.published_at ?? null,
    };
  } finally {
    clearTimeout(timeout);
  }
}
