# RC Crate contributor instructions

## Upstream credit (required)

Always acknowledge Xenorio and the Alfred contributors when introducing RC Crate's Discord integration or describing changes to its Alfred-derived animation. The renderer is directly adapted from Alfred, not independently recreated. Link the original pinned source (`ResearchCommunity/Alfred`, `e3c2cb3126818e5295705ba2288be0bb73f77acb`, `src/features/chastity/spin-animation.ts`) and retain original copyright, provenance and AGPL notices. Explicitly thank Xenorio for the original work in relevant PR descriptions, release notes, README and integration documentation. Distinguish RC Crate additions from upstream implementation. See NOTICE.md for authoritative attribution. Never imply endorsement.

## Engineering safeguards

Preserve stable card IDs, the approved reveal design, and the documented economy. Keep private test utilities out of upstream integration. Do not claim validation that has not run. Use focused commits and validate changes before merging.
