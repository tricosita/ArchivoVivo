(function (root) {
  'use strict';

  const CSV_URL =
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vQV92lqmipVpdipUX6BD6TDGM7Tzseeb4IIE5oLVRAPlrBd2PijE_A9FMX8nR1MIp1nYnaeyHOLgA1k/pub?gid=490119089&single=true&output=csv';
  const FORM_URL = 'https://forms.gle/NtkVRGHhhLXMQtRU7';
  const APPS_SCRIPT_URL =
    'https://script.google.com/macros/s/AKfycbymDiR4u6j482fo9AQbcTntLARflPnpUy3TrRK3uPtIoVXVg77ClBV_5G063zJoqeo/exec';

  const SITE_SHARE_URL = 'https://tricosita.github.io/ArchivoVivo/';
  const SITE_SHARE_TITLE = 'Archivo Vivo UNPi — Noche de las Universidades';
  const SITE_SHARE_TEXT =
    'Mirá y sumá tus fotos y videos de la Noche de las Universidades y la 1° camada de recibidos de la UNPi 👇';

  const VISIT_STORAGE_KEY = 'unpi_visited';
  const LIKED_URLS_STORAGE_KEY = 'unpi_liked_urls';

  const COVER_THEMES = ['sun', 'tangerine', 'emerald', 'electric'];

  const CATEGORIES = [
    {
      key: 'graduados',
      label: '🎓 Primeros Graduados',
      badgeClass: 'tag-badge--graduados',
      keywords: ['graduad', 'egresad', 'primera camada', '1° camada', '1ra camada', 'diploma', 'titulo']
    },
    {
      key: 'noche',
      label: '🌙 Noche de las Universidades',
      badgeClass: 'tag-badge--noche',
      keywords: ['noche de las universidades', 'noche', 'recorrida', 'pasillo', 'aulas']
    },
    {
      key: 'escenario',
      label: '🎶 Escenario / Bandas',
      badgeClass: 'tag-badge--escenario',
      keywords: ['escenario', 'banda', 'musica', 'recital', 'show', 'vivo', 'sonido']
    },
    {
      key: 'gente',
      label: '📸 Gente / Backstage',
      badgeClass: 'tag-badge--gente',
      keywords: ['gente', 'backstage', 'amig', 'publico', 'retrato', 'companer', 'mates', 'previa']
    }
  ];

  // Tarjetas de demostración cuando el archivo está en curaduría (sin filas con Estado = "OK")
  const DEMO_CARDS = [
    {
      id: 'demo-1',
      timestamp: '',
      author: '@camila.fotos.unpi',
      driveUrl: 'https://drive.google.com/',
      moments: [
        { key: 'graduados', label: '🎓 Primeros Graduados', badgeClass: 'tag-badge--graduados' },
        { key: 'gente', label: '📸 Gente / Backstage', badgeClass: 'tag-badge--gente' }
      ],
      description:
        'Abrazos con familias en el patio central, togas improvisadas y los primeros retratos de nuestra primera camada de graduados.',
      thumbnailUrl: null,
      likes: 12,
      copies: 4,
      arrivalOrder: 0,
      isDemo: true
    },
    {
      id: 'demo-2',
      timestamp: '',
      author: 'Lucas & Taller Visual',
      driveUrl: 'https://drive.google.com/',
      moments: [
        { key: 'noche', label: '🌙 Noche de las Universidades', badgeClass: 'tag-badge--noche' },
        { key: 'escenario', label: '🎶 Escenario / Bandas', badgeClass: 'tag-badge--escenario' }
      ],
      description:
        'Recorrida nocturna por los pasillos iluminados, proyecciones en el playón y clips en vertical de las bandas tocando en vivo.',
      thumbnailUrl: null,
      likes: 8,
      copies: 2,
      arrivalOrder: 1,
      isDemo: true
    },
    {
      id: 'demo-3',
      timestamp: '',
      author: '@archivo.graduadxs26',
      driveUrl: 'https://drive.google.com/',
      moments: [
        { key: 'noche', label: '🌙 Noche de las Universidades', badgeClass: 'tag-badge--noche' },
        { key: 'gente', label: '📸 Gente / Backstage', badgeClass: 'tag-badge--gente' }
      ],
      description:
        'Mateadas, carteles pintados a mano y postales espontáneas del backstage antes de subir al escenario principal.',
      thumbnailUrl: null,
      likes: 5,
      copies: 1,
      arrivalOrder: 2,
      isDemo: true
    }
  ];

  /**
   * Normaliza texto removiendo diacríticos, colapsando espacios y pasando a minúsculas.
   */
  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Parser RFC 4180 robusto: maneja BOM, comillas dobles, comillas escapadas ("")
   * y saltos de línea o comas dentro de celdas entrecomilladas.
   */
  function parseCSV(text) {
    const cleanText = String(text || '').replace(/^\uFEFF/, '');
    const rows = [];
    let currentRow = [];
    let currentField = '';
    let inQuotes = false;

    for (let i = 0; i < cleanText.length; i += 1) {
      const ch = cleanText[i];
      const next = cleanText[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          currentField += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          currentField += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i += 1;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }

    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField);
      rows.push(currentRow);
    }

    // Descartar filas completamente vacías al final o intermedias
    return rows.filter((row) => row.some((cell) => String(cell).trim() !== ''));
  }

  /**
   * Mapea encabezados del Sheet tolerando variaciones y saltos de línea.
   * Excluye explícitamente correo electrónico y buzón privado de moderación.
   */
  function mapColumns(headers) {
    const normalizedHeaders = headers.map((h) => normalizeText(h));
    const map = {
      timestamp: -1,
      author: -1,
      driveUrl: -1,
      moments: -1,
      description: -1,
      coverUrl: -1,
      status: -1,
      likes: -1,
      copies: -1
    };

    const isPrivateOrEmail = (norm) =>
      norm.includes('correo') ||
      norm.includes('email') ||
      norm.includes('e-mail') ||
      norm.includes('buzon') ||
      norm.includes('no se publica') ||
      norm.includes('moderacion') ||
      norm.includes('privad');

    normalizedHeaders.forEach((norm, idx) => {
      if (isPrivateOrEmail(norm)) {
        return;
      }

      if (
        map.timestamp === -1 &&
        (norm.includes('marca temporal') || norm.includes('timestamp') || norm === 'fecha')
      ) {
        map.timestamp = idx;
        return;
      }

      if (
        map.status === -1 &&
        (norm === 'estado' || norm.includes('estado') || norm === 'status' || norm.includes('aprobado'))
      ) {
        map.status = idx;
        return;
      }

      if (
        map.author === -1 &&
        (norm.includes('nombre') ||
          norm.includes('apodo') ||
          norm.includes('instagram') ||
          norm.includes('credito') ||
          norm.includes('autor'))
      ) {
        map.author = idx;
        return;
      }

      if (
        map.coverUrl === -1 &&
        (norm.includes('foto') ||
          norm.includes('portada') ||
          norm.includes('vista previa') ||
          norm.includes('destacada') ||
          norm.includes('imagen'))
      ) {
        map.coverUrl = idx;
        return;
      }

      if (
        map.driveUrl === -1 &&
        (norm.includes('carpeta') || norm.includes('google drive') || norm.includes('drive'))
      ) {
        map.driveUrl = idx;
        return;
      }

      if (
        map.moments === -1 &&
        (norm.includes('momento') || norm.includes('etiqueta') || norm.includes('categoria'))
      ) {
        map.moments = idx;
        return;
      }

      if (
        map.likes === -1 &&
        (norm === 'likes' || norm === 'like' || norm.startsWith('likes') || norm.includes('corazon') || norm.includes('me gusta'))
      ) {
        map.likes = idx;
        return;
      }

      if (
        map.copies === -1 &&
        (norm === 'copias' || norm === 'copies' || norm.startsWith('copias') || norm.includes('compartid'))
      ) {
        map.copies = idx;
        return;
      }

      if (
        map.description === -1 &&
        (norm.includes('descripcion') ||
          norm.includes('describi') ||
          norm.includes('registraste') ||
          norm.includes('resena') ||
          norm.includes('detalle'))
      ) {
        map.description = idx;
      }
    });

    // Respaldo posicional seguro sólo si no se reconoció ningún encabezado clave,
    // excluyendo siempre correo, buzón privado e índices ya asignados.
    const hasRecognizedHeaders =
      map.author !== -1 || map.driveUrl !== -1 || map.moments !== -1 || map.status !== -1;

    if (!hasRecognizedHeaders) {
      const used = new Set(Object.values(map).filter((idx) => idx !== -1));
      const safeCandidates = normalizedHeaders
        .map((norm, idx) => ({ norm, idx }))
        .filter(({ norm, idx }) => !isPrivateOrEmail(norm) && !used.has(idx))
        .map(({ idx }) => idx);

      const assignNext = (current) => (current !== -1 ? current : safeCandidates.shift() ?? -1);
      map.timestamp = assignNext(map.timestamp);
      map.author = assignNext(map.author);
      map.driveUrl = assignNext(map.driveUrl);
      map.moments = assignNext(map.moments);
      map.description = assignNext(map.description);
      map.coverUrl = assignNext(map.coverUrl);
    }

    return map;
  }

  /**
   * Valida que una URL sea únicamente http: o https: para evitar esquemas inseguros.
   * Conserva el texto original cuando ya trae protocolo válido para coincidir exacto con el Sheet.
   */
  function sanitizeHttpUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return null;

    const hasExplicitProtocol = /^https?:\/\//i.test(trimmed);
    let candidate = trimmed;
    if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(candidate)) {
      if (/^(?:www\.)?(?:drive|docs)\.google\.com\//i.test(candidate) || /^[a-z0-9.-]+\.[a-z]{2,}\//i.test(candidate)) {
        candidate = 'https://' + candidate;
      } else {
        return null;
      }
    }

    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return hasExplicitProtocol ? trimmed : parsed.toString();
      }
    } catch (_err) {
      return null;
    }

    return null;
  }

  /**
   * Convierte una celda numérica (Likes / Copias) en entero >= 0.
   */
  function parseNonNegativeInt(value) {
    const parsed = Number.parseInt(String(value || '').trim(), 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  /**
   * Extrae FILE_ID de enlaces de archivo de Google Drive (/file/d/ID, id=ID, open?id=ID)
   * y lo convierte a URL de miniatura. Rechaza enlaces de carpetas (/folders/).
   */
  function extractDriveFileId(rawUrl) {
    const safeUrl = sanitizeHttpUrl(rawUrl);
    if (!safeUrl) return null;

    try {
      const parsed = new URL(safeUrl);
      if (!/(^|\.)drive\.google\.com$/i.test(parsed.hostname)) {
        return null;
      }

      if (/\/folders\//i.test(parsed.pathname)) {
        return null;
      }

      const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
      if (fileMatch) return fileMatch[1];

      const genericPathMatch = parsed.pathname.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
      if (genericPathMatch) return genericPathMatch[1];

      const idParam = parsed.searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
        return idParam;
      }
    } catch (_err) {
      return null;
    }

    return null;
  }

  function getDriveThumbnailUrl(rawUrl) {
    const fileId = extractDriveFileId(rawUrl);
    return fileId ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(fileId) + '&sz=w800' : null;
  }

  /**
   * Clasifica etiquetas separadas por coma en las 4 categorías oficiales del archivo.
   */
  function parseMoments(rawMoments) {
    const text = String(rawMoments || '').trim();
    if (!text) return [];

    const parts = text
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);

    const seenKeys = new Set();
    const badges = [];

    parts.forEach((part) => {
      const norm = normalizeText(part);
      const matched = CATEGORIES.find((cat) => cat.keywords.some((kw) => norm.includes(kw)));

      if (matched) {
        if (!seenKeys.has(matched.key)) {
          seenKeys.add(matched.key);
          badges.push({
            key: matched.key,
            label: matched.label,
            badgeClass: matched.badgeClass
          });
        }
      } else {
        badges.push({
          key: 'other-' + norm,
          label: part,
          badgeClass: 'tag-badge--default'
        });
      }
    });

    return badges;
  }

  /**
   * Procesa el CSV completo: filtra filas con Estado === "OK" (case-insensitive)
   * y determina si corresponde mostrar el modo curaduría con tarjetas de muestra.
   */
  function buildArchiveFromCsv(csvText) {
    const rows = parseCSV(csvText);
    if (rows.length === 0) {
      return { isCurationMode: true, items: DEMO_CARDS.slice() };
    }

    const headers = rows[0];
    const colMap = mapColumns(headers);
    const dataRows = rows.slice(1);

    if (colMap.status === -1 || dataRows.length === 0) {
      return { isCurationMode: true, items: DEMO_CARDS.slice() };
    }

    const approvedItems = [];

    dataRows.forEach((row, idx) => {
      const statusRaw = colMap.status >= 0 ? String(row[colMap.status] || '').trim().toUpperCase() : '';
      if (statusRaw !== 'OK') return;

      const driveUrl = sanitizeHttpUrl(colMap.driveUrl >= 0 ? row[colMap.driveUrl] : '');
      if (!driveUrl) return;

      const authorRaw = colMap.author >= 0 ? String(row[colMap.author] || '').trim() : '';
      const author = authorRaw || 'Estudiante UNPi';
      const description = colMap.description >= 0 ? String(row[colMap.description] || '').trim() : '';
      const moments = parseMoments(colMap.moments >= 0 ? row[colMap.moments] : '');
      const coverRaw = colMap.coverUrl >= 0 ? row[colMap.coverUrl] : '';
      const thumbnailUrl = getDriveThumbnailUrl(coverRaw);
      const likes = colMap.likes >= 0 ? parseNonNegativeInt(row[colMap.likes]) : 0;
      const copies = colMap.copies >= 0 ? parseNonNegativeInt(row[colMap.copies]) : 0;

      approvedItems.push({
        id: 'row-' + (idx + 1),
        timestamp: colMap.timestamp >= 0 ? String(row[colMap.timestamp] || '').trim() : '',
        author,
        driveUrl,
        moments,
        description:
          description ||
          'Carpeta compartida por la comunidad UNPi para preservar los recuerdos de la jornada.',
        thumbnailUrl,
        likes,
        copies,
        arrivalOrder: idx,
        isDemo: false
      });
    });

    if (approvedItems.length === 0) {
      return { isCurationMode: true, items: DEMO_CARDS.slice() };
    }

    return { isCurationMode: false, items: approvedItems };
  }

  /**
   * Ordena una copia de las tarjetas por "Más recientes" (últimas del Sheet primero)
   * o "Más queridos ♥" (mayor cantidad de Likes primero, desempatando por más recientes).
   */
  function sortItems(items, sortBy) {
    const list = Array.isArray(items) ? items.slice() : [];
    const getOrder = (entry) => (typeof entry.arrivalOrder === 'number' ? entry.arrivalOrder : 0);

    if (sortBy === 'likes') {
      return list.sort((a, b) => {
        const diffLikes = (b.likes || 0) - (a.likes || 0);
        if (diffLikes !== 0) return diffLikes;
        return getOrder(b) - getOrder(a);
      });
    }

    return list.sort((a, b) => getOrder(b) - getOrder(a));
  }

  /**
   * Envía un evento silencioso al Google Apps Script Web App en segundo plano.
   */
  function sendAnalyticsEvent(payload) {
    if (typeof fetch !== 'function') return Promise.resolve(false);

    try {
      return fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload),
        keepalive: true
      })
        .then(() => true)
        .catch(() => false);
    } catch (_err) {
      return Promise.resolve(false);
    }
  }

  /**
   * Registra la visita una sola vez por sesión usando sessionStorage.
   */
  function trackVisitOnce() {
    try {
      if (typeof sessionStorage !== 'undefined') {
        if (sessionStorage.getItem(VISIT_STORAGE_KEY)) {
          return false;
        }
        sessionStorage.setItem(VISIT_STORAGE_KEY, 'true');
      }
    } catch (_err) {
      // Si sessionStorage está bloqueado, igualmente evitamos romper la carga
      return false;
    }

    sendAnalyticsEvent({ action: 'visit' });
    return true;
  }

  /**
   * Lee y guarda las URLs de carpetas ya likeadas en este dispositivo (localStorage).
   */
  function readLikedUrls() {
    try {
      if (typeof localStorage === 'undefined') return new Set();
      const raw = localStorage.getItem(LIKED_URLS_STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return new Set(parsed.filter((entry) => typeof entry === 'string' && entry.length > 0));
      }
    } catch (_err) {
      return new Set();
    }
    return new Set();
  }

  function saveLikedUrls(likedSet) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(LIKED_URLS_STORAGE_KEY, JSON.stringify(Array.from(likedSet)));
    } catch (_err) {
      // Ignorar si el almacenamiento está restringido
    }
  }

  /**
   * Copia texto al portapapeles con fallback para contextos file:// o navegadores antiguos.
   */
  async function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_err) {
        // Fallback debajo
      }
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.insetBlockStart = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (_err) {
      copied = false;
    }

    document.body.removeChild(textarea);
    return copied;
  }

  /**
   * Crea el SVG geométrico decorativo para las portadas editoriales del Plan B.
   */
  function createOrnamentSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 120 120');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('cover-graphic__ornament');

    const circleOuter = document.createElementNS(ns, 'circle');
    circleOuter.setAttribute('cx', '60');
    circleOuter.setAttribute('cy', '60');
    circleOuter.setAttribute('r', '46');
    circleOuter.setAttribute('fill', 'none');
    circleOuter.setAttribute('stroke', 'currentColor');
    circleOuter.setAttribute('stroke-width', '5');
    circleOuter.setAttribute('stroke-dasharray', '10 6');

    const circleInner = document.createElementNS(ns, 'circle');
    circleInner.setAttribute('cx', '60');
    circleInner.setAttribute('cy', '60');
    circleInner.setAttribute('r', '24');
    circleInner.setAttribute('fill', 'none');
    circleInner.setAttribute('stroke', 'currentColor');
    circleInner.setAttribute('stroke-width', '4');

    const crossH = document.createElementNS(ns, 'line');
    crossH.setAttribute('x1', '10');
    crossH.setAttribute('y1', '60');
    crossH.setAttribute('x2', '110');
    crossH.setAttribute('y2', '60');
    crossH.setAttribute('stroke', 'currentColor');
    crossH.setAttribute('stroke-width', '3');

    svg.append(circleOuter, circleInner, crossH);
    return svg;
  }

  /**
   * Construye la portada gráfica tipográfica (Plan B) usando DOM seguro.
   */
  function buildGraphicCover(item, index) {
    const theme = COVER_THEMES[index % COVER_THEMES.length];
    const wrapper = document.createElement('div');
    wrapper.className = 'cover-graphic cover-graphic--' + theme;

    const topRow = document.createElement('div');
    topRow.className = 'cover-graphic__top';

    const indexTag = document.createElement('span');
    indexTag.className = 'cover-graphic__index';
    const recordNumber = (typeof item.arrivalOrder === 'number' ? item.arrivalOrder : index) + 1;
    const paddedIndex = String(recordNumber).padStart(2, '0');
    indexTag.textContent = 'REGISTRO N° ' + paddedIndex;
    topRow.appendChild(indexTag);

    const bigAuthor = document.createElement('div');
    bigAuthor.className = 'cover-graphic__author';
    bigAuthor.textContent = item.author;

    const stamp = document.createElement('div');
    stamp.className = 'cover-graphic__stamp';
    stamp.textContent = 'CARPETA DRIVE • REGISTRO VERIFICADO';

    wrapper.append(createOrnamentSvg(), topRow, bigAuthor, stamp);
    return wrapper;
  }

  /**
   * Construye una tarjeta completa del archivo (100% libre de innerHTML con datos del usuario).
   */
  function createCardElement(item, index, likedUrls, onLike) {
    const article = document.createElement('article');
    article.className = 'card';
    article.style.setProperty('--stagger', String(Math.min(index, 12)));

    if (item.isDemo) {
      const demoBadge = document.createElement('span');
      demoBadge.className = 'demo-badge';
      demoBadge.textContent = '[MUESTRA]';
      article.appendChild(demoBadge);
    }

    // Portada: Plan A (foto real Drive) con fallback automático al Plan B
    const coverBox = document.createElement('div');
    coverBox.className = 'card__cover';

    if (item.thumbnailUrl) {
      const img = document.createElement('img');
      img.className = 'card__photo';
      img.src = item.thumbnailUrl;
      img.alt = 'Foto destacada de la carpeta compartida por ' + item.author;
      img.setAttribute('referrerpolicy', 'no-referrer');
      img.decoding = 'async';

      if (index < 2) {
        img.setAttribute('fetchpriority', 'high');
      } else {
        img.loading = 'lazy';
      }

      const fallbackToGraphic = () => {
        if (!coverBox.isConnected) {
          coverBox.replaceChildren(buildGraphicCover(item, index));
          return;
        }
        coverBox.replaceChildren(buildGraphicCover(item, index));
      };

      img.addEventListener('error', fallbackToGraphic, { once: true });
      img.addEventListener(
        'load',
        () => {
          if (img.naturalWidth > 0 && img.naturalWidth < 2) {
            fallbackToGraphic();
          }
        },
        { once: true }
      );

      coverBox.appendChild(img);
    } else {
      coverBox.appendChild(buildGraphicCover(item, index));
    }

    // Cuerpo textual
    const body = document.createElement('div');
    body.className = 'card__body';

    if (item.moments.length > 0) {
      const tagsRow = document.createElement('div');
      tagsRow.className = 'card__tags';
      item.moments.forEach((moment) => {
        const badge = document.createElement('span');
        badge.className = 'tag-badge ' + moment.badgeClass;
        badge.textContent = moment.label;
        tagsRow.appendChild(badge);
      });
      body.appendChild(tagsRow);
    }

    const cardHead = document.createElement('div');
    cardHead.className = 'card__head';

    const authorHeading = document.createElement('h2');
    authorHeading.className = 'card__author';
    authorHeading.textContent = item.author;

    const alreadyLiked = Boolean(likedUrls && likedUrls.has(item.driveUrl));
    const displayLikes = alreadyLiked ? Math.max(item.likes || 0, 1) : item.likes || 0;

    const likeBtn = document.createElement('button');
    likeBtn.type = 'button';
    likeBtn.className = alreadyLiked ? 'like-btn is-liked' : 'like-btn';
    likeBtn.setAttribute('aria-pressed', alreadyLiked ? 'true' : 'false');
    likeBtn.setAttribute(
      'aria-label',
      alreadyLiked
        ? 'Ya enviaste corazón a la carpeta de ' + item.author + ' (' + displayLikes + ')'
        : 'Dar corazón a la carpeta de ' + item.author + ' (' + displayLikes + ')'
    );

    const heartIcon = document.createElement('span');
    heartIcon.className = 'like-btn__heart';
    heartIcon.setAttribute('aria-hidden', 'true');
    heartIcon.textContent = '♥';

    const likeCountSpan = document.createElement('span');
    likeCountSpan.className = 'like-btn__count';
    likeCountSpan.textContent = String(displayLikes);

    likeBtn.append(heartIcon, likeCountSpan);

    likeBtn.addEventListener('click', () => {
      if (likedUrls && likedUrls.has(item.driveUrl)) {
        return;
      }

      const nextLikes = typeof onLike === 'function' ? onLike(item) : (item.likes || 0) + 1;
      likeBtn.classList.add('is-liked', 'is-popping');
      likeBtn.setAttribute('aria-pressed', 'true');
      likeBtn.setAttribute(
        'aria-label',
        'Ya enviaste corazón a la carpeta de ' + item.author + ' (' + nextLikes + ')'
      );
      likeCountSpan.textContent = String(nextLikes);

      const clearPop = () => likeBtn.classList.remove('is-popping');
      heartIcon.addEventListener('animationend', clearPop, { once: true });
      setTimeout(clearPop, 480);
    });

    cardHead.append(authorHeading, likeBtn);

    const descParagraph = document.createElement('p');
    descParagraph.className = 'card__desc';
    descParagraph.textContent = item.description;

    // Acciones inferiores
    const actionsRow = document.createElement('div');
    actionsRow.className = 'card__actions';

    const openLink = document.createElement('a');
    openLink.className = 'btn btn--primary';
    openLink.href = item.driveUrl;
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.textContent = 'Abrir en Drive ↗';
    openLink.setAttribute('aria-label', 'Abrir carpeta de ' + item.author + ' en Google Drive');

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn--secondary';
    copyBtn.textContent = 'Copiar link';
    copyBtn.setAttribute('aria-label', 'Copiar enlace de la carpeta de ' + item.author);

    let resetTimer = null;
    copyBtn.addEventListener('click', async () => {
      const ok = await copyTextToClipboard(item.driveUrl);
      if (resetTimer) {
        clearTimeout(resetTimer);
      }

      if (ok) {
        copyBtn.classList.add('is-copied');
        copyBtn.textContent = '¡Copiado! ✓';
      } else {
        copyBtn.textContent = 'No se pudo copiar';
      }

      if (!item.isDemo) {
        sendAnalyticsEvent({ action: 'copy', driveUrl: item.driveUrl });
      }

      resetTimer = setTimeout(() => {
        copyBtn.classList.remove('is-copied');
        copyBtn.textContent = 'Copiar link';
        resetTimer = null;
      }, 2200);
    });

    actionsRow.append(openLink, copyBtn);
    body.append(cardHead, descParagraph, actionsRow);
    article.append(coverBox, body);

    return article;
  }

  /**
   * Inicialización de la aplicación en el navegador.
   */
  function initBrowserApp() {
    if (typeof document === 'undefined') return;

    const state = {
      allItems: [],
      likedUrls: readLikedUrls(),
      activeFilter: 'all',
      sortBy: 'recent',
      searchQuery: '',
      isCurationMode: false,
      hasError: false
    };

    const gridEl = document.getElementById('cards-grid');
    const countEl = document.getElementById('archive-count');
    const bannerEl = document.getElementById('status-banner');
    const emptyStateEl = document.getElementById('empty-state');
    const searchInputEl = document.getElementById('search-input');
    const searchClearEl = document.getElementById('search-clear');
    const resetFiltersBtn = document.getElementById('reset-filters-btn');
    const filterButtons = Array.from(document.querySelectorAll('.filter-pill'));
    const sortButtons = Array.from(document.querySelectorAll('.sort-btn'));
    const shareSiteBtn = document.getElementById('share-site-btn');
    const openGuideBtn = document.getElementById('open-guide-btn');
    const closeGuideBtn = document.getElementById('close-guide-btn');
    const guideDialog = document.getElementById('upload-guide-dialog');

    function renderBanner() {
      bannerEl.className = 'status-banner';
      bannerEl.replaceChildren();

      if (state.hasError) {
        bannerEl.classList.add('status-banner--error');
        const content = document.createElement('div');
        content.className = 'status-banner__content';

        const tag = document.createElement('span');
        tag.className = 'status-banner__tag';
        tag.textContent = 'SIN CONEXIÓN AL SHEET';

        const title = document.createElement('p');
        title.className = 'status-banner__title';
        title.textContent = 'No pudimos actualizar las carpetas en vivo';

        const text = document.createElement('p');
        text.className = 'status-banner__text';
        text.textContent =
          'Mostramos tarjetas de referencia mientras tanto. Podés reintentar la conexión ahora mismo.';

        content.append(tag, title, text);

        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'btn btn--primary status-banner__action';
        retryBtn.textContent = 'Reintentar carga';
        retryBtn.addEventListener('click', () => {
          loadArchive();
        });

        bannerEl.append(content, retryBtn);
        bannerEl.hidden = false;
        return;
      }

      if (state.isCurationMode) {
        const content = document.createElement('div');
        content.className = 'status-banner__content';

        const tag = document.createElement('span');
        tag.className = 'status-banner__tag';
        tag.textContent = 'MODO VISTA PREVIA';

        const title = document.createElement('p');
        title.className = 'status-banner__title';
        title.textContent = 'Archivo en curaduría';

        const text = document.createElement('p');
        text.className = 'status-banner__text';
        text.textContent =
          'Estamos revisando y ordenando los primeros envíos de la comunidad. Mientras tanto, explorá estas 3 carpetas de muestra o sumá la tuya.';

        content.append(tag, title, text);

        const ctaLink = document.createElement('a');
        ctaLink.className = 'btn btn--primary status-banner__action';
        ctaLink.href = FORM_URL;
        ctaLink.target = '_blank';
        ctaLink.rel = 'noopener noreferrer';
        ctaLink.textContent = '+ Enviar mi carpeta';

        bannerEl.append(content, ctaLink);
        bannerEl.hidden = false;
        return;
      }

      bannerEl.hidden = true;
    }

    function getFilteredItems() {
      const normalizedQuery = normalizeText(state.searchQuery);

      const filtered = state.allItems.filter((item) => {
        const matchesFilter =
          state.activeFilter === 'all' ||
          item.moments.some((moment) => moment.key === state.activeFilter);

        if (!matchesFilter) return false;
        if (!normalizedQuery) return true;

        const searchable = normalizeText(
          [item.author, item.description, item.moments.map((m) => m.label).join(' ')].join(' ')
        );
        return searchable.includes(normalizedQuery);
      });

      return sortItems(filtered, state.sortBy);
    }

    function handleLike(targetItem) {
      if (state.likedUrls.has(targetItem.driveUrl)) {
        return targetItem.likes || 0;
      }

      state.likedUrls.add(targetItem.driveUrl);
      saveLikedUrls(state.likedUrls);

      const nextLikes = (targetItem.likes || 0) + 1;
      let sharedExistingCards = false;
      state.allItems.forEach((entry) => {
        if (entry.driveUrl === targetItem.driveUrl) {
          if (entry !== targetItem) {
            sharedExistingCards = true;
          }
          entry.likes = nextLikes;
        }
      });

      if (!targetItem.isDemo) {
        sendAnalyticsEvent({ action: 'like', driveUrl: targetItem.driveUrl });
      }

      // Si hubiera más de una tarjeta apuntando al mismo enlace en pantalla, re-sincronizar
      if (sharedExistingCards) {
        renderGrid();
      }

      return nextLikes;
    }

    function renderGrid() {
      const filtered = getFilteredItems();
      const noun = filtered.length === 1 ? 'CARPETA' : 'CARPETAS';
      countEl.textContent = 'MOSTRANDO ' + filtered.length + ' ' + noun + ' EN EL ARCHIVO';

      if (filtered.length === 0) {
        gridEl.replaceChildren();
        gridEl.hidden = true;
        emptyStateEl.hidden = false;
        return;
      }

      emptyStateEl.hidden = true;
      gridEl.hidden = false;

      const fragment = document.createDocumentFragment();
      filtered.forEach((item, index) => {
        fragment.appendChild(createCardElement(item, index, state.likedUrls, handleLike));
      });
      gridEl.replaceChildren(fragment);
    }

    function setFilter(nextFilter) {
      state.activeFilter = nextFilter;
      filterButtons.forEach((btn) => {
        const isCurrent = btn.dataset.filter === nextFilter;
        btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      });
      renderGrid();
    }

    function setSort(nextSort) {
      state.sortBy = nextSort === 'likes' ? 'likes' : 'recent';
      sortButtons.forEach((btn) => {
        const isCurrent = btn.dataset.sort === state.sortBy;
        btn.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      });
      renderGrid();
    }

    function resetFilters() {
      state.searchQuery = '';
      searchInputEl.value = '';
      searchClearEl.hidden = true;
      setFilter('all');
    }

    async function loadArchive() {
      state.hasError = false;
      countEl.textContent = 'CONECTANDO CON EL ARCHIVO...';

      try {
        const response = await fetch(CSV_URL, { cache: 'no-store' });
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }

        const csvText = await response.text();
        const archive = buildArchiveFromCsv(csvText);
        state.allItems = archive.items;
        state.isCurationMode = archive.isCurationMode;
      } catch (_error) {
        state.hasError = true;
        state.isCurationMode = true;
        state.allItems = DEMO_CARDS.slice();
      }

      renderBanner();
      renderGrid();
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setFilter(btn.dataset.filter || 'all');
      });
    });

    sortButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setSort(btn.dataset.sort || 'recent');
      });
    });

    if (shareSiteBtn) {
      let shareResetTimer = null;

      shareSiteBtn.addEventListener('click', async () => {
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share({
              title: SITE_SHARE_TITLE,
              text: SITE_SHARE_TEXT,
              url: SITE_SHARE_URL
            });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') {
              return;
            }
          }
        }

        const shareMessage = SITE_SHARE_TEXT + '\n' + SITE_SHARE_URL;
        const ok = await copyTextToClipboard(shareMessage);

        if (shareResetTimer) {
          clearTimeout(shareResetTimer);
        }

        if (ok) {
          shareSiteBtn.classList.add('is-copied');
          shareSiteBtn.textContent = '¡Link copiado para compartir! ✓';
        } else {
          shareSiteBtn.textContent = 'No se pudo copiar';
        }

        shareResetTimer = setTimeout(() => {
          shareSiteBtn.classList.remove('is-copied');
          shareSiteBtn.textContent = 'Compartir web ↗';
          shareResetTimer = null;
        }, 2600);
      });
    }

    if (openGuideBtn && guideDialog) {
      openGuideBtn.addEventListener('click', () => {
        if (typeof guideDialog.showModal === 'function') {
          if (!guideDialog.open) {
            guideDialog.showModal();
          }
        } else {
          guideDialog.setAttribute('open', '');
        }
      });

      if (closeGuideBtn) {
        closeGuideBtn.addEventListener('click', () => {
          if (typeof guideDialog.close === 'function') {
            guideDialog.close();
          } else {
            guideDialog.removeAttribute('open');
          }
        });
      }

      guideDialog.addEventListener('click', (event) => {
        if (event.target === guideDialog && typeof guideDialog.close === 'function') {
          guideDialog.close();
        }
      });
    }

    searchInputEl.addEventListener('input', () => {
      state.searchQuery = searchInputEl.value;
      searchClearEl.hidden = state.searchQuery.length === 0;
      renderGrid();
    });

    searchClearEl.addEventListener('click', () => {
      state.searchQuery = '';
      searchInputEl.value = '';
      searchClearEl.hidden = true;
      searchInputEl.focus();
      renderGrid();
    });

    resetFiltersBtn.addEventListener('click', resetFilters);

    document.addEventListener('keydown', (event) => {
      if (guideDialog && guideDialog.open) return;

      if (event.key === '/' && document.activeElement !== searchInputEl) {
        const tagName = document.activeElement ? document.activeElement.tagName : '';
        if (tagName !== 'INPUT' && tagName !== 'TEXTAREA') {
          event.preventDefault();
          searchInputEl.focus();
        }
      } else if (event.key === 'Escape' && document.activeElement === searchInputEl && searchInputEl.value) {
        searchInputEl.value = '';
        state.searchQuery = '';
        searchClearEl.hidden = true;
        renderGrid();
      }
    });

    trackVisitOnce();
    loadArchive();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initBrowserApp);
    } else {
      initBrowserApp();
    }
  }

  // Exportar helpers puros para verificación en Node sin afectar el uso en navegador
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      APPS_SCRIPT_URL,
      normalizeText,
      parseCSV,
      mapColumns,
      sanitizeHttpUrl,
      parseNonNegativeInt,
      extractDriveFileId,
      getDriveThumbnailUrl,
      parseMoments,
      buildArchiveFromCsv,
      sortItems,
      sendAnalyticsEvent,
      trackVisitOnce,
      readLikedUrls,
      saveLikedUrls
    };
  } else {
    root.ArchivoVivoUNPi = {
      parseCSV,
      mapColumns,
      extractDriveFileId,
      buildArchiveFromCsv
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
