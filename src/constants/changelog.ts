export interface ReleaseNote {
  version: string;
  date: string;
  changes: string[];
}

/** Historial completo, de la más reciente a la más antigua. Al publicar una versión nueva, añade su entrada arriba. */
export const releaseNotes: ReleaseNote[] = [
  {
    version: '1.0.16.1',
    date: '01/12/2026',
    changes: ['Versión de prueba para comprobar el aviso de actualización. No trae cambios.'],
  },
  {
    version: '1.0.16',
    date: '01/12/2026',
    changes: [
      'El aviso de versión nueva abre su página en GitHub: desde ahí pulsas Booktopia.apk para descargarla.',
      'Perfil más limpio: fuera la tarjeta con detalles técnicos de la app.',
    ],
  },
  {
    version: '1.0.15',
    date: '01/12/2026',
    changes: [
      'En la biblioteca de un amigo hay una pestaña nueva, En común, con los libros que tenéis los dos.',
      'Cada libro en común muestra si lo tienes pendiente o leído y tu puntuación, junto a las suyas.',
      'La cabecera de su biblioteca dice también cuántos libros compartís.',
    ],
  },
  {
    version: '1.0.14',
    date: '29/11/2026',
    changes: [
      'Cuando sale una versión nueva, la app te avisa al abrirla y te deja descargar el APK desde GitHub.',
      'Si eliges Más tarde, no vuelve a avisarte de esa misma versión.',
      'En Perfil hay una opción nueva, Buscar actualizaciones, para comprobarlo cuando quieras.',
    ],
  },
  {
    version: '1.0.13',
    date: '28/11/2026',
    changes: [
      'Sugiere un libro a un amigo desde su ficha: le llegará a su lista de Sugeridos con tu nombre y la fecha.',
      'En Sugeridos, pestaña Para ti, el + pasa el libro a tus pendientes y Descartar lo quita de la bandeja.',
      'La pestaña Enviados guarda lo que has recomendado y te dice si ya lo ha añadido a su biblioteca.',
      'El chip Sugeridos aparece en la biblioteca en cuanto tienes algo, con los libros que esperan en tu bandeja.',
    ],
  },
  {
    version: '1.0.12',
    date: '28/11/2026',
    changes: [
      'En Perfil hay un interruptor de Modo oscuro: fondo oscuro y letra clara en toda la app.',
      'La elección se guarda en el móvil, así que la app se abre directamente en el modo que eliges.',
      'Cambian también la barra de pestañas, los modales, el menú de carpetas y las pantallas de acceso.',
    ],
  },
  {
    version: '1.0.11',
    date: '28/11/2026',
    changes: [
      'Los modales de nickname, portada y sinopsis, carpetas y confirmación se abren centrados en la pantalla, sin quedarse pegados abajo.',
      'Al cambiar entre Pendientes y Leídos (o entre lista y cuadrícula) la lista entra con un fundido y un pequeño desplazamiento.',
      'Al marcar un libro como leído o pendiente su tarjeta se desvanece y el resto sube suavemente.',
      'El botón de estado de la ficha del libro hace un pequeño rebote al cambiar.',
    ],
  },
  {
    version: '1.0.10',
    date: '27/11/2026',
    changes: [
      'Al escribir el nickname, la sinopsis o la URL de la portada, el formulario sube con el teclado y el campo queda siempre a la vista.',
      'Los modales de nickname, portada y sinopsis, carpetas y confirmación se cierran al tocar fuera de ellos.',
      'Mantén pulsado un libro en tu biblioteca para meterlo en una carpeta o sacarlo.',
      'Desde ese menú también puedes crear una carpeta nueva y el libro entra dentro directamente.',
    ],
  },
  {
    version: '1.0.9',
    date: '27/11/2026',
    changes: [
      'Organiza tu biblioteca en carpetas: crea las que quieras desde el botón «Nueva carpeta».',
      'En la ficha de cada libro, toca una carpeta para meterlo o sacarlo; también puedes crear una carpeta nueva desde ahí.',
      'Toca una carpeta en la biblioteca para ver solo sus libros, y usa Renombrar o Eliminar.',
      'Al eliminar una carpeta sus libros no se borran: siguen en tu biblioteca como siempre.',
    ],
  },
  {
    version: '1.0.8',
    date: '27/11/2026',
    changes: [
      'La biblioteca tiene dos vistas: lista (con datos y valoración) y cuadrícula, que muestra solo las portadas.',
      'El botón junto al buscador cambia entre las dos vistas.',
    ],
  },
  {
    version: '1.0.7',
    date: '27/11/2026',
    changes: [
      'El APK incluye compatibilidad con móviles de 32 bits, como el Galaxy A13.',
      'Ya se puede instalar en Android 7 o superior en cualquier teléfono habitual.',
    ],
  },
  {
    version: '1.0.6',
    date: '27/11/2026',
    changes: [
      'Puedes cambiar la portada y la sinopsis de cualquier libro desde su ficha.',
      'La portada se elige de tu galería o pegando la URL de una imagen, y también se puede quitar.',
    ],
  },
  {
    version: '1.0.5',
    date: '27/11/2026',
    changes: [
      'Tu nickname es ahora el nombre de la cuenta: tócalo en Perfil para cambiarlo.',
      'Busca amigos por su nickname además de por su email.',
      'Los nicknames son únicos y no distinguen mayúsculas.',
    ],
  },
  {
    version: '1.0.4',
    date: '27/11/2026',
    changes: [
      'Amigos: añade a alguien por su email y acepta las solicitudes que te lleguen.',
      'Abre la biblioteca de un amigo y mira sus pendientes y leídos, solo con título y estrellas.',
      'Toca un título para leer su sinopsis y usa el + para sumarlo a tu lista cuando quieras.',
    ],
  },
  {
    version: '1.0.3',
    date: '27/11/2026',
    changes: [
      'Nueva ventana de novedades con el historial de versiones.',
      'Se abre sola al estrenar una versión nueva y se puede volver a ver desde Perfil.',
    ],
  },
  {
    version: '1.0.2',
    date: '27/11/2026',
    changes: [
      'Corregida la barra de navegación inferior: ya no queda debajo de los botones del sistema.',
    ],
  },
  {
    version: '1.0.1',
    date: '27/11/2026',
    changes: [
      'Primera compilación instalable para Android.',
      'Acceso con Google en la app instalada, además de email y contraseña.',
    ],
  },
  {
    version: '1.0.0',
    date: '27/11/2026',
    changes: [
      'Biblioteca personal con las listas Pendientes y Leídos.',
      'Catálogo de libros con portada y sinopsis (Google Books y Open Library).',
      'Valoración de 1 a 5 estrellas y cambio de estado desde cada libro.',
      'Alta manual con portada por URL o desde la galería.',
      'Acceso con email y contraseña, con la sesión guardada entre visitas.',
    ],
  },
];

/** Versión que anuncia la ventana de novedades: la última entrada del historial. */
export const currentVersion = releaseNotes[0]?.version ?? '1.0.0';
