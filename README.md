# Dino Music
1. Subí el servidor a Render/Railway (Start: `npm start`) con `SOUNDCLOUD_CLIENT_ID` y `SOUNDCLOUD_CLIENT_SECRET`.
2. En GitHub: Settings > Secrets and variables > Actions > Variables > `API_URL` = `https://tu-servidor.onrender.com`
3. Push a `main` > pestaña Actions > "Build APK" > descargá `dino-music-apk`.

## Módulo Android nativo / DEX

El código Java en `android-native/src/main/java` se integra en el proyecto Android generado por Capacitor durante CI y queda compilado dentro de `classes.dex` del APK. Incluye cliente HTTPS, modelo de emisora, búsqueda Radio Browser y plugin nativo Capacitor. La interfaz aún no invoca el plugin; la integración de la pantalla Radio queda como etapa siguiente.
