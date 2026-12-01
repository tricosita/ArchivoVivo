# Archivo Vivo UNPi — Memoria Colectiva

**Archivo Vivo UNPi** es una micro-web estática comunitaria y autogestiva para que estudiantes de la **Universidad Nacional de Pilar (UNPi)** compartan y exploren carpetas de Google Drive con fotos y videos de la **Noche de las Universidades 2026** y de la **1° Camada de Graduados**.

Pensada con estética de fanzine editorial contemporáneo y enfoque *mobile-first*, funciona como una vidriera visual abierta sin backend ni procesos de compilación.

---

## Estructura del proyecto

```text
.
├── index.html   # Estructura semántica, masthead, filtros, barra de búsqueda y colofón
├── styles.css   # Sistema visual editorial (modo claro, bordes nítidos y sombras sólidas)
├── app.js       # Conexión en vivo al CSV, parser RFC 4180, filtrado y portadas dinámicas
├── .gitignore   # Exclusión de archivos del sistema (.DS_Store)
└── README.md    # Documentación del proyecto
```

---

## Cómo funciona la conexión con Google Sheets

1. **Carga desde formulario:** Quienes participan envían el enlace público de su carpeta de Google Drive mediante el formulario comunitario (`+ Sumar mi carpeta`).
2. **Lectura en vivo del CSV:** Al abrir la web, `app.js` descarga en tiempo real la hoja publicada en formato CSV desde Google Sheets mediante `fetch` (`cache: 'no-store'`) y la procesa con un parser RFC 4180 (`parseCSV`) que soporta comas, comillas escapadas (`""`) y saltos de línea dentro de las celdas.
3. **Mapeo exacto de columnas y privacidad (`mapColumns`):** Toma los índices reales del formulario (`0`: marca temporal, `2`: autor/crédito, `3`: carpeta Drive, `4`: momentos, `5`: foto portada opcional, `7`: breve descripción, `8`: `Estado`) y busca dinámicamente las columnas `Likes` y `Copias` por su nombre exacto en la fila de encabezados. Si la descripción viene vacía, muestra un texto de respaldo comunitario. Las columnas privadas (`1`: correo electrónico y `6`: buzón libre) quedan completamente excluidas.
4. **Moderación reactiva en `Estado` (columna `8`):** Publicación automática por defecto para toda fila cuya columna `Estado` esté vacía o diga `"OK"` (sin distinguir mayúsculas/minúsculas); cualquier otro valor como `"Pendiente"`, `"Baja"` u `"Oculto"` oculta la carpeta de inmediato. Solo si no hay filas válidas se muestra el aviso **Archivo en curaduría** junto con tarjetas de muestra.
5. **Portada con Plan A y Plan B:**
   - **Plan A:** Si la fila incluye un enlace de archivo de Google Drive como foto destacada (`/file/d/ID/`, `open?id=ID` o `?id=ID`), extrae el `FILE_ID` y carga su miniatura (`https://drive.google.com/thumbnail?id=FILE_ID&sz=w800`).
   - **Plan B:** Si no hay foto o falla su descarga (`onerror`), genera automáticamente una portada tipográfica ilustrada con el nombre del autor y el sello `CARPETA DRIVE • REGISTRO VERIFICADO`.
6. **Analítica e interacción en tiempo real (Google Apps Script):**
   - **Visitas por sesión:** Al cargar la web, si `sessionStorage` aún no tiene `unpi_visited`, envía un `POST` (`mode: 'no-cors'`) con `{ action: 'visit' }` al Web App de Google Apps Script.
   - **Corazoncitos (`♥`):** Lee el contador inicial desde la columna `Likes` del CSV y guarda en `localStorage` (`unpi_liked_urls`) qué carpetas ya recibieron corazón desde el dispositivo para limitar a 1 like por álbum con UI optimista y registro `{ action: 'like', driveUrl }`.
   - **Tracking de copias (`Copiar link`):** Al copiar el enlace de una carpeta, envía en segundo plano `{ action: 'copy', driveUrl }` para actualizar la columna `Copias` en el Sheet.
7. **Exploración, viralidad y guía rápida:**
   - **Ordenamiento inteligente:** Permite alternar entre `Más recientes` (últimas carpetas agregadas al Sheet primero) y `Más queridos ♥` (orden descendente por `Likes`), combinado en tiempo real con el buscador y los filtros por momento.
   - **Compartir web (`Compartir web ↗`):** Usa el menú nativo del celular (`navigator.share`) para difundir en WhatsApp/redes con fallback automático al portapapeles en desktop.
   - **Instructivo de 3 pasos:** Modal fanzine (`¿Cómo subo mi carpeta en 30 seg? 💡`) con guía visual para crear la carpeta en Drive, habilitar acceso público y enviarla al formulario.

---

## Cómo usar o publicar

- **En local:** Podés abrir `index.html` directamente en el navegador o servir la carpeta con cualquier servidor estático (por ejemplo, `python3 -m http.server 8765`).
- **Deploy estático:** Compatible de forma directa con GitHub Pages, Netlify o Vercel sin configuración de build.

---

## Créditos y contacto

Iniciativa comunitaria creada por **Triana** para preservar la memoria colectiva de la UNPi.  
¿Dudas, consultas o solicitud de baja de algún enlace? Escribí a **tricota@gmail.com**.
