set -e
cd /tmp/gtp
npx tailwindcss -i src/index.css -o dist/app.css --minify 2>/dev/null
npx esbuild src/main.jsx --bundle --minify --format=iife --define:process.env.NODE_ENV='"production"' --outfile=dist/app.js --log-level=warning
python3 - <<'PY'
css=open('dist/app.css').read(); js=open('dist/app.js').read().replace('</script','<\\/script')
html=f'''<!DOCTYPE html>
<html lang="es-AR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#09090b">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>Gym Tracker Pro</title>
<meta name="claude:search" content="Registro de entrenamiento de gimnasio para el móvil, con tema oscuro y acentos verde esmeralda. Se registran series con carga sugerida, repeticiones y RPE, con temporizador de descanso y récords por 1RM estimado. Incluye check-in diario, rachas semanales, logros, tendencia de peso y un generador de prompts para importar rutinas en JSON. Es un workout tracker o bitácora de gym.">
<style>{css}</style>
</head>
<body>
<div id="root"><p style="padding:24px;color:#a1a1aa;font:16px system-ui">Cargando Gym Tracker Pro…</p></div>
<script>{js}</script>
</body>
</html>'''
open('dist/index.html','w').write(html)
import shutil,glob
[shutil.copy(f,'dist/') for f in glob.glob('pwa/*')]
print(len(html))
PY
