# Compounds reference integration

Source: [uberfap/compounds](https://github.com/uberfap/compounds/tree/8e8d360462ba7051139b710493ae9cec3b10cc78), pinned revision `8e8d360462ba7051139b710493ae9cec3b10cc78`. It is a separate MIT-licensed catalogue. Its source verifier and review files distinguish exact identity matches from formula-only, ambiguous or incomplete results.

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
