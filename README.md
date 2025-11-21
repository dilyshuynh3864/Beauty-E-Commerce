# Beauté d'Amies — Group Project (Static Prototype)

Short, polished README for the course group project. This repo is a static front-end prototype showing product pages, a blog with author profiles, and responsive/mobile-first layouts.

---

## Quick links

- Live preview (local): `home-page.html`, `blog-profiles.html`, `blog-page.html`, `blog-content.html`
- Main stylesheet: `style.css` (mobile rules & variables)

## Quick start (local preview)

1. From repository root start a simple server (Python 3):

```bash
python3 -m http.server 8000
# open http://localhost:8000/home-page.html (or any page) in your browser
```

2. Use browser devtools to preview mobile widths (e.g., Chrome Responsive 360×800).

## What this project demonstrates

- Consistent site shell (shared header, container, and footer) across static pages.
- Responsive, mobile-first CSS with CSS variables for theme tokens.
- Blog/profile flows: directory of authors, author post listing, and post detail pages with comments form.
- Accessibility considerations for interactive cards (keyboard activation, role/tabindex).

## File map (important files)

- `home-page.html` — Landing page, featured products, sample hero and category grid.
- `blog-profiles.html` — Author/profile directory with clickable cards and mobile view buttons.
- `blog-page.html` — Author-specific post list and filter/search UI.
- `blog-content.html` — Single post, featured image, byline, article body and comments form.
- `style.css` — Primary stylesheet (variables, layout, components, responsive breakpoints).
- `homepage.css` — Additional homepage-specific styles (kept separate for historical reasons).
- `images/` — Logo, thumbnails, local icon fallbacks (e.g., `filter.jpg`).

## Design decisions & conventions

- Layout: use a single `.container` (max-width: 1200px) so header, content and footer align.
- The `.page-container` copies the container padding to ensure content starts/ends under the header's logo/menu.
- Mobile-first responsive rules placed in `@media (max-width: 480px)` and `@media (max-width: 768px)`.
- When external resources (CDNs) are unreliable, use local image fallbacks for icons.

## Development tips & local workflow

- Preview: run the Python static server above and load `http://localhost:8000/`.
- Quick CSS debug: open the page, edit `style.css` in editor, then refresh the browser.
- Recommended git workflow when collaborating:

```bash
# Stage and commit local changes
git add .
git commit -m "Describe changes"

# Rebase on top of remote main to reduce merge commits
git pull --rebase origin main
# If conflicts appear, resolve files, then continue:
git rebase --continue

# Push changes
git push origin main
```

If you're uncomfortable with rebasing, use `git pull --no-rebase` or merge instead; for class work rebasing keeps history linear.

## Known issues & suggestions for improvement

- Consolidate `homepage.css` into `style.css` to reduce duplication.
- Replace incomplete FontAwesome references with a single CDN include or SVG icon set; keep local fallbacks for reliability.
- Add a small build step (e.g., npm + live-server) if you want auto-reload during development.

## Screenshots & evidence (suggested to include in report)

- Take screenshots of: desktop homepage, blog-profiles (desktop), blog-page (desktop), blog-content (desktop) and one mobile capture of each (360×800). Name them with clear filenames, e.g. `screenshot-home-desktop.png`, `screenshot-blog-mobile.png`.

## Contributors

- Ngoc Thanh Tu Vo — s4174911
- Thanh Dung Huynh — s3938224
- Elly Pham — s4162874
- Thi Minh Hanh Ho — s4028021

## License

Add a license if you plan to publish or open-source the code (e.g., MIT). For course submissions, include any required attribution.

---

If you'd like I can:

- Add example screenshot files and embed them in this README.
- Generate a one‑page milestone PDF from the week-by-week notes.
- Create a short changelog and suggested commit message to push these changes.
  Tell me which you'd like next.
