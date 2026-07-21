const CONFIG = require('../config');
const {
  debounce,
  buildImageUrl,
  getYear,
  formatFullDate,
  formatRuntime,
  formatRating,
  mapGenreIds,
  escapeHtml,
  truncate,
  qs,
  qsa,
} = require('../helpers');

describe('debounce', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('runs the wrapped function only once after the delay', () => {
    const fn = jest.fn();
    const debounced = debounce(fn, 200);

    debounced();
    debounced();
    debounced();
    expect(fn).not.toHaveBeenCalled();

    jest.advanceTimersByTime(200);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('resets the timer on each call so only the last one fires', () => {
    const fn = jest.fn();
    const debounced = debounce(fn, 100);

    debounced();
    jest.advanceTimersByTime(50);
    debounced();
    jest.advanceTimersByTime(50);
    expect(fn).not.toHaveBeenCalled();

    jest.advanceTimersByTime(50);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('forwards the latest arguments and preserves `this`', () => {
    const fn = jest.fn(function fnImpl(x) {
      return this.value + x;
    });
    const context = { value: 10, run: debounce(fn, 50) };

    context.run(5);
    jest.advanceTimersByTime(50);

    expect(fn).toHaveBeenCalledWith(5);
    expect(fn.mock.instances[0]).toBe(context);
  });
});

describe('buildImageUrl', () => {
  it('returns null when no path is given', () => {
    expect(buildImageUrl(null, 'w500')).toBeNull();
    expect(buildImageUrl('', 'w500')).toBeNull();
    expect(buildImageUrl(undefined, 'w500')).toBeNull();
  });

  it('builds a full URL from the image base, size and path', () => {
    expect(buildImageUrl('/poster.jpg', 'w500')).toBe(
      `${CONFIG.IMAGE_BASE_URL}/w500/poster.jpg`
    );
  });
});

describe('getYear', () => {
  it('extracts the year from an ISO date string', () => {
    expect(getYear('2024-03-15')).toBe('2024');
  });

  it('falls back to "TBA" when the date is missing', () => {
    expect(getYear('')).toBe('TBA');
    expect(getYear(null)).toBe('TBA');
    expect(getYear(undefined)).toBe('TBA');
  });
});

describe('formatFullDate', () => {
  it('formats a full date in en-US long form', () => {
    expect(formatFullDate('2024-03-15')).toBe('March 15, 2024');
  });

  it('returns a friendly fallback when the date is missing', () => {
    expect(formatFullDate('')).toBe('Release date unknown');
    expect(formatFullDate(null)).toBe('Release date unknown');
  });
});

describe('formatRuntime', () => {
  it('formats hours and minutes', () => {
    expect(formatRuntime(138)).toBe('2h 18m');
  });

  it('formats sub-hour runtimes without an hour segment', () => {
    expect(formatRuntime(45)).toBe('45m');
  });

  it('handles an exact hour', () => {
    expect(formatRuntime(120)).toBe('2h 0m');
  });

  it('returns a fallback for missing or non-positive runtimes', () => {
    expect(formatRuntime(0)).toBe('Runtime unknown');
    expect(formatRuntime(-10)).toBe('Runtime unknown');
    expect(formatRuntime(null)).toBe('Runtime unknown');
    expect(formatRuntime(undefined)).toBe('Runtime unknown');
  });
});

describe('formatRating', () => {
  it('rounds a numeric rating to one decimal place', () => {
    expect(formatRating(7.834)).toBe('7.8');
    expect(formatRating(8)).toBe('8.0');
    expect(formatRating(0)).toBe('0.0');
  });

  it('returns "N/A" for non-numeric input', () => {
    expect(formatRating('7.8')).toBe('N/A');
    expect(formatRating(null)).toBe('N/A');
    expect(formatRating(undefined)).toBe('N/A');
  });
});

describe('mapGenreIds', () => {
  it('maps ids to names using the config genre map', () => {
    expect(mapGenreIds([28, 12])).toBe('Action, Adventure');
  });

  it('drops unknown ids', () => {
    expect(mapGenreIds([28, 999999])).toBe('Action');
  });

  it('caps the result at three genres', () => {
    expect(mapGenreIds([28, 12, 16, 35, 80])).toBe('Action, Adventure, Animation');
  });

  it('returns "Uncategorized" when there is nothing to map', () => {
    expect(mapGenreIds([])).toBe('Uncategorized');
    expect(mapGenreIds()).toBe('Uncategorized');
    expect(mapGenreIds([999999])).toBe('Uncategorized');
  });
});

describe('escapeHtml', () => {
  it('escapes markup so it cannot inject HTML', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe(
      '&lt;script&gt;alert(1)&lt;/script&gt;'
    );
  });

  it('leaves plain text untouched and defaults to an empty string', () => {
    expect(escapeHtml('Hello world')).toBe('Hello world');
    expect(escapeHtml()).toBe('');
  });
});

describe('truncate', () => {
  it('leaves short strings unchanged', () => {
    expect(truncate('short', 110)).toBe('short');
  });

  it('truncates long strings and appends an ellipsis', () => {
    const long = 'a'.repeat(120);
    const result = truncate(long, 100);
    expect(result.endsWith('…')).toBe(true);
    expect(result).toHaveLength(101);
  });

  it('trims trailing whitespace before the ellipsis', () => {
    expect(truncate('abcde     xyz', 6)).toBe('abcde…');
  });

  it('defaults to an empty string and a 110-char limit', () => {
    expect(truncate()).toBe('');
  });
});

describe('qs / qsa', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="only"></div>
      <ul>
        <li class="item">a</li>
        <li class="item">b</li>
      </ul>`;
  });

  it('qs returns the first matching element', () => {
    expect(qs('#only')).toBe(document.getElementById('only'));
    expect(qs('.item').textContent).toBe('a');
  });

  it('qsa returns all matches as a real array', () => {
    const items = qsa('.item');
    expect(Array.isArray(items)).toBe(true);
    expect(items.map((el) => el.textContent)).toEqual(['a', 'b']);
  });

  it('accepts a scope element', () => {
    const list = qs('ul');
    expect(qsa('.item', list)).toHaveLength(2);
    expect(qs('.item', list).textContent).toBe('a');
  });
});
