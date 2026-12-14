# Gym Tracker Pro v2

## Archivos
- `index.html`: la app completa en un solo archivo (React, Tailwind, Lucide y canvas-confetti incluidos). Funciona sin señal.
- `manifest.webmanifest`, `sw.js`, `icon-*.png`: lo que hace falta para instalarla como app (PWA).
- `src/`: código fuente. `URL_API_SHEETS` está arriba de todo en `src/App.jsx`.
- `apps-script-Code.gs`: receptor opcional para Google Sheets.

Si alguna vez querés recompilar: `npm i react@18.3.1 react-dom@18.3.1 lucide-react@0.460.0 canvas-confetti@1.9.3 esbuild@0.24.0 tailwindcss@3.4.17` y ajustá la ruta del `cd` en `build.sh`.

## Usarla como app en el celu (recomendado)
1. Entrá a app.netlify.com/drop y arrastrá la carpeta con `index.html`, `manifest.webmanifest`, `sw.js` y los tres `icon-*.png`.
2. Abrí el link que te da en el celu y elegí **Agregar a pantalla de inicio** (iPhone: botón Compartir; Android: menú ⋮).
3. Si ya tenés datos en el link de Claude: ahí, IA / Sync › Respaldo completo › Copiar respaldo; en la app nueva, pegalo y tocá Restaurar.

## Pasar los datos a Sheets
- **Sin configurar nada:** IA / Sync › CSV de series o CSV de check-ins, y en Google Sheets: Archivo › Importar.
- **Automático (opcional, solo desde tu propio hosting):**
  1. Hoja nueva › Extensiones › Apps Script. Pegá `apps-script-Code.gs` y guardá.
  2. Implementar › Nueva implementación › Aplicación web. Ejecutar como: Yo. Acceso: Cualquier usuario.
  3. Copiá la URL que termina en `/exec` y pegala en IA / Sync › Google Sheets.
  Las hojas Series, Maquinas, Bienestar, Sesiones y Planes se crean solas. Si ya tenías la versión anterior del script, pegá el nuevo y hacé Implementar › Gestionar implementaciones › Editar › Nueva versión (la URL no cambia). Borrá las hojas viejas para que se creen con las columnas nuevas.

El link de Claude bloquea conexiones a otros sitios, así que ahí la sincronización automática queda en cola. Todo lo demás funciona igual.
