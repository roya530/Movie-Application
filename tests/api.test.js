const CONFIG = require('../config');
const { Api, DemoData } = require('../api');

const PLACEHOLDER = 'YOUR_TMDB_API_KEY_HERE';

describe('DemoData', () => {
  describe('paginate', () => {
    it('slices a list into 8-per-page chunks and reports total pages', () => {
      const list = Array.from({ length: 20 }, (_, i) => ({ id: i }));
      const page1 = DemoData.paginate(list, 1);
      expect(page1.results).toHaveLength(8);
      expect(page1.results[0].id).toBe(0);
      expect(page1.totalPages).toBe(3);

      const page3 = DemoData.paginate(list, 3);
      expect(page3.results).toHaveLength(4);
      expect(page3.results[0].id).toBe(16);
    });

    it('always reports at least one page, even for an empty list', () => {
      expect(DemoData.paginate([], 1)).toEqual({ results: [], totalPages: 1 });
    });
  });

  describe('search', () => {
    it('matches on title, case-insensitively', () => {
      const { results } = DemoData.search('nightshade', 1);
      expect(results.map((m) => m.id)).toContain(1001);
    });

    it('matches on overview text', () => {
      const { results } = DemoData.search('lighthouse', 1);
      expect(results.length).toBeGreaterThan(0);
      results.forEach((m) => {
        const haystack = `${m.title} ${m.overview}`.toLowerCase();
        expect(haystack).toContain('lighthouse');
      });
    });

    it('returns no results for a query that matches nothing', () => {
      expect(DemoData.search('zzz-no-match-zzz', 1).results).toEqual([]);
    });
  });

  describe('details', () => {
    it('enriches a known movie with runtime, genres and credits', () => {
      const details = DemoData.details(1001);
      expect(details.id).toBe(1001);
      expect(details.runtime).toBe(108);
      expect(details.genres.every((g) => 'id' in g && 'name' in g)).toBe(true);
      expect(details.credits.crew.some((c) => c.job === 'Director')).toBe(true);
    });

    it('falls back to the first movie for an unknown id', () => {
      const details = DemoData.details(-1);
      expect(details.id).toBe(DemoData.trending[0].id);
    });
  });
});

describe('Api (demo mode — no valid key)', () => {
  let originalKey;

  beforeEach(() => {
    originalKey = CONFIG.API_KEY;
    CONFIG.API_KEY = PLACEHOLDER;
    global.fetch = jest.fn();
  });

  afterEach(() => {
    CONFIG.API_KEY = originalKey;
    delete global.fetch;
  });

  it('getTrending returns demo data without hitting the network', async () => {
    const { results, totalPages } = await Api.getTrending(1);
    expect(fetch).not.toHaveBeenCalled();
    expect(results.length).toBeGreaterThan(0);
    expect(totalPages).toBeGreaterThanOrEqual(1);
  });

  it('searchMovies returns filtered demo data', async () => {
    const { results } = await Api.searchMovies('nightshade', 1);
    expect(fetch).not.toHaveBeenCalled();
    expect(results.map((m) => m.id)).toContain(1001);
  });

  it('getMovieDetails returns enriched demo data', async () => {
    const details = await Api.getMovieDetails(1002);
    expect(fetch).not.toHaveBeenCalled();
    expect(details.id).toBe(1002);
    expect(details.runtime).toBe(108);
  });
});

describe('Api (live mode — valid key)', () => {
  let originalKey;

  beforeEach(() => {
    originalKey = CONFIG.API_KEY;
    CONFIG.API_KEY = 'real-key-123';
  });

  afterEach(() => {
    CONFIG.API_KEY = originalKey;
    delete global.fetch;
    jest.restoreAllMocks();
  });

  const okResponse = (body) => ({ ok: true, status: 200, json: async () => body });

  it('_get works with default params and always sets api_key + language', async () => {
    global.fetch = jest.fn().mockResolvedValue(okResponse({ ok: 1 }));

    const body = await Api._get('/configuration');

    expect(body).toEqual({ ok: 1 });
    const calledUrl = new URL(fetch.mock.calls[0][0]);
    expect(calledUrl.pathname).toBe('/3/configuration');
    expect(calledUrl.searchParams.get('api_key')).toBe('real-key-123');
    expect(calledUrl.searchParams.get('language')).toBe('en-US');
  });

  it('_get throws a descriptive error on a non-ok response', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 404 });

    await expect(Api._get('/movie/nope')).rejects.toThrow(
      'TMDb request failed (404) for /movie/nope'
    );
  });

  it('getTrending builds the correct URL and maps the response', async () => {
    global.fetch = jest.fn().mockResolvedValue(
      okResponse({ results: [{ id: 7 }], total_pages: 12 })
    );

    const { results, totalPages } = await Api.getTrending(2);

    expect(results).toEqual([{ id: 7 }]);
    expect(totalPages).toBe(12);

    const calledUrl = new URL(fetch.mock.calls[0][0]);
    expect(calledUrl.origin + calledUrl.pathname).toBe(
      `${CONFIG.BASE_URL}/trending/movie/week`
    );
    expect(calledUrl.searchParams.get('api_key')).toBe('real-key-123');
    expect(calledUrl.searchParams.get('language')).toBe('en-US');
    expect(calledUrl.searchParams.get('page')).toBe('2');
  });

  it('searchMovies passes query, page and include_adult params', async () => {
    global.fetch = jest.fn().mockResolvedValue(
      okResponse({ results: [], total_pages: 1 })
    );

    await Api.searchMovies('dune', 3);

    const calledUrl = new URL(fetch.mock.calls[0][0]);
    expect(calledUrl.pathname).toBe('/3/search/movie');
    expect(calledUrl.searchParams.get('query')).toBe('dune');
    expect(calledUrl.searchParams.get('page')).toBe('3');
    expect(calledUrl.searchParams.get('include_adult')).toBe('false');
  });

  it('getMovieDetails appends credits and videos', async () => {
    global.fetch = jest.fn().mockResolvedValue(okResponse({ id: 42, runtime: 100 }));

    const details = await Api.getMovieDetails(42);

    expect(details).toEqual({ id: 42, runtime: 100 });
    const calledUrl = new URL(fetch.mock.calls[0][0]);
    expect(calledUrl.pathname).toBe('/3/movie/42');
    expect(calledUrl.searchParams.get('append_to_response')).toBe('credits,videos');
  });

  it('falls back to demo data when the request is not ok', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 });

    const { results } = await Api.getTrending(1);

    expect(results.length).toBeGreaterThan(0); // demo fallback
    expect(spy).toHaveBeenCalled();
  });

  it('falls back to demo data when fetch rejects', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = jest.fn().mockRejectedValue(new Error('network down'));

    const { results } = await Api.searchMovies('nightshade', 1);

    expect(results.map((m) => m.id)).toContain(1001); // demo fallback
    expect(spy).toHaveBeenCalled();
  });

  it('getMovieDetails falls back to demo data on error', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    global.fetch = jest.fn().mockRejectedValue(new Error('boom'));

    const details = await Api.getMovieDetails(1003);

    expect(details.id).toBe(1003);
    expect(details.runtime).toBe(108);
    expect(spy).toHaveBeenCalled();
  });
});
