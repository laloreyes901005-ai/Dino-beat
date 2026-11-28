# Integrar Dino Music Android Native / DEX en tu repositorio GitHub

Este paquete ya contiene el módulo nativo dentro del proyecto `dino-music/`.

## Método recomendado: reemplazar los archivos del repositorio
1. Descarga y descomprime este ZIP.
2. Copia la carpeta `dino-music/` a tu repositorio, reemplazando los archivos existentes (conserva tus archivos `.env`/secretos fuera del repositorio).
3. Confirma que estas rutas existen:
   - `android-native/src/main/java/com/dino/music/MainActivity.java`
   - `android-native/src/main/java/com/dino/music/core/api/DinoApiClient.java`
   - `android-native/src/main/java/com/dino/music/core/radio/DinoRadioPlugin.java`
   - `.github/workflows/android.yml`
4. En GitHub, agrega/commitea los cambios en la rama `main`.
5. Abre la pestaña **Actions** y ejecuta **Build APK** (o espera al push a `main`).
6. Cuando termine, abre el workflow exitoso, entra en **Artifacts** y descarga `dino-music-apk`.

## Variable obligatoria para el workflow
En GitHub: `Settings > Secrets and variables > Actions > Variables > New repository variable`.
- Nombre: `API_URL`
- Valor: URL HTTPS pública del backend Dino Music (por ejemplo, `https://tu-backend.example`).

El workflow falla intencionalmente si `API_URL` no está definida con una URL HTTPS. No pongas claves o tokens en `API_URL` ni los subas al repositorio.

## Nota técnica
El código Java del módulo se copia al proyecto Android generado por Capacitor durante CI y Gradle/D8 lo compila y empaqueta en el APK como DEX. Este ZIP contiene código fuente Android, no un `classes.dex` precompilado. El bridge nativo de Radio existe, pero la interfaz web todavía necesita invocarlo para que la búsqueda use el módulo nativo.
