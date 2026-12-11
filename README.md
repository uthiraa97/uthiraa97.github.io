# uthirakalyani.github.io

Personal academic homepage of Dr Uthirakalyani G (OIST, Networked Quantum Devices Unit).

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies.

```
index.html             all page content
assets/css/style.css   design tokens, light and dark themes, layout
assets/js/bloch.js     interactive Bloch sphere (2D canvas, orthographic projection)
assets/js/main.js      theme toggle, BibTeX copy, email obfuscation, nav highlight
.nojekyll              serve files as they are, skip Jekyll
```

## Editing

- **New paper:** copy one `<li class="pub">` block in `index.html` and change the title, authors, venue, links and BibTeX.
- **New talk:** copy one `<li>` in the `#talks` timeline.
- **Colours:** change the variables at the top of `style.css` (`--accent`, `--accent-2`, and so on). Each theme has its own set.

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

GitHub Pages: Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`.
