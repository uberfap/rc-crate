#!/usr/bin/env python3
"""Offline molecular artwork prototype, not an independently verified data export.

Uses Compounds' pinned cache and exact canonical names only. Full InChIKey and
formula checks must agree; flagged structures and non-single molecules are excluded.
The output contains bounded drawing coordinates, not SMILES or arbitrary SVG.
"""
import argparse
import csv
import hashlib
import json
import re
import subprocess
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path
from rdkit import Chem, rdBase
from rdkit.Chem import AllChem, rdMolDescriptors
from rdkit.Chem.Draw import rdMolDraw2D
from import_compounds import SOURCE_REVISION, card_rows, grouped, name_key, read_pipe, KEY

PATH = re.compile(r"[MmLlHhVvCcSsQqTtAaZz0-9.,+\-\s]+")
SVG = "{http://www.w3.org/2000/svg}"


def draw_paths(mol):
    AllChem.Compute2DCoords(mol)
    drawer = rdMolDraw2D.MolDraw2DSVG(240, 160)
    options = drawer.drawOptions()
    options.clearBackground = False
    options.bondLineWidth = 2.8
    options.padding = 0.10
    options.useBWAtomPalette()
    drawer.DrawMolecule(mol)
    drawer.FinishDrawing()
    root = ET.fromstring(drawer.GetDrawingText())
    paths = []
    for element in root:
        if element.tag != SVG + "path":
            raise ValueError("Unsupported SVG drawing primitive")
        d = element.get("d", "").strip()
        if not PATH.fullmatch(d) or len(d) > 24000:
            raise ValueError("Unsupported path coordinates")
        style = dict(s.split(":", 1) for s in element.get("style", "").split(";") if ":" in s)
        fill = element.get("fill", style.get("fill", "none"))
        stroke = style.get("stroke", element.get("stroke", "none"))
        if fill not in ("none", "#000000") or stroke not in ("none", "#000000"):
            raise ValueError("Unexpected drawing color")
        width = float(style.get("stroke-width", "0").removesuffix("px")) if stroke != "none" else 0
        if not 0 <= width <= 12 or (fill == "none" and width == 0):
            raise ValueError("Unsupported path style")
        paths.append({"d": d, "filled": fill != "none", "strokeWidth": width})
    if not paths or len(paths) > 600:
        raise ValueError("Unsupported path count")
    return paths


def build(cards, compounds, identities, cache, flags):
    catalogue = grouped(compounds)
    identity = grouped(identities)
    cached = {}
    for name, smiles in cache.items():
        cached.setdefault(name_key(name), []).append(smiles)
    names = Counter(name_key(c["name"]) for c in cards)
    keys = Counter(r["inchi_key"] for r in identities if r["inchi_key"])
    counts, icons, review = Counter(), [], []
    for card in cards:
        name = card["name"]
        k = name_key(name)
        c, i, s = catalogue[k], identity[k], cached.get(k, [])
        status = "not_exact_or_missing"
        if k in flags:
            status = "source_review_flag"
        elif names[k] == len(c) == len(i) == len(s) == 1:
            formula, key = c[0]["formula"].strip(), i[0]["inchi_key"].strip()
            if not KEY.fullmatch(key) or keys[key] != 1:
                status = "identity_unavailable_or_nonunique"
            elif not isinstance(s[0], str) or not s[0]:
                status = "no_cached_structure"
            else:
                mol = Chem.MolFromSmiles(s[0])
                if mol is None or len(Chem.GetMolFrags(mol)) != 1:
                    status = "invalid_or_multifragment"
                elif rdMolDescriptors.CalcMolFormula(mol) != formula:
                    status = "formula_disagreement"
                elif Chem.MolToInchiKey(mol) != key:
                    status = "identity_disagreement"
                else:
                    try:
                        paths = draw_paths(mol)
                    except (ValueError, RuntimeError, ET.ParseError):
                        status = "unsupported_drawing"
                    else:
                        icons.append({"id": card["id"], "name": name, "paths": paths})
                        status = "source_consistent_preview"
        counts[status] += 1
        review.append({"id": card["id"], "status": status})
    return {"schema": 1, "sourceRevision": SOURCE_REVISION, "rdkitVersion": rdBase.rdkitVersion,
            "status": "source-consistent preview only", "icons": icons,
            "counts": dict(sorted(counts.items())), "review": review}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("compounds", type=Path)
    parser.add_argument("--output", type=Path, default=Path("molecule-artwork.json"))
    args = parser.parse_args()
    source = args.compounds.resolve()
    rev = subprocess.check_output(["git", "-C", str(source), "rev-parse", "HEAD"], text=True).strip()
    if rev != SOURCE_REVISION:
        parser.error("Expected pinned Compounds revision " + SOURCE_REVISION)
    paths = ["data/catalogue/compounds.csv", "data/catalogue/identities.csv",
             "data/catalogue/smiles_cache.json", "data/review/identity_review.csv",
             "data/review/smiles_formula_audit.csv"]
    if subprocess.check_output(["git", "-C", str(source), "status", "--porcelain",
                                 "--untracked-files=no", "--", *paths], text=True).strip():
        parser.error("Reference inputs have uncommitted changes")
    compounds, identities = [read_pipe(source / p) for p in paths[:2]]
    cache = json.loads((source / paths[2]).read_text(encoding="utf-8-sig"))
    flags = {name_key(r["catalogue_name"]) for r in read_pipe(source / paths[3])}
    with (source / paths[4]).open(encoding="utf-8-sig", newline="") as stream:
        flags.update(name_key(r["name"]) for r in csv.DictReader(stream))
    result = build(card_rows(), compounds, identities, cache, flags)
    result["inputSha256"] = {p: hashlib.sha256((source / p).read_bytes()).hexdigest() for p in paths}
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps(result["counts"], indent=2))
    print("Source-consistent icons:", len(result["icons"]))


if __name__ == "__main__":
    main()
