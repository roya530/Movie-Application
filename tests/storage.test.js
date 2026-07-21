const CONFIG = require('../config');
const Storage = require('../storage');

const { FAVORITES, THEME } = CONFIG.STORAGE_KEYS;

const movieA = { id: 1, title: 'A' };
const movieB = { id: 2, title: 'B' };

describe('Storage — favorites', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
  });

  describe('getFavorites', () => {
    it('returns an empty array when nothing is stored', () => {
      expect(Storage.getFavorites()).toEqual([]);
    });

    it('parses and returns stored favorites', () => {
      localStorage.setItem(FAVORITES, JSON.stringify([movieA]));
      expect(Storage.getFavorites()).toEqual([movieA]);
    });

    it('returns an empty array and logs when stored data is corrupt', () => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
      localStorage.setItem(FAVORITES, '{not valid json');
      expect(Storage.getFavorites()).toEqual([]);
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('saveFavorites', () => {
    it('persists favorites as JSON', () => {
      Storage.saveFavorites([movieA, movieB]);
      expect(JSON.parse(localStorage.getItem(FAVORITES))).toEqual([movieA, movieB]);
    });

    it('logs and rethrows when the write fails', () => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
      jest.spyOn(Storage, 'saveFavorites'); // keep real impl
      jest.spyOn(window.localStorage.__proto__, 'setItem').mockImplementation(() => {
        throw new Error('quota exceeded');
      });
      expect(() => Storage.saveFavorites([movieA])).toThrow('quota exceeded');
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('isFavorite', () => {
    it('detects whether a movie id is already favorited', () => {
      Storage.saveFavorites([movieA]);
      expect(Storage.isFavorite(1)).toBe(true);
      expect(Storage.isFavorite(2)).toBe(false);
    });
  });

  describe('addFavorite', () => {
    it('adds a new movie and returns the updated list', () => {
      const updated = Storage.addFavorite(movieA);
      expect(updated).toEqual([movieA]);
      expect(Storage.getFavorites()).toEqual([movieA]);
    });

    it('does not add duplicates', () => {
      Storage.addFavorite(movieA);
      const updated = Storage.addFavorite({ id: 1, title: 'A again' });
      expect(updated).toEqual([movieA]);
      expect(Storage.getFavorites()).toHaveLength(1);
    });
  });

  describe('removeFavorite', () => {
    it('removes a movie by id and returns the updated list', () => {
      Storage.saveFavorites([movieA, movieB]);
      const updated = Storage.removeFavorite(1);
      expect(updated).toEqual([movieB]);
      expect(Storage.getFavorites()).toEqual([movieB]);
    });

    it('is a no-op when the id is not present', () => {
      Storage.saveFavorites([movieA]);
      expect(Storage.removeFavorite(999)).toEqual([movieA]);
    });
  });

  describe('toggleFavorite', () => {
    it('adds the movie when it is not yet a favorite', () => {
      const { favorites, isNowFavorite } = Storage.toggleFavorite(movieA);
      expect(isNowFavorite).toBe(true);
      expect(favorites).toEqual([movieA]);
    });

    it('removes the movie when it is already a favorite', () => {
      Storage.addFavorite(movieA);
      const { favorites, isNowFavorite } = Storage.toggleFavorite(movieA);
      expect(isNowFavorite).toBe(false);
      expect(favorites).toEqual([]);
    });
  });
});

describe('Storage — theme', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to "dark" when no theme is stored', () => {
    expect(Storage.getTheme()).toBe('dark');
  });

  it('round-trips a saved theme', () => {
    Storage.saveTheme('light');
    expect(localStorage.getItem(THEME)).toBe('light');
    expect(Storage.getTheme()).toBe('light');
  });
});
