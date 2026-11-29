const messages: Record<string, string> = {
  'auth/invalid-email': 'Ese email no parece válido.',
  'auth/missing-password': 'Escribe tu contraseña.',
  'auth/missing-email': 'Escribe tu email.',
  'auth/weak-password': 'La contraseña necesita al menos 6 caracteres.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
  'auth/invalid-credential': 'Email o contraseña incorrectos.',
  'auth/wrong-password': 'Email o contraseña incorrectos.',
  'auth/user-not-found': 'No hay ninguna cuenta con ese email.',
  'auth/too-many-requests': 'Demasiados intentos seguidos. Espera un momento e inténtalo de nuevo.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu red e inténtalo de nuevo.',
  'auth/operation-not-allowed': 'Ese método de acceso no está habilitado en Firebase.',
  'auth/popup-closed-by-user': 'Has cerrado la ventana de Google.',
  'auth/cancelled-popup-request': 'Has cerrado la ventana de Google.',
  'auth/account-exists-with-different-credential':
    'Ese email ya está registrado con otro método de acceso.',
  'auth/requires-recent-login': 'Vuelve a iniciar sesión para hacer este cambio.',
  'permission-denied': 'No tienes permiso para acceder a estos datos.',
  unavailable: 'No se pudo conectar con el servidor. Inténtalo de nuevo.',
  'failed-precondition': 'Falta un índice en Firestore. Revisa la configuración de la base de datos.',
};

export function messageForError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  if (code && messages[code]) return messages[code];

  if (error instanceof Error && error.message) {
    if (/HTTP 429|quota/i.test(error.message)) {
      return 'El catálogo está saturado ahora mismo. Inténtalo en unos segundos.';
    }
    return error.message;
  }

  return 'Algo ha salido mal. Inténtalo de nuevo.';
}
