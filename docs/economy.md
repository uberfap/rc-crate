# Research Tokens and persistent collections

Default community rules (configurable in the native integration):

| Rule | Value |
|---|---:|
| Initial balance | 500 RT |
| Claimable daily allowance | 500 RT |
| Individual opening | 50 RT |
| Openings funded by each allowance | 10 |

The initial 500 RT counts as the allowance for the UTC day the player's account is first created, including when they first check their balance. Starting the next UTC day, one claim grants 500 RT. Each opening costs 50 RT and awards exactly one card. Unspent tokens carry over; unclaimed days do not accumulate. There are no batch openings and no separate free opening. Tokens have no real value, cannot be purchased or redeemed, and are not linked to Alfred's existing wallet. The standalone browser and visualizer still operate independently and do not award community cards.

## Atomicity and recovery

One document per guild/member in `research_case_players` contains the balance, sparse card-ID inventory, daily claim marker, version and bounded interaction receipts. The document is inserted or replaced with a version compare-and-swap, following Alfred's existing repository approach. There is no multi-document debit/award transaction to tear apart. The selected card is held fixed across CAS conflicts. After a successful write, rendering and delivery may fail without losing or duplicating the award.

Use the authenticated guild ID, member ID and Discord interaction snowflake; never accept them from an untrusted browser. A replay returns the original result, including its original balance snapshot, without any new debit. Snowflakes are accepted for 24 hours, with at most five minutes of future clock tolerance. Expired IDs are refused, not replayed. A maximum of 512 live receipts per player bounds document size: when full, the service refuses new mutations rather than evicting valid receipts. Keep clocks synchronized. If an update response is lost, retry the same interaction ID within the window. Receipt expiry is not a permanent event ledger; an old interaction cannot be resubmitted. Backups and any future permanent audit trail require explicit separate design.

Daily availability uses server UTC time. Out-of-order processing cannot move a daily marker backwards. Invalid stored schema versions fail closed. These rules replace an earlier unreleased prototype; no production player data exists. The older test-only schema with a free-opening marker is not a supported migration source. Card IDs remain stable across catalog changes; removals require a migration. No user-controlled rarity updates are permitted server-side.

## Tests

`npm run test:economy` exercises the service with an in-memory compare-and-swap store, including races, failed writes and ambiguous responses. `npm run test:economy:documentdb` requires `RC_TEST_DATABASE_URL` pointing to a dedicated test instance and uses a unique disposable database. CI uses the same DocumentDB image as Alfred's current development compose file. No production secrets are needed.

## Alfred adapter

The next slice is a native Sapphire command feature and Zod config, using the existing database container. Defer the interaction promptly, persist the award before calling `renderSpin`, and show the recorded result even if the image cannot be sent. A replay must not be presented as a fresh award. Never connect this module to the existing Alfred wallet or accept a local browser save as a server inventory.

Native config may override initial balance, daily allowance and opening cost with validated integers. Changes apply to new actions, never to recorded receipts or existing balances; the fixed default draw probabilities are unchanged. A queue admits acknowledged openings in FIFO order with bounded waiting; no award is settled until the request reaches the front. CAS and receipts remain authoritative.
