# Molecular artwork prototype

Thanks to Xenorio for suggesting molecular icons in the spin animation and to Xenorio and Alfred contributors for the actual original spin renderer (ResearchCommunity/Alfred, e3c2cb3126818e5295705ba2288be0bb73f77acb, src/features/chastity/spin-animation.ts). The original AGPL notices, animation mechanics, timing, outcome selection and economy remain intact.

The optional preview uses vector paths generated from Compounds' pinned cached structures with RDKit. Exact canonical names, unique full InChIKeys, exact formula agreement, single-fragment structure and existing source review flags are checked. Internal agreement is not independent identity verification. Alias candidates are intentionally excluded from this prototype. Compounds' code is MIT; third-party catalogue data retains its own terms (including PsychonautWiki CC BY-SA 4.0). See the pinned Compounds README and RC Crate NOTICE.md; preserve those credits and assess data redistribution terms before publishing production assets. Artwork output is a source-consistent preview, not production reference data.

Run from RC Crate with Node 26 and Python 3.12:

    pip install rdkit==2025.9.4
    npm install --include=optional
    python scripts/build_molecule_artwork.py ../compounds
    RC_MOLECULE_ARTWORK=molecule-artwork.json npm run preview:alfred -- Caffeine

PowerShell: set $env:RC_MOLECULE_ARTWORK = 'molecule-artwork.json' before running the preview. No wallet or inventory changes. Generated output is not loaded by the production Discord command. With no manifest, the original text-only reel and reveal remain unchanged. The SVG paths are data-only, no user-supplied SVG, styles, links or external requests. CI exports the actual WebP and PNG for inspection. Production activation requires independent identity checks, licensing review and an actual Discord playtest.

Source: https://github.com/uberfap/compounds/tree/8e8d360462ba7051139b710493ae9cec3b10cc78

## Catalogue-wide render check

`node scripts/preview-molecule-catalogue.ts` uses the real reward renderer for every stable card ID (including text fallbacks), checks PNG dimensions, and exports a family contact sheet and coverage report. This does not open a crate or change a player's inventory.

## Live visualizer, offline comparison and local game

With the generated manifest, set `RC_MOLECULE_ARTWORK=molecule-artwork.json` (PowerShell: `$env:RC_MOLECULE_ARTWORK = 'molecule-artwork.json'`) and run `npm run visualizer`. Browse all 464 cards, filter available/missing artwork, switch original and molecular styles, play actual WebP previews and save the result. `npm run visualizer:build` creates an offline comparison gallery with representative cards from every family. `npm run play` optionally uses the same manifest in the local test game. No changes to the production Discord command. With no environment variable, the original visualizer and local game remain unchanged.

## Family symbol reel

Twelve original abstract geometric symbols provide a consistent central icon for every card, without requiring any external assets or molecular manifest. This is the default in the visualizer, with original and molecular reel styles available for comparison. A loaded molecular manifest is used for the final reveal in symbol mode. Production Discord defaults remain unchanged. Thanks to Xenorio for the original Alfred renderer and the icon suggestion.
