# MiXO 6 — Hamid's Hideout

A personal full-screen gaming room built with Three.js, HTML and CSS for GitHub Pages.

## Features
- Procedural 3D gaming room with a large day/night window, neon trims, desk, monitor, RGB PC, triple spinning GPU fans, speakers, headphones, microphone, controller and gaming chair.
- Clickable room objects open dedicated full-screen sections.
- Stage navigation by mouse wheel, swipe, keyboard arrows and the bottom navigation bar.
- PC Core hardware panel with the supplied RTX 4070 Ti / Intel Core i5-14600KF / 64 GB DDR5 specifications.
- Game vault with equal-sized Steam cover artwork.
- Sound Room with Apple Music, Spotify and SoundCloud embeds. Frazi Boi opens the artist catalogue because a verified direct track embed was not available.
- Optional visitor name and rating are saved locally in the visitor's browser only.
- Responsive layout, reduced-motion support and a fallback notice when WebGL is unavailable.

## Run locally
Use a local static server such as VS Code Live Server. ES modules and import maps may not work correctly when opening the page directly with a `file://` URL.

## Publish with GitHub Pages
1. Open the repository **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` workflow deploys the root files on every push to `main`.
4. Watch the **Actions** tab for the deployment. The published address will be `https://orgix-ir.github.io/mixo6-site/`.

## Validation
The `.github/workflows/validate.yml` workflow checks JavaScript syntax with Node.js and confirms the required site files exist.

## Notes
- Three.js is pinned to version 0.169.0 through jsDelivr.
- Music account, preview and regional playback restrictions are controlled by each music provider.
- Game artwork is loaded from Steam's public CDN.
- No tracking scripts or server-side data collection are included.
- The room is procedural 3D geometry, not a scan of a specific physical room or motherboard.
