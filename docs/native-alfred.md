# Native Alfred integration (staging)

**Special thanks to [Xenorio](https://github.com/xenorio) and the [Alfred contributors](https://github.com/ResearchCommunity/Alfred).** RC Crate's Discord opening animation is directly adapted from [Alfred's original `spin-animation.ts`](https://github.com/ResearchCommunity/Alfred/blob/e3c2cb3126818e5295705ba2288be0bb73f77acb/src/features/chastity/spin-animation.ts), not merely inspired by it. Thank you for creating such an excellent renderer and making it available as open-source software. RC Crate builds on that work while adding its own catalogue, collection system, virtual-token economy and reward presentation. Original attribution and AGPL licensing are preserved.


RC Crate is a feature of Alfred, not another Discord bot. Alfred is the existing bot; Albert the Dealer is the fictional RC Crate character. Albert appears in the embed author line. Discord messages are sent by Alfred, not a second bot. Commands are /case open, daily, balance, collection and odds. One open costs 50 RT; there are no batch openings. Public opening replies use the exact approved renderer and private balance, collection, odds and daily replies are ephemeral. Acknowledged opening requests are processed in a bounded FIFO queue, one at a time. Full or expired requests spend no tokens.

The staging script targets upstream e3c2cb3126818e5295705ba2288be0bb73f77acb and requires a clean checkout. It copies the validated engine, storage and renderer; it only adds TypeScript annotations to the shared catalog for Alfred's strict build. It adds an optional rcCrate channel configuration and lets Alfred's existing feature discovery find the Sapphire command. No upstream writes or live credentials.

The dedicated compatibility workflow runs Alfred's own check and build, including DocumentDB tests, and exports a patch. Passing this is a prerequisite, not proof of live Discord delivery. The next step is a separate test guild with a test bot, then a reviewed upstream PR. A fork or maintainer-created branch will be required; this repository cannot deploy the production bot.

Enable only in a test config:

```yaml
rcCrate:
    channelId: '000000000000000000'
```

Omit the section to disable. Existing wallet state and features are not modified. The new feature uses its own collection, `research_case_players`, and preserves stable catalog IDs. No production state is copied from the local game.

Public opening and reveal messages use Alfred's Components V2 container and media gallery, with the original 640 × 190 renderer. Legacy embeds are retained for private informational replies. Discord controls the exact displayed width; no image resampling or changes to the game rules are introduced.

The final reveal is dedicated static 640 × 190 collectible artwork, not the landed strip. It shows only the awarded card. The existing animated reel and its original celebration remain unchanged; the upstream final glint is retained as a fallback if artwork rendering fails. The local game and visualizer use the same presentation. Duplicate and new-card status remains in the message text, not the artwork.

## Private Discord playtest — 2026-12-15

The project owner reported a successful live opening and confirmed all five follow-up checks: correct remaining RT, previously collected cards retained, correct rarity probabilities, duplicate daily allowance denied, and balance and collection preserved across a bot restart. These are manual playtest results, not automated Discord end-to-end tests. The screenshot of the first opening also motivated the wide Components V2 layout and dedicated reward artwork. Further visual polish and a live multi-user concurrency check remain outstanding. No production Alfred deployment has taken place.

Reward artwork revision: each stable catalog ID determines its own abstract faceted illustration, with a consistent specimen-card layout and rarity scale. Artwork is decorative, not a molecular structure or a representation of actual material. It never uses the outcome RNG.

The subsequent editorial design replaces the shared crystal icon with twelve family-specific abstract illustrations, alternating text/art composition, independent family colors and authoritative catalog metadata. The generated imagery is decorative and does not purport to represent chemistry, effects or physical substances. The output remains 640 × 190 and the original reel remains unchanged.

## Dark analytical catalogue plates

Final art uses a charcoal reference-catalogue layout with family band, independent game rarity, actual catalogue number, family size, and a five-tier histogram of actual card counts within the family. Family art is abstract and explicitly labeled, not measured spectra or chemical structures. No unverified external chemistry data is embedded. The reel and economy are unchanged. The owner's separate Compounds catalogue is a possible future identity source, but exact identity and formula validation must precede import.

## Approved catalogue layout — remove right-side graphics only

Keep the dark catalogue plate, serif title, original rounded double frame, family banner, rarity label and marks, index and set-size fields. Remove the abstract art and rarity-count histogram. Extend the existing horizontal rules and footer across the available width; allow long names to use the extra space without increasing the maximum title size. The opening reel is unchanged.

## Collection browsing and admission gate

`/case collection` accepts optional `family`, `rarity`, `scope` (owned, missing, all) and `page`; the default remains owned. The result shows progress within the selection, total copies, stable catalogue numbers and missing markers. No wallet mutation beyond existing first-view initialization. The current FIFO queue supersedes the earlier rejection gate. Tests cover filtering, pagination, queue release, expiry, and independent wallets. These do not replace the live multi-user Discord test.

## Maintainer review changes

Thanks to Xenorio for reviewing the implementation and the original Alfred renderer. `rcCrate` now accepts optional `startingBalance` (500), `dailyAllowance` (500), `openingCost` (50), `maxQueuedOpenings` (32) and `queueWaitSeconds` (120). All values are validated by Zod. Defaults retain the agreed economy; existing balances and receipts are never retroactively changed. Settings are read from Alfred's config for each command; the bot's own configuration lifecycle determines when edits become effective. Rarity probabilities remain fixed as documented. Acknowledgment occurs before queue admission, and queue expiration occurs before settlement. Queueing serializes presentation within one process; durable compare-and-swap remains the cross-process race safeguard. The standalone save format is unchanged. The editable source catalogue uses named fields and rarity labels rather than positional integers; the legacy browser representation is derived from these fields. The obsolete Series 02 label is removed from native UI.
