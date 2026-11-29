# Booktopia

Tu biblioteca personal en el móvil: busca libros, añádelos con portada y sinopsis, valóralos con estrellas y organízalos en **Pendientes**, **Leídos** y carpetas. Comparte tus listas con amigos y recomiéndales libros.

## 📥 Descargar

<p align="center">
  <a href="https://github.com/deorum97/Booktopia/releases/latest/download/Booktopia.apk">
    <img src="https://img.shields.io/badge/Descargar_APK-Android-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Descargar el APK para Android" />
  </a>
</p>

<p align="center">
  <a href="https://github.com/deorum97/Booktopia/releases/latest">Última versión</a> ·
  <a href="https://github.com/deorum97/Booktopia/releases">Todas las versiones</a>
</p>

**Cómo instalarlo**

1. Pulsa el botón de arriba desde el móvil para descargar el APK.
2. Ábrelo. Si Android lo pide, permite instalar apps de esta fuente.
3. Para actualizar, instala el APK nuevo encima: tu biblioteca se mantiene. La propia app te avisa cuando hay una versión nueva.

Funciona en Android 7 o superior, en móviles de 64 y de 32 bits.

## ✨ Qué puedes hacer

- **Buscar libros** por título, autor o ISBN (Google Books, con Open Library de respaldo).
- **Escanear el código de barras** de la contraportada para encontrar el libro al instante.
- **Añadir a mano** cualquier libro, con portada desde la galería o por URL.
- **Valorar** de 1 a 5 estrellas y marcar cada libro como pendiente o leído.
- **Organizar en carpetas** y ver la biblioteca en lista o en cuadrícula de portadas.
- **Editar** la portada y la sinopsis de cualquier libro.
- **Amigos**: añádelos por email o nickname, mira sus listas y suma sus libros a la tuya.
- **Sugerencias**: recomienda un libro a un amigo y recibe las suyas.
- **Modo oscuro** y aviso automático de versiones nuevas.

## 📝 Versiones

### 1.0.14 · 29/11/2026
- La app avisa al abrirla cuando hay una versión nueva y deja descargar el APK desde GitHub.
- Nueva opción **Buscar actualizaciones** en Perfil.

### 1.0.13 · 28/11/2026
- Sugiere libros a tus amigos desde su ficha; los recibidos aparecen en **Sugeridos** (Para ti / Enviados).

### 1.0.12 · 28/11/2026
- **Modo oscuro** en toda la app, activable desde Perfil.

### 1.0.11 · 28/11/2026
- Modales centrados y animaciones al cambiar de lista, de vista o de estado.

<details>
<summary><b>Versiones anteriores</b></summary>

### 1.0.10 · 27/11/2026
- Los formularios suben con el teclado y los modales se cierran al tocar fuera.
- Mantén pulsado un libro para meterlo o sacarlo de una carpeta.

### 1.0.9 · 27/11/2026
- **Carpetas**: créalas, renómbralas, elimínalas y mete libros desde su ficha.

### 1.0.8 · 27/11/2026
- Vista de la biblioteca en **lista** o **cuadrícula** de portadas.

### 1.0.7 · 27/11/2026
- Compatibilidad con móviles de 32 bits (Android 7 o superior).

### 1.0.6 · 27/11/2026
- Cambia la portada y la sinopsis de cualquier libro.

### 1.0.5 · 27/11/2026
- El **nickname** es el nombre de la cuenta y sirve para buscar amigos.

### 1.0.4 · 27/11/2026
- **Amigos**: solicitudes por email y acceso a sus listas.

### 1.0.3 · 27/11/2026
- Ventana de **Novedades** con el historial de versiones.

### 1.0.2 · 27/11/2026
- Corregida la barra inferior, que quedaba debajo de los botones del sistema.

### 1.0.1 · 27/11/2026
- Primer APK instalable y acceso con Google.

### 1.0.0 · 27/11/2026
- Biblioteca con Pendientes y Leídos, catálogo online, estrellas, alta manual y acceso con email.

</details>

## 🛠️ Desarrollo

Hecha con **Expo + React Native + TypeScript** y **Firebase** (Auth + Firestore).

1. Copia `.env.example` a `.env` y rellena la configuración de tu proyecto de Firebase (y, si quieres, la API key de Google Books).
2. Publica las reglas de Firestore: `firebase deploy --only firestore:rules`.
3. Arranca la app con `npm install` y `npm start`.

El acceso con Google no funciona en Expo Go: necesita un development build o el APK.

**Compilar el APK**

```
npx expo prebuild --platform android --no-install
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
```

Mantén siempre `armeabi-v7a`: sin él, el APK no se instala en móviles de 32 bits.

**Publicar una versión**

1. Sube la versión en `package.json` y `app.json` (también `android.versionCode`) y añade la entrada en `src/constants/changelog.ts` y en este README.
2. Crea una Release en GitHub con el tag `vX.Y.Z` y adjunta el APK con el nombre **`Booktopia.apk`**, para que funcione el botón de descarga.

## Licencia

[MIT](LICENSE)
