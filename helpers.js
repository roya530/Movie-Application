/**
 * helpers.js
 * -----------------------------------------------------------------------
 * Small, pure, reusable utility functions. Nothing here touches the DOM
 * or the network directly — that keeps them easy to reason about and test.
 * -----------------------------------------------------------------------
 */

/**
 * Debounce: returns a wrapped version of `fn` that only runs after `delay`
 * ms have passed without being called again. This is what stops the movie
 * search from firing an API request on every single keystroke.
 */
function debounce(fn, delay) {
  let timeoutId;
  return function debounced(...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * Turns a TMDb path fragment into a full image URL, or a placeholder if none
 * exists. The path is validated against a strict allow-list of characters that
 * legitimate TMDb image paths use, so a malicious/manipulated record (e.g. a
 * favorite tampered with in localStorage) can't smuggle quotes, parentheses or
 * angle brackets into the `src`/`style` attributes we later interpolate it into.
 */
function buildImageUrl(path, size) {
  if (!path) return null;
  // TMDb paths look like "/abc123XYZ.jpg" — letters, digits, /._-
  if (!/^\/[A-Za-z0-9._/-]+$/.test(path)) return null;
  if (!/^[A-Za-z0-9]+$/.test(size)) return null;
  return `${CONFIG.IMAGE_BASE_URL}/${size}${path}`;
}

/** "2024-03-15" -> "2024". Falls back to "TBA" when the date is missing. */
function getYear(dateString) {
  if (!dateString) return 'TBA';
  return dateString.split('-')[0];
}

/** "2024-03-15" -> "Mar 15, 2024" for the details modal. */
function formatFullDate(dateString) {
  if (!dateString) return 'Release date unknown';
  const [y, m, d] = dateString.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

/** 138 (minutes) -> "2h 18m" */
function formatRuntime(minutes) {
  if (!minutes || minutes <= 0) return 'Runtime unknown';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/** 7.834 -> "7.8" */
function formatRating(value) {
  if (typeof value !== 'number') return 'N/A';
  return value.toFixed(1);
}

/**
 * Joins a list of "named things" into a comma-separated string. Accepts either
 * plain strings or objects with a `name` field, drops empties, optionally caps
 * the count, and returns `fallback` when nothing is left. Centralizes the
 * `.map(x => x.name).join(', ') || fallback` pattern used across the UI.
 */
function joinNames(items = [], { limit = Infinity, fallback = '' } = {}) {
  return items
    .map((item) => (typeof item === 'string' ? item : item?.name))
    .filter(Boolean)
    .slice(0, limit)
    .join(', ') || fallback;
}

/** [28, 12] -> "Action, Adventure" using the static genre map in config.js */
function mapGenreIds(ids = []) {
  return joinNames(ids.map((id) => CONFIG.GENRE_MAP[id]), { limit: 3, fallback: 'Uncategorized' });
}

/**
 * Builds the poster markup shared by movie cards and the details modal:
 * an <img> when a poster path exists, otherwise a 🎬 placeholder div. `alt`
 * is used verbatim, so callers must pass already-escaped text.
 */
function posterMarkup({ path, size = CONFIG.POSTER_SIZE, alt = '', baseClass, lazy = false } = {}) {
  const url = buildImageUrl(path, size);
  if (url) {
    return `<img class="${baseClass}" src="${escapeHtml(url)}" alt="${alt}"${lazy ? ' loading="lazy"' : ''} />`;
  }
  return `<div class="${baseClass} ${baseClass}--placeholder" aria-hidden="true">🎬</div>`;
}

/**
 * Escapes a value before it's dropped into innerHTML, to avoid markup/attribute
 * injection. Encodes the five characters that matter in HTML text *and* quoted
 * attribute contexts. Note: the previous `textContent` -> `innerHTML` trick did
 * NOT encode quotes, so any value interpolated into a "double-quoted" attribute
 * (alt, aria-label, href, src, …) could break out and inject markup — this
 * version closes that hole.
 */
function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Clamps long overviews so cards stay a consistent height. */
function truncate(str = '', max = 110) {
  if (str.length <= max) return str;
  return `${str.slice(0, max).trim()}…`;
}

/** Tiny query-selector shorthand used throughout ui.js */
const qs = (selector, scope = document) => scope.querySelector(selector);
const qsa = (selector, scope = document) => [...scope.querySelectorAll(selector)];

// Browser-safe CommonJS export so these helpers can be unit tested under Node.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    debounce,
    buildImageUrl,
    getYear,
    formatFullDate,
    formatRuntime,
    formatRating,
    joinNames,
    mapGenreIds,
    posterMarkup,
    escapeHtml,
    truncate,
    qs,
    qsa,
  };
}
