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
3. **Mapeo flexible y privacidad (`mapColumns`):** Identifica las columnas por palabras clave en el encabezado (autor/crédito, carpeta Drive, momentos, descripción y foto portada opcional). Las columnas de **correo electrónico** y **buzón privado de moderación** quedan excluidas tanto del renderizado como del buscador.
4. **Curaduría por columna `Estado`:** Únicamente se publican las filas cuyo valor en `Estado` sea `"OK"` (sin distinguir mayúsculas/minúsculas). Si todavía no hay filas aprobadas, la web muestra automáticamente el aviso **Archivo en curaduría** junto con 3 tarjetas de demostración (`[MUESTRA]`).
5. **Portada con Plan A y Plan B:**
   - **Plan A:** Si la fila incluye un enlace de archivo de Google Drive como foto destacada (`/file/d/ID/`, `open?id=ID` o `?id=ID`), extrae el `FILE_ID` y carga su miniatura (`https://drive.google.com/thumbnail?id=FILE_ID&sz=w800`).
   - **Plan B:** Si no hay foto o falla su descarga (`onerror`), genera automáticamente una portada tipográfica ilustrada con el nombre del autor y el sello `CARPETA DRIVE • REGISTRO VERIFICADO`.

---

## Cómo usar o publicar

- **En local:** Podés abrir `index.html` directamente en el navegador o servir la carpeta con cualquier servidor estático (por ejemplo, `python3 -m http.server 8765`).
- **Deploy estático:** Compatible de forma directa con GitHub Pages, Netlify o Vercel sin configuración de build.

---

## Créditos y contacto

Iniciativa comunitaria creada por **Triana** para preservar la memoria colectiva de la UNPi.  
¿Dudas, consultas o solicitud de baja de algún enlace? Escribí a **tricota@gmail.com**.
