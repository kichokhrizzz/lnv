# Pase · La Nueva Violencia (fan-made)

Generador de credenciales hecho por fans para **La Nueva Violencia** de Dillom.
Pones tu nombre, foto, nivel de acceso y canción favorita, y descargas tu pase como historia de Instagram (1080×1920) o solo la credencial.

> Proyecto de fans, sin relación oficial con Dillom ni su sello.

## Cómo funciona

- HTML + CSS + JavaScript puro, sin frameworks ni build.
- Todo se dibuja en un `<canvas>`. La foto **no se sube a ningún servidor**: se procesa en el navegador.
- QR con [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT, incluido en `vendor/`).
- Tipografías: Anton y Space Mono (Google Fonts).

```
index.html   → estructura de la página
styles.css   → estilos de la página
app.js       → dibujo de la credencial, filtros, descargas
config.js    → canciones, niveles, sellos, color, URL del QR  ← edita aquí
vendor/      → librería de QR
```

## Correrlo localmente

No necesitas instalar nada: Python 3 ya viene en macOS (con las Command Line Tools).

```bash
cd credencial-lnv
python3 -m http.server 8000
```

- La web: http://localhost:8000
- Las pruebas: http://localhost:8000/tests/ (corren en el navegador y muestran ✓/✗)

## Pruebas

Hay dos versiones de las mismas pruebas de humo:

- **En el navegador** (`tests/index.html`): sin instalar nada. Además de validar `config.js` y el QR, abre la app real, escribe un nombre, cambia nivel y canción, y revisa que la credencial se redibuje y se exporte como PNG sin errores.
- **En Node** (`tests/smoke.test.mjs`): las corre GitHub Actions automáticamente en cada push (pestaña *Actions* del repo). Si algún día instalas Node, también puedes correrlas con `node --test`.

## Publicarlo en GitHub Pages

1. Sube estos archivos a un repo público (por ejemplo `credencial-lnv`).
2. En el repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch**.
3. Elige la rama `main` y la carpeta `/ (root)` → **Save**.
4. En uno o dos minutos queda en `https://TU-USUARIO.github.io/credencial-lnv/`.

Después, en `config.js`, pon esa URL en `qrUrl` y el link del repo en `repoUrl`.

## Personalizar

En `config.js`:

| Campo     | Qué hace                                           |
|-----------|----------------------------------------------------|
| `accent`  | Color de sellos y detalles                         |
| `qrUrl`   | A dónde lleva el QR (vacío = la página misma)      |
| `repoUrl` | Link al código en el pie de la página              |
| `footer`  | Texto al pie de la historia                        |
| `songs`   | Sugerencias de canción favorita                    |
| `levels`  | Niveles de acceso                                  |
| `stamps`  | Frases del sello                                   |
