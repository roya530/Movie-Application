# CineDrift — Movie Finder

A sleek, glassmorphism-styled movie discovery app built with **plain HTML, CSS, and vanilla JavaScript** — no frameworks, no build step. Search movies, browse what's trending, dig into full details, and save favorites that persist across visits.

![vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla-8B5CF6) ![no frameworks](https://img.shields.io/badge/Frameworks-None-22D3EE)

## ✨ Features

- **Live search** with debounced input, Enter-key support, and empty-query validation
- **Trending movies** shown on first load
- **Detailed modal** with backdrop image, genres, runtime, cast, director, and a "Watch trailer" link to YouTube
- **Favorites** saved to `localStorage`, duplicate-proof, viewable in their own tab
- **Dark / light mode** toggle with saved preference
- **Skeleton loading cards**, toast notifications, scroll progress bar, and a back-to-top button
- Fully **responsive** (desktop / tablet / mobile) with a hamburger menu on small screens
- **Accessible**: semantic HTML, ARIA labels, keyboard navigation (including `Escape` to close the modal), visible focus states, `prefers-reduced-motion` support
- **Demo mode**: the app works immediately with a small built-in dataset even before you add an API key

## 🚀 Getting started

1. **Get a free TMDb API key** (takes about 2 minutes):
   - Sign up at [themoviedb.org/signup](https://www.themoviedb.org/signup)
   - Go to **Settings → API → Create** and choose the "Developer" option
   - Copy your **API Key (v3 auth)**

2. **Add the key** to `js/config.js`:
   ```js
   API_KEY: 'paste-your-key-here',
   ```

3. **Run it.** This is a static site — no build tools needed:
   - Easiest: open `index.html` directly in a browser, **or**
   - Recommended (avoids some browser fetch restrictions): serve it locally, e.g.
     ```bash
     npx serve .
     # or
     python3 -m http.server 8080
     ```
   Then visit the printed local URL.

Until you add a real key, the app runs in **demo mode** with a small built-in set of sample movies, so nothing looks broken out of the box.

## 📁 Project structure

```
movie-finder/
│
├── index.html              # Markup for the whole single-page app
├── css/
│   ├── style.css            # Design tokens, layout, and component styles
│   ├── animations.css       # All @keyframes and motion utility classes
│   └── responsive.css       # Tablet/mobile breakpoint overrides
├── js/
│   ├── config.js             # API key, base URLs, tunable constants
│   ├── helpers.js            # Pure utility functions (debounce, formatting…)
│   ├── storage.js            # localStorage wrapper for favorites & theme
│   ├── api.js                # All TMDb fetch calls + offline demo data
│   ├── ui.js                 # DOM rendering (cards, modal, toasts, skeletons)
│   └── app.js                # Wires everything together + event listeners
└── README.md
```

Script load order in `index.html` matters: `config → helpers → storage → api → ui → app`, since each file depends on the ones before it.

## 🎨 Design system

| Token | Value | Use |
|---|---|---|
| Background | `#0F172A` | Page background (dark mode) |
| Primary | `#8B5CF6` | Buttons, glow accents, gradient start |
| Secondary | `#22D3EE` | Ratings, links, gradient end |
| Highlight | `#EC4899` | Favorites, "popular" badge |

Typefaces: **Space Grotesk** for headings, **Inter** for body text — loaded via Google Fonts.

## 🧠 JavaScript concepts demonstrated

DOM manipulation • event delegation • the Fetch API • `async`/`await` • Promises • array methods (`map`, `filter`, `find`, `forEach`) • template literals • destructuring • debouncing • `try`/`catch` error handling • `localStorage` • simple pub/sub-style module wiring (`Api` → `UI` → `App`).

## 🔒 Notes on the API key

The key lives in `js/config.js` so it's never scattered across the codebase. For a real production deployment you'd proxy TMDb requests through a small backend so the key isn't exposed in client-side code at all — this project keeps things client-only for simplicity and learning purposes.

## 📄 License

Built as a learning/portfolio project. Movie data courtesy of [The Movie Database (TMDb)](https://www.themoviedb.org/) — this project is not endorsed or certified by TMDb.
