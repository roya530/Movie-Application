const CONFIG = require('../config');

describe('CONFIG', () => {
  const originalKey = CONFIG.API_KEY;

  afterEach(() => {
    CONFIG.API_KEY = originalKey;
  });

  it('exposes the expected base URLs and tunable constants', () => {
    expect(CONFIG.BASE_URL).toBe('https://api.themoviedb.org/3');
    expect(CONFIG.IMAGE_BASE_URL).toBe('https://image.tmdb.org/t/p');
    expect(CONFIG.YOUTUBE_WATCH_URL).toBe('https://www.youtube.com/watch?v=');
    expect(typeof CONFIG.DEBOUNCE_DELAY).toBe('number');
    expect(CONFIG.DEBOUNCE_DELAY).toBeGreaterThan(0);
  });

  it('defines localStorage keys used across the app', () => {
    expect(CONFIG.STORAGE_KEYS).toEqual({
      FAVORITES: 'movieFinder_favorites',
      THEME: 'movieFinder_theme',
    });
  });

  it('maps known TMDb genre ids to human-readable names', () => {
    expect(CONFIG.GENRE_MAP[28]).toBe('Action');
    expect(CONFIG.GENRE_MAP[878]).toBe('Science Fiction');
    expect(CONFIG.GENRE_MAP[10751]).toBe('Family');
  });

  describe('hasValidKey()', () => {
    it('returns false for the untouched placeholder key', () => {
      CONFIG.API_KEY = 'YOUR_TMDB_API_KEY_HERE';
      expect(CONFIG.hasValidKey()).toBe(false);
    });

    it('returns false for an empty key', () => {
      CONFIG.API_KEY = '';
      expect(CONFIG.hasValidKey()).toBe(false);
    });

    it('returns true once a real key has been provided', () => {
      CONFIG.API_KEY = 'abc123realkey';
      expect(CONFIG.hasValidKey()).toBe(true);
    });
  });
});
