# Taller MFC — sitio + panel admin (Netlify Blobs)

## Estructura
- `public/` sitio (index.html, style.css, script.js, content.js, img/) y panel en `public/admin/`
- `netlify/functions/api.mjs` login, contenido e imágenes (guardados en Netlify Blobs)
- `netlify.toml` y `package.json`

## Publicar
1. Subí esta carpeta a un repositorio de GitHub y conectalo en Netlify ("Add new site > Import from Git").
   (Alternativa: `npm i -g netlify-cli`, luego `npm install` y `netlify deploy --prod`.)
   No sirve arrastrar la carpeta a Netlify Drop: las funciones necesitan instalar dependencias.
2. En Netlify: Site configuration > Environment variables, creá:
   - `ADMIN_USER`      usuario del admin
   - `ADMIN_PASSWORD`  contraseña del admin
   - `AUTH_SECRET`     texto largo y aleatorio (mínimo 16 caracteres) para firmar la sesión
3. Redeploy y entrá a `https://TU-SITIO/admin/`.

## Probar en tu PC
`npm install`, crear `.env` con las 3 variables y correr `netlify dev`.

## Ahorro de créditos
- El contenido del sitio se sirve desde el caché del CDN y se purga solo al guardar.
- Las imágenes subidas se cachean 1 año (cada subida tiene un nombre único).
- Las imágenes se reducen a 1800 px en tu navegador antes de subirse.
