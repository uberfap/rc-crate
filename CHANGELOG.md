# Changelog

## Unreleased

- Add a local playable test harness with persistent SQLite collections, the validated economy and Alfred-rendered single openings.

- Adopt RC Crate as the display name; retain the existing repository URL, save keys and database collection identifiers. Discord command remains `/case`.

- Rebalance to 500 RT per day and 50 RT per individual opening; registration includes the first day's allowance. No batch openings.

- Implement isolated Research Token economy, atomic persistent collections and bounded interaction receipts; test concurrency and DocumentDB compatibility.

- Add an interactive offline preview gallery and local all-card visualizer using actual Alfred-rendered attachments.

- Import and adapt Alfred's actual AGPL-licensed renderer, preserving the upstream animation.
- Share a stable-ID catalog and draw function between browser and server, with parity checks for all 464 cards.
- Add server-side cryptographic random selection and real animated WebP regression tests.

## 0.2.0 — 2026-12-15

First repository-ready edition of Research Case Series 02 (now RC Crate).

- Preserve the 464-card catalog, 12 sets, five rarity tiers and 11.21-second reel.
- Preserve previews, skip, synthesized audio, search, collection filters and save migration.
- Separate HTML, CSS and JavaScript with a reproducible standalone build.
- Start new installations with an empty inventory rather than the prototype checkpoint.
- Publish under GNU AGPL v3 with explicit attribution to Alfred and Xenorio.
