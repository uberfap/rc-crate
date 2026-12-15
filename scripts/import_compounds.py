#!/usr/bin/env python3
"""Read-only, fail-closed Compounds -> RC Crate identity review/export.

Run from RC Crate: python scripts/import_compounds.py PATH_TO_COMPOUNDS
Add --verification PATH_TO_VERIFY_REPORT only after running the pinned source verifier.
No online requests, no changes to game IDs, odds, inventory or rendering.
"""
import argparse
import csv
import json
import re
import subprocess
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

SOURCE_REVISION = "8e8d360462ba7051139b710493ae9cec3b10cc78"
ROOT = Path(__file__).resolve().parents[1]
KEY = re.compile(r"[A-Z]{14}-[A-Z]{10}-[A-Z]")
CID = re.compile(r"[1-9][0-9]*")
FORMULA = re.compile(r"(?:[A-Z][a-z]?[0-9]*)+")


def name_key(name):
    # No punctuation stripping, no fuzzy matching, no inferred synonyms.
    return unicodedata.normalize("NFC", name.strip()).casefold().translate(
        str.maketrans({"α": "alpha", "β": "beta", "δ": "delta"})
    )


def read_pipe(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader((line for line in stream if line.strip()
                                   and not line.lstrip().startswith("#")), delimiter="|"))


def grouped(rows, field="name"):
    result = defaultdict(list)
    for row in rows:
        result[name_key(row[field])].append(row)
    return result


def card_rows():
    # The canonical catalogue is exported by JS, not reimplemented in Python.
    raw = subprocess.check_output(
        ["node", "--input-type=module", "-e",
         "import { CATALOG } from './src/core/catalog.js'; console.log(JSON.stringify(CATALOG));"],
        cwd=ROOT, text=True, encoding="utf-8",
    )
    return json.loads(raw)


def prepare(cards, compounds, identities, flagged, verification):
    catalogue = grouped(compounds)
    identity = grouped(identities)
    reports = grouped(verification)
    reviewed = {name_key(r["catalogue_name"]) for r in flagged}
    cids = Counter(r["pubchem_cid"].strip() for r in identities if r["pubchem_cid"].strip())
    keys = Counter(r["inchi_key"].strip() for r in identities if r["inchi_key"].strip())
    cards_by_name = Counter(name_key(c["name"]) for c in cards)
    audit, accepted = [], []
    for card in cards:
        name = card["name"]
        k = name_key(name)
        entry = {"id": card["id"], "name": name}
        comp, ident, report = catalogue[k], identity[k], reports[k]
        if cards_by_name[k] != 1 or len(comp) > 1 or len(ident) > 1:
            status = "ambiguous"
        elif not comp:
            status = "unmatched"
        elif not ident:
            status = "missing_identity"
        elif k in reviewed:
            status = "identity_review"
        else:
            c, i = comp[0], ident[0]
            cid, inchi = i["pubchem_cid"].strip(), i["inchi_key"].strip()
            formula = c["formula"].strip()
            entry["sourceName"] = c["name"]
            if not CID.fullmatch(cid) or not KEY.fullmatch(inchi):
                status = "invalid_identity"
            elif cids[cid] != 1 or keys[inchi] != 1:
                status = "ambiguous_identity"
            elif not FORMULA.fullmatch(formula):
                status = "formula_review"
            elif not report:
                status = "candidate"
            elif len(report) != 1:
                status = "ambiguous_verification"
            else:
                r = report[0]
                # Stricter than the source verifier: no salt/hydrate tolerance here.
                if (r.get("status") == "MATCH" and r.get("name_confirmed") == "yes"
                    and r.get("pubchem_cid") == cid
                    and r.get("expected_inchikey") == inchi == r.get("pubchem_inchikey")
                    and r.get("csv_formula") == formula == r.get("pubchem_formula")):
                    status = "verified"
                    accepted.append({"id": card["id"], "name": name, "sourceName": c["name"],
                                     "formula": formula, "pubchemCid": cid, "inchiKey": inchi})
                else:
                    status = "verification_review"
        audit.append({**entry, "status": status})
    return {"sourceRevision": SOURCE_REVISION, "counts": dict(sorted(Counter(
        a["status"] for a in audit).items())), "audit": audit, "verified": accepted}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("compounds", type=Path)
    parser.add_argument("--verification", type=Path)
    parser.add_argument("--output", type=Path, default=Path("compounds-reference-review.json"))
    args = parser.parse_args()
    source = args.compounds.resolve()
    revision = subprocess.check_output(["git", "-C", str(source), "rev-parse", "HEAD"],
                                       text=True).strip()
    if revision != SOURCE_REVISION:
        parser.error("Expected pinned Compounds revision " + SOURCE_REVISION)
    dirty = subprocess.check_output(["git", "-C", str(source), "status", "--porcelain",
                                     "--untracked-files=no", "--", "data/catalogue",
                                     "data/review/identity_review.csv", "scripts/verify.py",
                                     "scripts/generate.py"], text=True).strip()
    if dirty:
        parser.error("Compounds reference inputs have uncommitted changes")
    result = prepare(card_rows(), read_pipe(source / "data/catalogue/compounds.csv"),
                     read_pipe(source / "data/catalogue/identities.csv"),
                     read_pipe(source / "data/review/identity_review.csv"),
                     read_pipe(args.verification) if args.verification else [])
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(result["counts"], indent=2))
    print("Verified metadata rows:", len(result["verified"]))
    print("Review output:", args.output)


if __name__ == "__main__":
    main()
