# Integrar Dino Music (con módulo Android nativo / DEX) en tu repositorio GitHub

Este ZIP está aplanado: `package.json`, `server.js`, `public/`, `android-native/` y `.github/` quedan en la raíz.

## Pasos
1. Descomprimí el ZIP.
2. Copiá **el contenido** (no una carpeta envolvente) a la raíz de tu repositorio, reemplazando los archivos existentes. No subas `.env` ni secretos.
3. Confirmá que existan estas rutas:
   - `android-native/src/main/java/com/dino/music/MainActivity.java`
   - `android-native/src/main/java/com/dino/music/core/api/DinoApiClient.java`
   - `android-native/src/main/java/com/dino/music/core/radio/DinoRadioPlugin.java`
   - `.github/workflows/android.yml`
4. Commiteá en la rama `main`.
5. Pestaña **Actions** > **Crear APK Dino Music** > *Run workflow* (o esperá al push a `main`).
6. Al terminar en verde, abrí la ejecución y descargá el artefacto `dino-music-apk`.

## Variable `API_URL` (opcional)
Sin `API_URL` la app funciona como **radio en vivo** (Radio Browser, gratis, sin claves). Solo se necesita para el modo música con SoundCloud.

En GitHub: `Settings > Secrets and variables > Actions > Variables > New repository variable`.
- Nombre: `API_URL`
- Valor: URL HTTPS pública del backend (por ejemplo, `https://tu-backend.example`).

Si no está definida, el workflow compila igual y el APK queda en modo radio. Si está definida y no empieza con `https://`, el workflow falla. No pongas claves o tokens en `API_URL`.

## Nota técnica
El código Java se copia al proyecto Android generado por Capacitor durante CI y Gradle/D8 lo empaqueta en el APK como DEX. Este ZIP contiene código fuente, no un `classes.dex` precompilado. El bridge nativo de Radio existe, pero la interfaz web todavía no lo invoca.
