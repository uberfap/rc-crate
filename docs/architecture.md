# Architecture

## Build and runtime

`src/index.html` holds the application shell. `src/styles.css` contains the responsive layout and reel styles. `src/game.js` contains the catalog, procedural SVG artwork, rendering, randomness, animation, optional Web Audio and persistence. The build script inserts the stylesheet and script into the shell to generate `dist/index.html`. There is no bundler or runtime dependency.

The runtime assigns each card a stable positional ID from the catalog order. It builds rarity bins, chooses a weighted bin, then selects a uniform card within it. The selected card is fixed before animation starts; skip and reduced motion settle that same result. Preview and actual draw use the same reveal mechanism, but only real draws add a copy.

## Persistence contract

The `rc02-464-v4` localStorage key stores `{v, tiers, copies}`. The arrays are serialized as positional strings; **never reorder existing catalog entries without a migration**. The app can import the previous v3 save, applying the intended rarity updates. New installations start with an empty collection. No telemetry or account system is present. The optional embedded host adapter is retained for compatibility; the GitHub version runs standalone.

The standalone application stores data in the browser's origin. Clearing browser storage removes progress. The embedded host and standalone origin maintain independent saves. Do not commit actual player saves, private workspace links or tokens.

## Verification boundaries

The deterministic tests use a simulated clock and a DOM stub. Chromium checks actual animation and responsive layout, but does not judge audible quality. In-memory tests cannot establish origin persistence; the browser suite can optionally test a localhost origin as described in the deployment notes.

## Shared catalog and Alfred renderer

The browser and server now use `src/core/catalog.js` for card IDs, default tiers, and the draw function. The browser build inlines it, preserving the original positional save format. `src/alfred/engine.ts` wraps the core using server-side cryptographic randomness and `src/alfred/spin-animation.ts` adapts Alfred's actual Sharp renderer. See [integration notes](alfred-integration.md).
