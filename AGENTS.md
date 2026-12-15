# Engineering instructions

- Keep runtime dependency-free. Build from `src/` using `npm run build`; never edit generated `dist/` files.
- Keep catalog IDs stable, retain save migrations, and test changes to random selection, preview isolation, and skip behavior.
- Run `npm test` and the browser suite when possible; distinguish local checks from CI results and explain any skipped checks.
- Use small, coherent commits, document behavior changes, and update the changelog for releases.
- Preserve AGPL-3.0 licensing, source availability, and attribution to Xenorio and Alfred contributors. Do not commit private player state, tokens, private messages, or personal files.
- This is a free fictional collection game; do not introduce real-money betting, redeemable prizes or real-world substance transactions.
