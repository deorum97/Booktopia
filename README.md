# Booktopia

App móvil (Expo + React Native + TypeScript) para gestionar tu biblioteca personal: buscar libros en un catálogo online, añadirlos con portada y sinopsis, valorarlos con estrellas y tenerlos ordenados en **Pendientes** y **Leídos**. Los datos se guardan en **Firebase** (Auth + Firestore).

## Qué hace

- **Catálogo**: búsqueda en Google Books; si no hay API key o falla la cuota, usa Open Library. Se guardan título, autor, portada y sinopsis.
- **Lector de código de barras**: en la pestaña Añadir puedes escanear el EAN/ISBN de la contraportada con la cámara; el código se busca en el catálogo y luego decides si lo añades.
- **Alta manual**: título (obligatorio), autor, sinopsis y portada por URL o desde la galería (comprimida y guardada en Firestore).
- **Valoración**: 1–5 estrellas, tocando de nuevo la misma estrella se quita la valoración.
- **Estado**: pendiente o leído, desde la tarjeta o desde el detalle.
- **Dos listas**: pestañas Pendientes / Leídos con contadores y buscador local.
- **Cuentas**: email + contraseña y Google.
- **Amigos**: añade a alguien por email o por su **nickname**; cuando acepte la solicitud verás sus listas con título y estrellas, su sinopsis al tocar el libro y un `+` para añadirlo a la tuya.
- **Vistas de la biblioteca**: lista con datos y valoración, o cuadrícula con solo las portadas; se alterna con el botón junto al buscador.
- **Carpetas**: crea carpetas desde la biblioteca y mete o saca libros desde la ficha de cada libro. Se pueden renombrar y eliminar; al eliminar una carpeta sus libros siguen en la biblioteca.
- **Editar un libro**: desde su ficha puedes cambiar la portada (galería o URL) y la sinopsis.
- **Nickname**: es el nombre de la cuenta; se cambia tocándolo en Perfil y es único (no distingue mayúsculas).

## Requisitos

- Node 22.13 o superior y npm.
- Un proyecto de Firebase con **Authentication** (Email/Password y Google) y **Cloud Firestore**.
- Opcional: API key de Google Books (Google Cloud Console → habilitar *Books API* → API key).

## Configuración

1. Copia `.env.example` a `.env` y rellena los valores de Firebase:

   ```
   EXPO_PUBLIC_FIREBASE_API_KEY=...
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   EXPO_PUBLIC_FIREBASE_APP_ID=...
   EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY=...
   ```

   Los encuentras en Firebase → Configuración del proyecto → Tus apps → app Web.

2. Publica las reglas de seguridad (cada usuario solo accede a su propia biblioteca):

   ```
   npm install -g firebase-tools
   firebase login
   firebase use TU_PROJECT_ID
   firebase deploy --only firestore:rules
   ```

   Las reglas están en `firestore.rules`.

3. Arranca la app:

   ```
   npm install
   npm start
   ```

   - Móvil: instala **Expo Go** y escanea el QR.
   - Navegador: pulsa `w` o ejecuta `npm run web`.
   - Android nativo: `npx expo run:android`.

## Google Sign-In

El acceso con Google **no funciona en Expo Go**: el redirect de Expo Go no es aceptado por Google desde el SDK 48. Necesita un development build:

1. Firebase → Authentication → habilita el proveedor **Google**.
2. Añade la huella **SHA-1** del keystore de debug en Firebase → Configuración del proyecto → Tus apps → Android.
3. Descarga `google-services.json` y colócalo en la raíz; añade la ruta en `app.json` (`android.googleServicesFile`) y el plugin `@react-native-google-signin/google-signin`.
4. Rellena `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` con el client ID **Web** de Google Cloud.
5. Compila: `npx expo run:android`.

En la versión web del proyecto el botón de Google usa el popup de Firebase y funciona sin build nativo.

## Estructura

```
src/
  app/                 rutas (expo-router)
    (auth)/            login y registro
    (tabs)/            biblioteca, añadir, perfil
    book/[id].tsx      detalle del libro
    add-manual.tsx     formulario manual
  components/          UI reutilizable (botones, estrellas, tarjetas…)
  context/auth.tsx     sesión y perfil
  hooks/use-books.ts   suscripción en vivo a Firestore
  lib/                 firebase, catálogo, CRUD y errores
firestore.rules        reglas de seguridad
```

## Datos

```
users/{uid}
  email, displayName, photoURL, createdAt, lastLoginAt

users/{uid}/books/{bookId}
  title, authors, synopsis, coverUrl, source, sourceId,
  status ("pending" | "read"), rating (0–5), createdAt, updatedAt

users/{uid}/folders/{folderId}
  name, bookIds (ids de books), createdAt, updatedAt

users/{uid}/friends/{friendUid}
  status ("pending" | "accepted"), direction ("sent" | "received"),
  displayName, email, createdAt

userDirectory/{email}
  uid, displayName

nicknames/{nickname}
  uid, nickname
```

Los libros de otro usuario solo se pueden leer si en `users/{uid}/friends/{miUid}` figura
`status: "accepted"`, y solo el dueño puede aceptar su propia solicitud.

## Comprobaciones

```
npm run typecheck
npm run lint
```

## Compilar el APK

```
npx expo prebuild --platform android --no-install
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a
```

Incluye siempre `armeabi-v7a` junto a `arm64-v8a`: hay móviles de 32 bits (por ejemplo el
Galaxy A13 con Exynos 850) en los que un APK solo arm64 no se puede instalar.
