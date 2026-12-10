# Zion Curtain Ultimate — Glossary & Set Plays PWA

A mobile-first, offline-capable Progressive Web App (PWA) for youth Ultimate Frisbee players and coaches. Built with Vite, React, TypeScript, and Tailwind CSS, ready to host and auto-deploy on GitHub Pages with zero backend or database.

## Features
- **Glossary (`src/data/glossary.json`)**: Live search across terms, aliases, and definitions, category and skill-level filters, A–Z quick-jump bar, clickable `relatedTerms`, and deep links (`#term/huck`).
- **Set Plays (`src/data/plays.json`)**: Filter by situation and skill level, expandable cards with field formation diagrams (or clean SVG placeholders), numbered breakdowns, coaching keys, and direct links back to glossary terms (`#play/endzone-side-stack`).
- **Flashcards Mode**: Filterable 3D flip cards with shuffle and "Got It" / "Review Again" tracking.
- **Coach Mode & JSON Export**: Add or edit terms and plays right in your browser and download updated `glossary.json` or `plays.json` files to commit to GitHub.
- **Offline PWA**: Installable via "Add to Home Screen" on iPhone Safari and Android Chrome with automatic background updates.

---

## 1. Enable GitHub Pages Auto-Deploy
1. Push this repository to GitHub on the `main` branch.
2. Open your repository on GitHub.com and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Every push to `main` (or manual run via **Actions → Deploy to GitHub Pages → Run workflow**) will automatically build and publish the site at `https://<username>.github.io/<repo-name>/`.

---

## 2. Update Glossary Terms, Set Plays, or Team Branding on GitHub.com
You never need to touch UI code to update content:
- **Glossary terms:** Edit [`src/data/glossary.json`](src/data/glossary.json) directly in GitHub's web editor (click the pencil icon) and commit to `main`.
- **Set plays:** Edit [`src/data/plays.json`](src/data/plays.json) directly on GitHub.com and commit to `main`.
- **Team name & colors:** Edit [`src/data/config.json`](src/data/config.json) to customize `title`, `shortName`, `subtitle`, `accentColor`, and `themeColor`.
- **Tip:** You can also use **Coach Mode** inside the live app to add/edit entries in a form, then click **Download `glossary.json`** or **Download `plays.json`** and replace the file in `src/data/`.

---

## 3. Add Play Diagram Images
1. Export or save your play diagram image (`.png`, `.jpg`, `.webp`, or `.svg`) into `public/diagrams/` (for example: `public/diagrams/endzone-side-stack.png`).
2. In `src/data/plays.json`, set that play's `diagramUrl` to the relative path without a leading slash:
   ```json
   "diagramUrl": "diagrams/endzone-side-stack.png"
   ```
3. Commit and push to `main`. Leave `"diagramUrl": ""` to display the built-in field formation schematic.

---

## Local Development
```bash
npm install
npm run dev
npm run build
npm run preview
```
