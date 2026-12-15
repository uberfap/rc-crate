# Alfred integration

## Upstream renderer

We use Alfred's original implementation, not a recreation: [upstream source at e3c2cb3](https://github.com/ResearchCommunity/Alfred/blob/e3c2cb3126818e5295705ba2288be0bb73f77acb/src/features/chastity/spin-animation.ts). Its original blob is recorded in NOTICE.md and preserved verbatim in Git history.

The renderer accepts the card selected by the engine before rendering. It generates a 640 × 190 animated WebP, uses 48 cards (winner at 41), 25 fps, the upstream quartic ease-out, the original off-center stop and marker, and retains the 60-second last-frame hold. Rare and Epic use Alfred's Rare celebration and 3-second glint; Legendary uses the original Legendary effects. Only the card data, long-label sizing, and extra Epic tier have been adapted.

The strip includes Alfred's cosmetic near-miss logic. It is not a record of actual openings. The server draw is independent and uses crypto.randomInt, first over 10,000 fixed tier buckets, then uniformly within the chosen tier. No betting, currency or redeemable prizes are implemented.

## Shared core

`src/core/catalog.js` records each of the 464 existing cards with an explicit stable numeric ID. The browser build inlines this module and the server imports it. Both use the same draw function and tier weights. The browser can still customize rarity locally; the server always uses fixed, validated defaults. Existing v3 and v4 saves are not renumbered.

```ts
import { DEFAULT_WHEEL, drawCase } from './src/alfred/engine.ts';
import { renderSpin } from './src/alfred/spin-animation.ts';

const result = drawCase();
// In production: persist this result exactly once before rendering.
const image = await renderSpin(DEFAULT_WHEEL, result);
```

## Next integration slice

1. Test the real renderer and inspect visual output and attachment sizes.
2. Build an isolated, idempotent collection repository using Alfred's Mongo-compatible DocumentDB patterns.
3. Add a Sapphire slash command and optional Zod feature configuration; acknowledge the interaction before slow I/O, persist first, and render second. Fall back to the same textual result on rendering or Discord delivery failure.
4. Test with a separate bot and guild, then submit an upstream PR for Xenorio's review.

Do not reuse Alfred's existing wallet or game state; this feature is independent. No production credentials are needed. Do not copy the prototype's local player state into a Discord inventory.

## Inspecting real animations

On Node 26, run `npm install --include=optional` and `npm run preview:alfred -- MDPV` (or `--all-tiers`). The output directory is `dist/alfred-previews/`. Open the WebP in a browser to see the actual animation. The command renders a known outcome, never awards a card, and has no Discord or database dependency.

CI runs the same renderer for all five tiers and publishes the opening, result image and measured metadata in the `alfred-animation-previews` artifact.
