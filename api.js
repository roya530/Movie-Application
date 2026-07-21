/**
 * api.js
 * -----------------------------------------------------------------------
 * Every network call to TMDb lives here. Nothing else in the app knows
 * what a fetch or a URL looks like — app.js just calls these functions
 * and gets back plain JS objects/arrays.
 *
 * DEMO MODE
 * If CONFIG.API_KEY hasn't been set (see config.js), these functions
 * quietly return a small hand-written dataset instead of failing, so the
 * UI is always browsable even before a key is added.
 * -----------------------------------------------------------------------
 */

const Api = {
  /** Generic GET helper: builds the URL, appends the key, handles errors. */
  async _get(endpoint, params = {}) {
    const url = new URL(`${CONFIG.BASE_URL}${endpoint}`);
    url.searchParams.set('api_key', CONFIG.API_KEY);
    url.searchParams.set('language', 'en-US');
    Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`TMDb request failed (${response.status}) for ${endpoint}`);
    }
    return response.json();
  },

  /**
   * Routes a call through the built-in demo dataset when no API key is
   * configured, otherwise runs the live TMDb request. Centralizes the
   * demo-mode guard shared by every public method. Live errors propagate to
   * the caller (see _get) rather than being masked with demo data.
   */
  _requestOrDemo(fetchLive, getDemo) {
    return CONFIG.hasValidKey() ? fetchLive() : getDemo();
  },

  /** Normalizes a paged TMDb list response into the app's { results, totalPages } shape. */
  _toPage(data) {
    return { results: data.results, totalPages: data.total_pages };
  },

  /** Popular/trending movies shown on first load. */
  async getTrending(page = 1) {
    return this._requestOrDemo(
      async () => this._toPage(await this._get('/trending/movie/week', { page })),
      () => DemoData.paginate(DemoData.trending, page)
    );
  },

  /** Text search against TMDb's /search/movie endpoint. */
  async searchMovies(query, page = 1) {
    return this._requestOrDemo(
      async () => this._toPage(await this._get('/search/movie', { query, page, include_adult: false })),
      () => DemoData.search(query, page)
    );
  },

  /** Full details for the modal: runtime, genres, production companies, etc. */
  async getMovieDetails(movieId) {
    return this._requestOrDemo(
      () => this._get(`/movie/${movieId}`, { append_to_response: 'credits,videos' }),
      () => DemoData.details(movieId)
    );
  },
};

/**
 * DemoData
 * A tiny, self-contained dataset so the app is fully explorable with zero
 * setup. Structured to look like real TMDb responses so the rest of the
 * app doesn't need to know the difference.
 */
const DemoData = {
  trending: [
    { id: 1001, title: 'Nightshade City', release_date: '2024-06-14', vote_average: 8.1, genre_ids: [878, 53], overview: 'A courier who can hear machines think must smuggle a rogue AI across a city that has outlawed silence.', poster_path: null, backdrop_path: null, popularity: 812 },
    { id: 1002, title: 'The Quiet Coastline', release_date: '2023-11-02', vote_average: 7.4, genre_ids: [18, 10749], overview: 'Two estranged sisters reopen their late father\u2019s lighthouse restaurant over one unforgettable summer.', poster_path: null, backdrop_path: null, popularity: 540 },
    { id: 1003, title: 'Paper Constellations', release_date: '2022-09-30', vote_average: 6.9, genre_ids: [16, 12], overview: 'An origami artist discovers her folded creatures come alive under a specific phase of the moon.', poster_path: null, backdrop_path: null, popularity: 398 },
    { id: 1004, title: 'Redline Overture', release_date: '2025-02-21', vote_average: 7.8, genre_ids: [28, 80], overview: 'A disgraced street racer is recruited by the city he used to outrun the law in.', poster_path: null, backdrop_path: null, popularity: 665 },
    { id: 1005, title: 'The Last Cartographer', release_date: '2021-05-07', vote_average: 8.4, genre_ids: [12, 14], overview: 'A mapmaker is hired to chart a continent that erases itself behind every traveler who crosses it.', poster_path: null, backdrop_path: null, popularity: 723 },
    { id: 1006, title: 'Static & Bloom', release_date: '2024-01-19', vote_average: 6.5, genre_ids: [27, 9648], overview: 'A radio host starts receiving broadcasts from a version of her town that no longer exists.', poster_path: null, backdrop_path: null, popularity: 302 },
    { id: 1007, title: 'Ordinary Machines', release_date: '2023-08-11', vote_average: 7.1, genre_ids: [878, 18], overview: 'Six factory workers discover the plant\u2019s new assembly line is quietly training itself to replace them.', poster_path: null, backdrop_path: null, popularity: 410 },
    { id: 1008, title: 'Harborlight', release_date: '2020-10-30', vote_average: 7.6, genre_ids: [10751, 16], overview: 'A lonely lighthouse keeper befriends a whale who turns out to understand more than anyone expected.', poster_path: null, backdrop_path: null, popularity: 289 },
  ],

  paginate(list, page) {
    const perPage = 8;
    const start = (page - 1) * perPage;
    return {
      results: list.slice(start, start + perPage),
      totalPages: Math.max(1, Math.ceil(list.length / perPage)),
    };
  },

  search(query, page) {
    const q = query.trim().toLowerCase();
    const matches = this.trending.filter(
      (m) => m.title.toLowerCase().includes(q) || m.overview.toLowerCase().includes(q)
    );
    return this.paginate(matches, page);
  },

  details(movieId) {
    const base = this.trending.find((m) => m.id === Number(movieId)) || this.trending[0];
    return {
      ...base,
      runtime: 108,
      genres: (base.genre_ids || []).map((id) => ({ id, name: CONFIG.GENRE_MAP[id] })),
      original_language: 'en',
      production_companies: [{ id: 1, name: 'Demo Pictures Studio' }],
      vote_count: 4213,
      credits: {
        cast: [
          { id: 1, name: 'Amara Voss' }, { id: 2, name: 'Devon Cole' },
          { id: 3, name: 'Priya Nakamura' }, { id: 4, name: 'Ilias Brandt' },
        ],
        crew: [{ id: 5, name: 'Sasha Reyes', job: 'Director' }],
      },
      videos: { results: [] },
    };
  },
};

// Browser-safe CommonJS export so these modules can be unit tested under Node.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Api, DemoData };
}
