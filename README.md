# RC Crate

Formerly Research Case. Built for the Research Community; the planned Discord command remains `/case`.

**A free, chemistry-themed virtual collectible card game.**

[![CI](https://github.com/uberfap/rc-crate/actions/workflows/ci.yml/badge.svg)](https://github.com/uberfap/rc-crate/actions/workflows/ci.yml)
[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.2.0-8b5cf6.svg)](CHANGELOG.md)

RC Crate brings the visual style of a case-opening reel to a digital collection of chemical identifiers. Open free virtual cases, discover cards from twelve sets, browse your collection, and preview procedural crystal artwork. No purchases, real-world prizes, or accounts are involved.

## Acknowledgments

**Special thanks to [Xenorio](https://github.com/xenorio) and the [Alfred contributors](https://github.com/ResearchCommunity/Alfred).** RC Crate's Discord opening animation is directly adapted from [Alfred's original `spin-animation.ts`](https://github.com/ResearchCommunity/Alfred/blob/e3c2cb3126818e5295705ba2288be0bb73f77acb/src/features/chastity/spin-animation.ts), not merely inspired by it. Thank you for creating such an excellent renderer and making it available as open-source software. RC Crate builds on that work while adding its own catalogue, collection system, virtual-token economy and reward presentation. Original attribution and AGPL licensing are preserved.

## Getting started

Requires Node.js 22 or later. No npm dependencies need to be installed.

```sh
git clone https://github.com/uberfap/rc-crate.git
cd rc-crate
npm run build
```

Open `dist/index.html` in a browser. For reliable origin-based storage during development, serve it locally using `python -m http.server 8000 --directory dist` and visit http://localhost:8000.

## Series 02

- 464 cards across 12 sets and five customizable rarity tiers.
- An animated 11.21-second reel, optional synthesized sound and skip control.
- Search, collection filters, local saves, reduced-motion support and keyboard-accessible controls.
- No runtime dependencies or backend.

## Rarity distribution

| Rarity | Cards | Per opening | Per card (default) |
| :-- | --: | --: | --: |
| Common | 104 | 45% | 0.4327% |
| Uncommon | 127 | 28% | 0.2205% |
| Rare | 150 | 19% | 0.1267% |
| Epic | 70 | 7% | 0.1000% |
| Legendary | 13 | 1% | 0.0769% |

A draw selects a rarity first, then uniformly selects a card from that tier. Previews never add copies. Changing a card's tier changes the per-card probabilities in the affected tiers, not the fixed tier weights.

## Development

```sh
npm test
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
npm run test:browser
```

The deterministic suite verifies every card, all probability buckets, aliases, migration, timing, preview isolation, skip and double-click protection. The Chromium suite checks rendering, animation, audio calls and optionally persistence on a real HTTP origin. CI also produces a gameplay screenshot as an artifact.

```text
src/       HTML shell, stylesheet, game and catalog
scripts/   Standalone HTML builder
tests/     Deterministic and Chromium regression tests
docs/      Architecture and deployment notes
dist/      Generated standalone file (not tracked)
```

See [architecture](docs/architecture.md), [deployment](docs/deployment.md) and [contributing](CONTRIBUTING.md). GitHub Pages deployment is available after configuring Pages to use GitHub Actions.

## Alfred-compatible renderer

RC Crate now contains the actual [Alfred case-opening renderer](https://github.com/ResearchCommunity/Alfred/blob/e3c2cb3126818e5295705ba2288be0bb73f77acb/src/features/chastity/spin-animation.ts), adapted for the shared Series 02 catalog. It generates 640 × 190 animated WebP attachments using Sharp, with the upstream five-second roll, celebration and glint. The browser remains dependency-free and retains its current interactive animation. The server renderer is an optional development path and is not yet a deployed Discord feature.

```sh
# Node 26, matching Alfred
npm install --include=optional
npm run test:alfred
npm run preview:alfred -- MDPV  # generate one specific preview (no inventory changes)
```

See [Alfred integration notes](docs/alfred-integration.md) for the adapter and provenance. The filler strip is decorative, including Alfred's original cosmetic near-miss placement; it is not a sequence of real draws and cannot change an awarded card.

### Interactive animation visualizer

Open the **alfred-visualizer** artifact from a successful [CI run](https://github.com/uberfap/rc-crate/actions/workflows/ci.yml) and extract `index.html`. The self-contained HTML plays the actual rendered WebPs for six curated cards, including MDPV, offline; no install or server is required.

For any of the 464 cards, use the local live renderer:

```sh
npm install --include=optional
npm run visualizer
```

Open http://127.0.0.1:4173. Search by card, set or rarity, play/replay an opening, reveal the final frame, and save the actual attachment. The local server binds only to loopback and allows one preview render at a time. This is a development tool; it does not draw or award cards.

To build the offline gallery yourself: `npm run visualizer:build`.

## Community economy (backend)

The Alfred-compatible backend implements free, non-redeemable Research Tokens: 500 starting RT (the first day's allowance), 500 RT claimable each subsequent UTC day and 50 RT per individual opening. Unspent tokens carry over. No batch openings or separate free opening. Token debits and card awards are atomic; interaction receipts prevent duplicate awards during retries. See [economy design and tests](docs/economy.md). This backend is not yet enabled in Discord; the standalone preview tools do not change community inventories.

### Local playable test

Requires Node 26. Run `npm install --include=optional` and `npm run play`, then open http://127.0.0.1:4174. This uses the shared economy and actual Alfred renderer, with a persistent SQLite save in the ignored `.rc-local/` directory. No Discord account or database server is necessary. It is a single-player loopback-only testing harness, not a deployable multiplayer service. Daily allowance and card awards follow the same backend rules as the future Discord adapter.

## Credits and license

The Discord renderer is derived directly from Alfred's code, with gratitude to Xenorio and its contributors. RC Crate is licensed under the [GNU Affero General Public License v3](LICENSE). See [NOTICE.md](NOTICE.md) for attribution and scope.

This is a fictional collection game, not a chemical database or medical resource. Card rarity does not describe chemical potency, safety, prevalence or value. References are external and have not been independently audited. No money or real-world substances are exchanged.
