/**
 * app.js
 * -----------------------------------------------------------------------
 * The conductor. Holds the small bit of app-wide state (current view,
 * current page, current query) and wires DOM events to the API/UI/Storage
 * modules. Load order matters: config -> helpers -> storage -> api -> ui -> app.
 * -----------------------------------------------------------------------
 */

const App = {
  state: {
    view: 'trending',   // 'trending' | 'search' | 'favorites'
    query: '',
    page: 1,
    totalPages: 1,
    isLoading: false,
  },

  async init() {
    UI.init();
    UI.applyTheme(Storage.getTheme());

    this._bindEvents();
    await this.loadTrending();

    if (!CONFIG.hasValidKey()) {
      UI.showToast('Demo mode: add a free TMDb API key in js/config.js for live data', 'info');
    }
  },

  // ---------------------------------------------------------------------
  // Event wiring
  // ---------------------------------------------------------------------
  _bindEvents() {
    const { els } = UI;

    // Search: submit button, Enter key, and live debounced typing.
    els.searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSearch(els.searchInput.value);
    });
    els.searchInput.addEventListener(
      'input',
      debounce((e) => {
        if (e.target.value.trim().length === 0) {
          this.loadTrending();
        } else {
          this.handleSearch(e.target.value);
        }
      }, CONFIG.DEBOUNCE_DELAY)
    );

    // Nav links (Home / Trending / Favorites) — single delegated handler.
    qsa('.nav-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const section = link.dataset.section;
        UI.toggleMobileNav(false);
        if (section === 'favorites') this.loadFavorites();
        else this.loadTrending();
        UI.setActiveNav(section);
      });
    });

    els.navToggle.addEventListener('click', () => UI.toggleMobileNav());

    // Theme toggle.
    els.themeToggle.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      UI.applyTheme(next);
      Storage.saveTheme(next);
    });

    // Delegated click handler for every card action (favorite + details),
    // since cards are re-rendered constantly and re-binding per-card is wasteful.
    els.grid.addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-action="toggle-favorite"]');
      const detailsBtn = e.target.closest('[data-action="view-details"]');
      const card = e.target.closest('.movie-card');

      if (favBtn) {
        this.handleToggleFavorite(Number(favBtn.dataset.id));
      } else if (detailsBtn) {
        this.handleViewDetails(Number(detailsBtn.dataset.id));
      } else if (card && !card.classList.contains('skeleton')) {
        this.handleViewDetails(Number(card.dataset.id));
      }
    });

    // Keyboard access: Enter/Space opens a focused card, same as a click.
    els.grid.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('movie-card')) {
        e.preventDefault();
        this.handleViewDetails(Number(e.target.dataset.id));
      }
    });

    els.loadMoreBtn.addEventListener('click', () => this.loadNextPage());

    // Modal close: button, backdrop click, and Escape key.
    els.modalClose.addEventListener('click', () => UI.closeModal());
    els.modal.addEventListener('click', (e) => {
      if (e.target === els.modal) UI.closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && els.modal.classList.contains('is-open')) UI.closeModal();
    });

    // Back to top.
    els.backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Scroll chrome (progress bar + back-to-top visibility), throttled via rAF.
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          UI.updateScrollChrome();
          ticking = false;
        });
        ticking = true;
      }
    });
  },

  // ---------------------------------------------------------------------
  // Data loading
  // ---------------------------------------------------------------------
  async loadTrending() {
    this.state.view = 'trending';
    this.state.page = 1;
    UI.setResultsHeading('Trending this week');
    UI.setEmptyStateMessage('Nothing trending right now — try searching for a title instead.');
    UI.showSkeletons();

    try {
      const { results, totalPages } = await Api.getTrending(1);
      this.state.totalPages = totalPages;
      UI.renderMovies(results, { favoriteIds: this._favoriteIdSet() });
      UI.setLoadMoreState({ visible: results.length > 0, disabled: totalPages <= 1 });
    } catch (err) {
      this._handleLoadError(err, "Couldn't load trending movies. Please try again.");
    }
  },

  async handleSearch(rawQuery) {
    const query = rawQuery.trim();
    if (!query) {
      UI.showToast('Type something to search for a movie', 'warning');
      return;
    }
    this.state.view = 'search';
    this.state.query = query;
    this.state.page = 1;
    UI.setResultsHeading(`Results for "${query}"`);
    UI.setEmptyStateMessage(`No movies matched "${query}". Try a different title.`);
    UI.showSkeletons();

    try {
      const { results, totalPages } = await Api.searchMovies(query, 1);
      this.state.totalPages = totalPages;
      UI.renderMovies(results, { favoriteIds: this._favoriteIdSet() });
      UI.setLoadMoreState({ visible: results.length > 0, disabled: totalPages <= 1 });
    } catch (err) {
      this._handleLoadError(err, `Couldn't search for "${query}". Please try again.`);
    }
  },

  loadFavorites() {
    this.state.view = 'favorites';
    const favorites = Storage.getFavorites();
    UI.setResultsHeading('Your favorites');
    UI.setEmptyStateMessage('No favorites yet — tap the ♡ on any movie card to save it here.');
    UI.renderMovies(favorites, { favoriteIds: this._favoriteIdSet() });
    UI.setLoadMoreState({ visible: false });
  },

  async loadNextPage() {
    if (this.state.page >= this.state.totalPages) return;
    const nextPage = this.state.page + 1;
    UI.setLoadMoreState({ visible: true, loading: true, disabled: true });

    try {
      const { results } = this.state.view === 'search'
        ? await Api.searchMovies(this.state.query, nextPage)
        : await Api.getTrending(nextPage);

      // Only commit the page advance once the fetch actually succeeds, so a
      // failed request can be retried instead of silently skipping a page.
      this.state.page = nextPage;
      UI.renderMovies(results, { append: true, favoriteIds: this._favoriteIdSet() });
      UI.setLoadMoreState({
        visible: true,
        loading: false,
        disabled: this.state.page >= this.state.totalPages,
      });
    } catch (err) {
      console.error(err);
      UI.showToast("Couldn't load more movies. Please try again.", 'error');
      // Leave the current results in place and re-enable the button to retry.
      UI.setLoadMoreState({ visible: true, loading: false, disabled: false });
    }
  },

  // ---------------------------------------------------------------------
  // Shared error handling for the primary "load a fresh grid" flows.
  // Logs the error, tells the user, and leaves the grid in a clean empty
  // state instead of a stuck skeleton or a silent failure.
  // ---------------------------------------------------------------------
  _handleLoadError(err, message) {
    console.error(err);
    this.state.totalPages = 1;
    UI.setEmptyStateMessage(message);
    UI.renderMovies([], { favoriteIds: this._favoriteIdSet() });
    UI.setLoadMoreState({ visible: false });
    UI.showToast(message, 'error');
  },

  // ---------------------------------------------------------------------
  // Favorites
  // ---------------------------------------------------------------------
  handleToggleFavorite(movieId) {
    // Find the movie object from whichever list is currently rendered.
    const card = qs(`.movie-card[data-id="${movieId}"]`);
    const title = card?.querySelector('.movie-card__title')?.textContent || 'Movie';

    const existing = Storage.getFavorites().find((m) => m.id === movieId);
    const movieRecord = existing || this._lastKnownMovies?.find((m) => m.id === movieId);

    if (!movieRecord) return;

    let isNowFavorite;
    try {
      ({ isNowFavorite } = Storage.toggleFavorite(movieRecord));
    } catch (err) {
      // The write failed (e.g. storage full/disabled). Don't leave the button
      // showing a state that wasn't actually persisted — tell the user.
      console.error(err);
      UI.showToast(`Couldn't update favorites for "${title}". Please try again.`, 'error');
      return;
    }

    UI.syncFavoriteButton(movieId, isNowFavorite);
    UI.showToast(isNowFavorite ? `Added "${title}" to favorites` : `Removed "${title}" from favorites`, isNowFavorite ? 'success' : 'default');

    // If we're currently viewing the favorites list, removing one should
    // immediately drop it from the grid instead of leaving a stale card.
    if (this.state.view === 'favorites' && !isNowFavorite) {
      this.loadFavorites();
    }
  },

  // ---------------------------------------------------------------------
  // Details modal
  // ---------------------------------------------------------------------
  async handleViewDetails(movieId) {
    UI.openModal({ title: 'Loading…', overview: '', vote_count: 0 });
    UI.els.modalBody.innerHTML = `<div class="modal-loading"><div class="spinner"></div><p>Loading details…</p></div>`;
    try {
      const details = await Api.getMovieDetails(movieId);
      UI.openModal(details);
    } catch (err) {
      console.error(err);
      UI.showToast('Could not load movie details. Please try again.', 'error');
      UI.closeModal();
    }
  },

  // ---------------------------------------------------------------------
  // Small internal helper: keeps a reference to whatever movies are on
  // screen so handleToggleFavorite can find full movie objects by id.
  // ---------------------------------------------------------------------
  _favoriteIdSet() {
    return new Set(Storage.getFavorites().map((m) => m.id));
  },
};

// Keep a running cache of every movie object we've rendered, so favoriting
// works no matter which view (trending/search/favorites) it happened in.
(function trackRenderedMovies() {
  const originalRender = UI.renderMovies.bind(UI);
  UI.renderMovies = function (movies, options) {
    App._lastKnownMovies = [...(App._lastKnownMovies || []), ...movies].filter(
      (movie, index, arr) => arr.findIndex((m) => m.id === movie.id) === index
    );
    return originalRender(movies, options);
  };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
