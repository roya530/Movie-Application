/**
 * config.js
 * -----------------------------------------------------------------------
 * Central place for anything environment-specific: API keys, base URLs,
 * and tunable constants. Nothing in the rest of the app should hard-code
 * a URL or a key — everything imports it from here.
 *
 * HOW TO GET A FREE TMDb API KEY (takes ~2 minutes):
 *  1. Create a free account at https://www.themoviedb.org/signup
 *  2. Go to Settings -> API -> Create -> choose "Developer"
 *  3. Fill in the short form (you can use this project's name/URL as
 *     placeholders, TMDb approves developer keys instantly)
 *  4. Copy the "API Read Access Token" (the long one, NOT the short v3 key)
 *     OR copy the v3 "API Key" — this project uses the v3 key below.
 *  5. Paste it as the value of API_KEY below.
 *
 * The app will run in "demo mode" with a small set of built-in sample
 * movies until a real key is added, so it never looks broken out of the box.
 * -----------------------------------------------------------------------
 */

const CONFIG = {
  // 👉 Paste your TMDb v3 API key between the quotes below.
  API_KEY: 'YOUR_TMDB_API_KEY_HERE',

  BASE_URL: 'https://api.themoviedb.org/3',
  IMAGE_BASE_URL: 'https://image.tmdb.org/t/p',

  // Poster/backdrop sizes TMDb exposes. We pick sensible defaults per use case.
  POSTER_SIZE: 'w500',
  BACKDROP_SIZE: 'original',
  THUMB_SIZE: 'w300',

  // YouTube is used for the "Watch Trailer" button.
  YOUTUBE_WATCH_URL: 'https://www.youtube.com/watch?v=',

  // How many ms to wait after the user stops typing before searching.
  DEBOUNCE_DELAY: 450,

  // LocalStorage keys, kept in one place so a typo can't silently break a feature.
  STORAGE_KEYS: {
    FAVORITES: 'movieFinder_favorites',
    THEME: 'movieFinder_theme',
  },

  // Genre lookup, used to translate the genre_ids TMDb returns into names
  // without a network round-trip. (Static because TMDb rarely changes these.)
  GENRE_MAP: {
    28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy',
    80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family',
    14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music',
    9648: 'Mystery', 10749: 'Romance', 878: 'Science Fiction',
    10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western',
  },
};

// Returns true once the developer has swapped in a real key.
CONFIG.hasValidKey = function () {
  return Boolean(this.API_KEY) && this.API_KEY !== 'YOUR_TMDB_API_KEY_HERE';
};

// Browser-safe CommonJS export so this module can be unit tested under Node.
// In the browser `module` is undefined and this block is skipped, leaving the
// global `CONFIG` behaviour unchanged.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}
