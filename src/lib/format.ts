export function formatDate(millis: number | null): string {
  if (!millis) return '';
  return new Date(millis).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** «hace 5 min», «ayer», «hace 4 días»; a partir de una semana, la fecha. */
export function formatRelative(millis: number | null): string {
  if (!millis) return 'hace un momento';

  const minutes = Math.floor((Date.now() - millis) / 60000);
  if (minutes < 1) return 'hace un momento';
  if (minutes < 60) return `hace ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;

  const days = Math.floor(hours / 24);
  if (days === 1) return 'ayer';
  if (days < 7) return `hace ${days} días`;

  return `el ${new Date(millis).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`;
}

export function initialsFrom(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return 'B';
  return trimmed.slice(0, 1).toUpperCase();
}

export function ratingLabel(rating: number): string {
  if (!rating) return 'Sin valorar';
  return `${rating} de 5`;
}
