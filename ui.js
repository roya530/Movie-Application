/**
 * ui.js
 * -----------------------------------------------------------------------
 * Everything that reads from or writes to the DOM. app.js decides *what*
 * should happen (search, favorite, page change); ui.js decides *how it
 * looks*. Keeping this split makes both files easier to follow.
 * -----------------------------------------------------------------------
 */

const UI = {
  els: {}, // populated in init() once the DOM exists

  init() {
    this.els = {
      grid: qs('#movie-grid'),
      resultsHeading: qs('#results-heading'),
      searchInput: qs('#search-input'),
      searchForm: qs('#search-form'),
      themeToggle: qs('#theme-toggle'),
      navToggle: qs('#nav-toggle'),
      navLinks: qs('#nav-links'),
      navLinkItems: qsa('.nav-link'),
      toastContainer: qs('#toast-container'),
      modal: qs('#details-modal'),
      modalBody: qs('#modal-body'),
      modalClose: qs('#modal-close'),
      backToTop: qs('#back-to-top'),
      scrollProgress: qs('#scroll-progress'),
      emptyState: qs('#empty-state'),
      pagination: qs('#pagination'),
      loadMoreBtn: qs('#load-more'),
    };
  },

  // ---------------------------------------------------------------------
  // Theme
  // ---------------------------------------------------------------------
  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this.els.themeToggle.setAttribute('aria-pressed', theme === 'light');
    this.els.themeToggle.querySelector('.theme-icon').textContent = theme === 'light' ? '☀️' : '🌙';
  },

  // ---------------------------------------------------------------------
  // Nav (active section + mobile hamburger)
  // ---------------------------------------------------------------------
  setActiveNav(section) {
    this.els.navLinkItems.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.section === section);
    });
  },

  toggleMobileNav(forceState) {
    const isOpen = forceState ?? !this.els.navLinks.classList.contains('is-open');
    this.els.navLinks.classList.toggle('is-open', isOpen);
    this.els.navToggle.setAttribute('aria-expanded', isOpen);
  },

  // ---------------------------------------------------------------------
  // Loading states
  // ---------------------------------------------------------------------
  showSkeletons(count = 8) {
    this.els.emptyState.hidden = true;
    this.els.grid.setAttribute('aria-busy', 'true');
    this.els.grid.innerHTML = Array.from({ length: count })
      .map(() => `
        <div class="movie-card skeleton" aria-hidden="true">
          <div class="skeleton-block skeleton-poster"></div>
          <div class="movie-card__body">
            <div class="skeleton-block skeleton-line" style="width:70%"></div>
            <div class="skeleton-block skeleton-line" style="width:40%"></div>
            <div class="skeleton-block skeleton-line" style="width:90%"></div>
          </div>
        </div>
      `)
      .join('');
  },

  // ---------------------------------------------------------------------
  // Movie grid
  // ---------------------------------------------------------------------
  renderMovies(movies, { append = false, favoriteIds = new Set() } = {}) {
    this.els.grid.setAttribute('aria-busy', 'false');
    this.els.emptyState.hidden = movies.length > 0;

    const html = movies.map((movie) => this._movieCardTemplate(movie, favoriteIds.has(movie.id))).join('');

    if (append) {
      this.els.grid.insertAdjacentHTML('beforeend', html);
    } else {
      this.els.grid.innerHTML = html;
    }

    // Fade-in each newly added card (staggered) instead of one flat pop-in.
    const cards = append ? qsa('.movie-card', this.els.grid) : qsa('.movie-card', this.els.grid);
    const newCards = append ? cards.slice(-movies.length) : cards;
    newCards.forEach((card, i) => {
      card.style.animationDelay = `${Math.min(i, 8) * 45}ms`;
      card.classList.add('fade-slide-in');
    });
  },

  _movieCardTemplate(movie, isFavorite) {
    const poster = escapeHtml(buildImageUrl(movie.poster_path, CONFIG.POSTER_SIZE) || '');
    const year = escapeHtml(getYear(movie.release_date));
    const rating = escapeHtml(formatRating(movie.vote_average));
    const genres = escapeHtml(mapGenreIds(movie.genre_ids));
    const overview = truncate(movie.overview || 'No synopsis available yet.', 100);
    const title = escapeHtml(movie.title || 'Untitled');
    const id = escapeHtml(movie.id);
    const isHot = movie.popularity > 500;

    return `
      <article class="movie-card" data-id="${id}" tabindex="0" aria-label="${title}, ${year}">
        <div class="movie-card__poster-wrap">
          ${poster
            ? `<img class="movie-card__poster" src="${poster}" alt="Poster for ${title}" loading="lazy" />`
            : `<div class="movie-card__poster movie-card__poster--placeholder" aria-hidden="true">🎬</div>`}
          ${isHot ? `<span class="badge badge--hot">🔥 Popular</span>` : ''}
          <button
            class="fav-btn ${isFavorite ? 'is-active' : ''}"
            data-action="toggle-favorite"
            data-id="${id}"
            aria-pressed="${isFavorite}"
            aria-label="${isFavorite ? 'Remove from favorites' : 'Add to favorites'}"
          >${isFavorite ? '♥' : '♡'}</button>
        </div>
        <div class="movie-card__body">
          <div class="movie-card__top-row">
            <h3 class="movie-card__title">${title}</h3>
            <span class="movie-card__rating" title="Average rating">★ ${rating}</span>
          </div>
          <p class="movie-card__meta">${year} • ${genres}</p>
          <p class="movie-card__overview">${escapeHtml(overview)}</p>
          <button class="btn btn--ghost btn--block" data-action="view-details" data-id="${id}">
            View details
          </button>
        </div>
      </article>
    `;
  },

  // ---------------------------------------------------------------------
  // Favorite button state sync (after toggling, without a full re-render)
  // ---------------------------------------------------------------------
  syncFavoriteButton(movieId, isFavorite) {
    qsa(`[data-action="toggle-favorite"][data-id="${movieId}"]`).forEach((btn) => {
      btn.classList.toggle('is-active', isFavorite);
      btn.textContent = isFavorite ? '♥' : '♡';
      btn.setAttribute('aria-pressed', isFavorite);
      btn.setAttribute('aria-label', isFavorite ? 'Remove from favorites' : 'Add to favorites');
      btn.classList.add('pulse');
      setTimeout(() => btn.classList.remove('pulse'), 260);
    });
  },

  // ---------------------------------------------------------------------
  // Pagination / load more
  // ---------------------------------------------------------------------
  setLoadMoreState({ visible, loading = false, disabled = false }) {
    this.els.pagination.hidden = !visible;
    this.els.loadMoreBtn.disabled = disabled;
    this.els.loadMoreBtn.textContent = loading ? 'Loading…' : 'Load more movies';
  },

  // ---------------------------------------------------------------------
  // Details modal
  // ---------------------------------------------------------------------
  openModal(details) {
    const backdrop = escapeHtml(buildImageUrl(details.backdrop_path, CONFIG.BACKDROP_SIZE) || '');
    const poster = escapeHtml(buildImageUrl(details.poster_path, CONFIG.POSTER_SIZE) || '');
    const director = details.credits?.crew?.find((c) => c.job === 'Director')?.name;
    const cast = (details.credits?.cast || []).slice(0, 5).map((c) => c.name).join(', ');
    const trailer = (details.videos?.results || []).find((v) => v.site === 'YouTube' && v.type === 'Trailer');
    const genreNames = (details.genres || []).map((g) => g.name).join(', ') || 'Uncategorized';
    const companies = (details.production_companies || []).map((c) => c.name).join(', ') || 'Independent';

    this.els.modalBody.innerHTML = `
      ${backdrop ? `<div class="modal-backdrop-image" style="background-image:url('${backdrop}')"></div>` : ''}
      <div class="modal-content">
        <div class="modal-poster-wrap">
          ${poster
            ? `<img src="${poster}" alt="Poster for ${escapeHtml(details.title)}" class="modal-poster" />`
            : `<div class="modal-poster modal-poster--placeholder" aria-hidden="true">🎬</div>`}
        </div>
        <div class="modal-info">
          <h2 class="modal-title">${escapeHtml(details.title)}</h2>
          <div class="modal-tags">
            <span>${escapeHtml(getYear(details.release_date))}</span>
            <span>•</span>
            <span>${escapeHtml(formatRuntime(details.runtime))}</span>
            <span>•</span>
            <span>★ ${escapeHtml(formatRating(details.vote_average))} (${escapeHtml((Number(details.vote_count) || 0).toLocaleString())} votes)</span>
          </div>
          <p class="modal-overview">${escapeHtml(details.overview || 'No synopsis available.')}</p>
          <dl class="modal-meta-grid">
            <div><dt>Genres</dt><dd>${escapeHtml(genreNames)}</dd></div>
            <div><dt>Language</dt><dd>${escapeHtml((details.original_language || 'n/a').toUpperCase())}</dd></div>
            <div><dt>Release date</dt><dd>${escapeHtml(formatFullDate(details.release_date))}</dd></div>
            <div><dt>Production</dt><dd>${escapeHtml(companies)}</dd></div>
            ${director ? `<div><dt>Director</dt><dd>${escapeHtml(director)}</dd></div>` : ''}
            ${cast ? `<div><dt>Cast</dt><dd>${escapeHtml(cast)}</dd></div>` : ''}
          </dl>
          ${trailer && /^[A-Za-z0-9_-]+$/.test(trailer.key || '')
            ? `<a class="btn btn--primary" target="_blank" rel="noopener noreferrer" href="${escapeHtml(CONFIG.YOUTUBE_WATCH_URL + trailer.key)}">▶ Watch trailer</a>`
            : `<button class="btn btn--primary" disabled title="No trailer available for this title">▶ Trailer unavailable</button>`}
        </div>
      </div>
    `;

    this.els.modal.hidden = false;
    requestAnimationFrame(() => this.els.modal.classList.add('is-open'));
    document.body.classList.add('no-scroll');
    this.els.modalClose.focus();
  },

  closeModal() {
    this.els.modal.classList.remove('is-open');
    document.body.classList.remove('no-scroll');
    setTimeout(() => { this.els.modal.hidden = true; }, 220);
  },

  // ---------------------------------------------------------------------
  // Toasts
  // ---------------------------------------------------------------------
  showToast(message, variant = 'default') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${variant}`;
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    this.els.toastContainer.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('is-visible'));
    setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => toast.remove(), 300);
    }, 2600);
  },

  // ---------------------------------------------------------------------
  // Scroll chrome: back-to-top + progress bar
  // ---------------------------------------------------------------------
  updateScrollChrome() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    this.els.scrollProgress.style.width = `${progress}%`;
    this.els.backToTop.classList.toggle('is-visible', scrollTop > 500);
  },

  setEmptyStateMessage(message) {
    qs('#empty-state-message').textContent = message;
  },

  setResultsHeading(text) {
    this.els.resultsHeading.textContent = text;
  },
};
