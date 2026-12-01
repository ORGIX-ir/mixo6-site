# MiXO 6 — personal gaming hub

A multi-stage, full-viewport gaming profile for GitHub Pages.

## Files
- `index.html` — all page sections and semantic UI
- `styles.css` — responsive visual system, motion, and layout
- `script.js` — stage navigation, game selectors, music embeds, rating, and 3D motherboard

## 3D hardware scene
The PC CORE scene is built procedurally with Three.js, loaded from jsDelivr at runtime. It includes a layered PCB, CPU socket, VRM heatsinks, four DDR5 DIMMs, NVMe module, chipset, PCIe slot, sleeved power cables, moving circuit-light packets, and a triple-fan RTX 4070 Ti-style card. The three GPU fan rotors spin continuously. Hover or tap components to update the inspector; drag with a mouse to orbit the board.

If WebGL or the Three.js CDN is unavailable, the original interactive SVG motherboard remains as a fallback. No build step is required.

## Publish on GitHub Pages
1. Put `index.html`, `styles.css`, `script.js`, and this README in the repository root.
2. In **Settings → Pages**, choose **Deploy from a branch**, `main`, and `/(root)`.
3. Open the published URL.

## Notes
- The full-screen sections advance one viewport per wheel gesture, swipe, or keyboard navigation.
- The optional callsign and rating are saved only in the visitor's browser (`localStorage`); no server receives them.
- Music playback is provided by the music platforms' own embedded players. Account, region, and preview rules belong to those providers.
- Game artwork and the music embeds are loaded from third-party services.
- The motherboard shown is a visual composition based on the supplied component specs, not a claim about a specific motherboard model.
