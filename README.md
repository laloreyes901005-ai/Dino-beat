# 🦖 Dino Music

Reproductor para web y Android que se empaqueta como APK con Capacitor. Tiene dos modos:

- **Radio en vivo (por defecto, gratis):** sin servidor ni claves. Busca y reproduce emisoras de todo el mundo usando [Radio Browser](https://www.radio-browser.info/), un directorio público.
- **Música (opcional):** si configurás `API_URL`, usa un pequeño servidor Node.js propio que busca y reproduce pistas de SoundCloud (requiere credenciales de SoundCloud, que hoy exigen suscripción Artist Pro).

## Características
- Búsqueda de emisoras (o de canciones y artistas en modo música), con estantes por género en el inicio.
- Reproductor con barra de progreso, anterior/siguiente, aleatorio y repetir.
- "Me gusta" guardados en el dispositivo (`localStorage`).
- Controles en la pantalla de bloqueo (Media Session).
- Módulo Android nativo (Java) con búsqueda de emisoras de radio vía Radio Browser. Aún no está conectado a la interfaz.

## Estructura
```
server.js            Servidor Express: /api/search, /api/stream/:id, /api/status
stream.js            Resuelve la URL de audio sin filtrar el token a hosts externos
public/              Interfaz web (index.html, app.js, style.css, config.js)
android-native/      Código Java que se integra al proyecto Capacitor durante CI
test/                Pruebas (Node, sin dependencias extra)
.github/workflows/   Workflow que compila el APK
```

## Requisitos
- Node.js 20 o superior
- Credenciales de la API de SoundCloud (`client_id` y `client_secret`)

## Uso local
```bash
npm install
npm start                # http://localhost:3000  (modo radio: no necesita claves)
```
Para el modo música, antes copiá `.env.example` a `.env` y completá `SOUNDCLOUD_CLIENT_ID` y `SOUNDCLOUD_CLIENT_SECRET`. Como la web local se sirve desde el mismo servidor, ahí `API_BASE` queda vacío y la app entra en modo radio; el modo música se usa en el APK con `API_URL`.
`npm run dev` reinicia el servidor al guardar cambios.

### Variables de entorno
| Variable | Descripción |
|---|---|
| `SOUNDCLOUD_CLIENT_ID` | Client ID de SoundCloud |
| `SOUNDCLOUD_CLIENT_SECRET` | Client Secret de SoundCloud |
| `PORT` | Puerto del servidor (por defecto `3000`) |

Nunca subas el archivo `.env` al repositorio (ya está en `.gitignore`).

## Publicar el servidor (solo modo música)
Subilo a Render, Railway o similar:
- **Start command:** `npm start`
- Configurá `SOUNDCLOUD_CLIENT_ID` y `SOUNDCLOUD_CLIENT_SECRET` como variables de entorno.
- Anotá la URL HTTPS pública (por ejemplo `https://tu-servidor.onrender.com`).

## Compilar el APK con GitHub Actions
1. **Modo radio (sin costo):** no configures nada.
   **Modo música:** en GitHub, **Settings > Secrets and variables > Actions > Variables > New repository variable** con nombre `API_URL` y la URL HTTPS de tu servidor (sin claves ni tokens).
2. Hacé push a `main`, o andá a **Actions > Crear APK Dino Music > Run workflow**.
3. Cuando termine en verde, abrí la ejecución y descargá el artefacto **`dino-music-apk`** (`app-debug.apk`).

Notas:
- `API_URL` es opcional. Sin ella el APK funciona como radio en vivo. Si está definida, debe empezar con `https://`.
- El workflow ejecuta las pruebas, genera el proyecto Android con Capacitor, copia el módulo nativo y corre `./gradlew assembleDebug`.
- El APK es de **debug** (sin firmar para tienda). Para publicar en Google Play hay que generar una versión release firmada.

## Pruebas
```bash
npm test
```
Cubre la resolución de streams, la lógica de la interfaz y la presencia del código nativo.

## Módulo Android nativo
El código de `android-native/src/main/java` se copia al proyecto generado por Capacitor y se compila dentro del APK (DEX). Expone el plugin `DinoRadio.searchStations({ query, limit })`. Más detalles en [`android-native/README.md`](android-native/README.md).

## Aviso
El contenido pertenece a sus autores en SoundCloud. Usá la API respetando sus [términos de uso](https://developers.soundcloud.com/docs/api/terms-of-use) y los límites de peticiones.
