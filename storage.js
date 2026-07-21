/**
 * storage.js
 * -----------------------------------------------------------------------
 * Everything that touches localStorage lives here. If we ever swap storage
 * mechanisms (e.g. to IndexedDB), this is the only file that changes.
 * -----------------------------------------------------------------------
 */

const Storage = {
  /** Reads and JSON-parses a key, returning `fallback` if it's missing or unreadable. */
  _readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.error(`Could not read "${key}" from storage:`, err);
      return fallback;
    }
  },

  /**
   * JSON-stringifies and persists a value under `key`. Always logs on failure;
   * when `rethrow` is set the error is re-thrown so callers can react to a
   * failed write (e.g. storage quota exceeded or disabled).
   */
  _writeJson(key, value, { rethrow = false } = {}) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error(`Could not save "${key}" to storage:`, err);
      if (rethrow) throw err;
    }
  },

  /** Returns the array of favorited movies (empty array if none saved yet). */
  getFavorites() {
    return this._readJson(CONFIG.STORAGE_KEYS.FAVORITES, []);
  },

  /**
   * Persists the full favorites array. Rethrows on failure (e.g. storage
   * quota exceeded or disabled) so callers can tell the user the change
   * didn't stick instead of the write silently disappearing.
   */
  saveFavorites(favorites) {
    this._writeJson(CONFIG.STORAGE_KEYS.FAVORITES, favorites, { rethrow: true });
  },

  /** True if a movie with this id is already favorited. Prevents duplicates. */
  isFavorite(movieId) {
    return this.getFavorites().some((movie) => movie.id === movieId);
  },

  /** Adds a movie to favorites unless it's already there. */
  addFavorite(movie) {
    const favorites = this.getFavorites();
    if (favorites.some((m) => m.id === movie.id)) return favorites;
    const updated = [...favorites, movie];
    this.saveFavorites(updated);
    return updated;
  },

  /** Removes a movie from favorites by id. */
  removeFavorite(movieId) {
    const updated = this.getFavorites().filter((m) => m.id !== movieId);
    this.saveFavorites(updated);
    return updated;
  },

  /** Toggles a movie's favorite state and returns { favorites, isNowFavorite }. */
  toggleFavorite(movie) {
    const isNowFavorite = !this.isFavorite(movie.id);
    const favorites = isNowFavorite ? this.addFavorite(movie) : this.removeFavorite(movie.id);
    return { favorites, isNowFavorite };
  },

  /** Reads the saved theme ('dark' | 'light'), defaulting to 'dark'. */
  getTheme() {
    try {
      return localStorage.getItem(CONFIG.STORAGE_KEYS.THEME) || 'dark';
    } catch (err) {
      console.error('Could not read theme from storage:', err);
      return 'dark';
    }
  },

  /**
   * Persists the chosen theme. A failed write is non-critical (the theme is
   * already applied in-memory for this session), so it's logged rather than
   * thrown — but it is no longer swallowed invisibly.
   */
  saveTheme(theme) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEYS.THEME, theme);
    } catch (err) {
      console.error('Could not save theme to storage:', err);
    }
  },
};

// Browser-safe CommonJS export so this module can be unit tested under Node.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Storage;
}
