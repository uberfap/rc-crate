# Research Case

**A free, chemistry-themed virtual collectible card game.**

[![CI](https://github.com/uberfap/research-case/actions/workflows/ci.yml/badge.svg)](https://github.com/uberfap/research-case/actions/workflows/ci.yml)
[![License: AGPL v3](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.2.0-8b5cf6.svg)](CHANGELOG.md)

Research Case brings the visual style of a case-opening reel to a digital collection of chemical identifiers. Open free virtual cases, discover cards from twelve sets, browse your collection, and preview procedural crystal artwork. No purchases, real-world prizes, or accounts are involved.

## Getting started

Requires Node.js 22 or later. No npm dependencies need to be installed.

```sh
git clone https://github.com/uberfap/research-case.git
cd research-case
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

## Credits and license

Special thanks to Xenorio and the [Alfred](https://github.com/ResearchCommunity/Alfred) contributors for the inspiration. Research Case is licensed under the [GNU Affero General Public License v3](LICENSE). See [NOTICE.md](NOTICE.md) for attribution and scope.

This is a fictional collection game, not a chemical database or medical resource. Card rarity does not describe chemical potency, safety, prevalence or value. References are external and have not been independently audited. No money or real-world substances are exchanged.
