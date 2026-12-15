# Compounds reference integration

Source: [uberfap/compounds](https://github.com/uberfap/compounds/tree/8e8d360462ba7051139b710493ae9cec3b10cc78), pinned revision `8e8d360462ba7051139b710493ae9cec3b10cc78`. Its original code is MIT-licensed; third-party catalogue data retains its own terms. In particular, Compounds credits PsychonautWiki-derived data under CC BY-SA 4.0. Preserve these source credits and assess redistribution terms before publishing a curated snapshot. Its source verifier and review files distinguish exact identity matches from formula-only, ambiguous or incomplete results.

The first-pass exact-name join found 282 candidates, 181 unmatched cards and one card with an outstanding identity-review flag, before the additional duplicate-identity and formula checks. No unverified data is displayed or imported into the game. Existing card IDs, sets and rarity are authoritative and remain unchanged.

## Reproduce the review

From RC Crate:

```powershell
git clone https://github.com/uberfap/compounds.git ../compounds-reference
git -C ../compounds-reference checkout 8e8d360462ba7051139b710493ae9cec3b10cc78
python scripts/import_compounds.py ../compounds-reference
```

The audit workflow runs the same join and publishes its JSON output. Candidate means only a proposed name-to-record association, not a verified identity. No fuzzy matching or automatic alias expansion is performed.

For verified exports, run the source project's verifier from its pinned checkout (`python scripts/verify.py`), then:

```powershell
python scripts/import_compounds.py ../compounds-reference --verification ../compounds-reference/data/review/verify_report.csv
```

The exporter requires a unique source identity, a matching CID and full InChIKey, an explicitly confirmed name, exact formula equality in both sources, and no outstanding identity-review flag. Report evidence is supplied by the source verifier; it is not independently authenticated by this importer. Review any generated output before using it. Missing or uncertain records are left blank. A curated reference snapshot and UI integration are separate future changes; the approved card design remains untouched.

Do not reuse unverified cached SMILES or invent spectra. A future structure importer must also validate the structure against the full identity key.

## Source evidence review queue

Run `python scripts/review_compounds_evidence.py ../compounds-reference`. CI publishes the resulting JSON alongside the existing importer audit. The queue checks explicit sourced aliases from Compounds, flags conflicting owners and existing card collisions, and identifies entries with known cached-structure discrepancies. The output includes SHA-256 hashes of the pinned inputs and optional verification report. It is a maintainer review aid, not a game data export: alias leads are never promoted to verified matches. No pharmacology or usage fields are copied. Source notes remain in Compounds. The current review flags are not an exhaustive fresh structure audit. This builds on the original Compounds research rather than replacing it.

RC Crate's opening animation remains directly adapted from Xenorio and the Alfred contributors' [original renderer](https://github.com/ResearchCommunity/Alfred/blob/e3c2cb3126818e5295705ba2288be0bb73f77acb/src/features/chastity/spin-animation.ts). Many thanks for their work; see NOTICE.md for attribution and AGPL terms.

## Expanded reconciliation

Run `python scripts/reconcile_compounds.py ../compounds-reference`. The output separates exact names, spelling-normalized names, alias leads, identity review, ambiguous records, duplicate card mappings and unmatched entries. It indexes curated aliases, name-review leads and cached PubChem synonym records only when their CID and full identity key agree with the source mapping. The initial wider scan found additional leads beyond the first exact-name audit. All are review candidates, not verified exports; no original card IDs or metadata are modified. A separate verified report remains required. Thanks to Xenorio and Alfred contributors for the original animation code; attribution remains in NOTICE.md.
