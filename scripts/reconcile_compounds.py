#!/usr/bin/env python3
"""Offline catalogue reconciliation; candidates only, never verified imports."""
import argparse
import csv
import hashlib
import json
import re
import subprocess
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from import_compounds import SOURCE_REVISION, card_rows, grouped, name_key, read_pipe


def spelling_key(value):
    # A looser key is a review lead, not proof of identity. Preserve digits,
    # commas, parentheses, plus/minus notation and other structural qualifiers.
    value = unicodedata.normalize("NFKC", value).casefold().strip()
    value = value.translate(str.maketrans({"α": "alpha", "β": "beta", "δ": "delta",
                                        "′": "'", "’": "'"}))
    return re.sub(r"[\s\-\u2010-\u2015]", "", value)


def read_csv(path):
    previous = csv.field_size_limit(8 * 1024 * 1024)
    try:
        with path.open(encoding="utf-8-sig", newline="") as stream:
            return list(csv.DictReader(stream))
    finally:
        csv.field_size_limit(previous)


def reconcile(cards, compounds, identities, aliases, flagged, synonyms, name_review):
    catalogue = grouped(compounds)
    identity = grouped(identities)
    flagged_keys = {name_key(r["catalogue_name"]) for r in flagged}
    index = defaultdict(lambda: defaultdict(set))

    def add(alias, owner, evidence):
        if not alias or not alias.strip() or len(catalogue[owner]) != 1:
            return
        index[spelling_key(alias)][owner].add(evidence)

    def unique_identity(name):
        owner = name_key(name)
        rows = identity[owner]
        return rows[0] if len(rows) == 1 and len(catalogue[owner]) == 1 else None

    for row in compounds:
        owner = name_key(row["name"])
        add(row["name"], owner, "canonical")
        for alias in (row.get("aliases") or "").split(";"):
            add(alias, owner, "catalogue_alias")
    for row in identities:
        for alias in (row.get("aliases") or "").split(";"):
            add(alias, name_key(row["name"]), "identity_alias")
    for row in aliases:
        if row.get("source_url", "").startswith("https://") and row.get("source_note", "").strip():
            add(row["alias"], name_key(row["name"]), "sourced_alias")
    linked = 0
    for row in synonyms:
        ident = unique_identity(row["name"])
        if not ident or row["status"] != "ok" or not ident["pubchem_cid"]:
            continue
        if row["pubchem_cid"] != ident["pubchem_cid"] or row["inchi_key"] != ident["inchi_key"]:
            continue
        try:
            values = json.loads(row["candidates_json"])
        except (ValueError, TypeError):
            continue
        if not isinstance(values, list):
            continue
        linked += 1
        for value in values:
            if isinstance(value, str):
                add(value, name_key(row["name"]), "cid_key_linked_synonym")
    for row in name_review:
        ident = unique_identity(row["catalogue_name"])
        if not ident or not ident["pubchem_cid"] or row["pubchem_cid"] != ident["pubchem_cid"]:
            continue
        for field in ("preferred_list_name", "other_synonyms_to_keep", "additional_candidates"):
            for value in (row.get(field) or "").split(";"):
                add(value, name_key(row["catalogue_name"]), "name_review_lead")
    queue = []
    assigned = defaultdict(list)
    for card in cards:
        owners = index.get(spelling_key(card["name"]), {})
        direct = [owner for owner, kinds in owners.items() if "canonical" in kinds]
        row = {"id": card["id"], "name": card["name"], "set": card.get("set", "")}
        row["leads"] = [{"sourceName": catalogue[owner][0]["name"], "evidence": sorted(kinds),
                         "identityReview": owner in flagged_keys}
                        for owner, kinds in sorted(owners.items())]
        owner = None
        if len(owners) > 1:
            row["status"] = "ambiguous"
        elif not owners:
            row["status"] = "unmatched"
        else:
            owner = next(iter(owners))
            row["status"] = ("identity_review" if owner in flagged_keys else
                             "exact_name" if name_key(card["name"]) == owner and direct else
                             "normalized_name" if direct else "alias_lead")
            assigned[owner].append(row)
        queue.append(row)
    for rows in assigned.values():
        if len(rows) > 1:
            for row in rows:
                row["status"] = "card_collision"
    return {"sourceRevision": SOURCE_REVISION, "linkedSynonymRecords": linked,
            "counts": dict(sorted(Counter(r["status"] for r in queue).items())),
            "queue": queue, "verifiedImports": 0}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("compounds", type=Path)
    parser.add_argument("--output", type=Path, default=Path("compound-reconciliation.json"))
    args = parser.parse_args()
    root = args.compounds.resolve()
    rev = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
    if rev != SOURCE_REVISION:
        parser.error("Expected pinned Compounds revision " + SOURCE_REVISION)
    paths = ["data/catalogue/compounds.csv", "data/catalogue/identities.csv",
             "data/catalogue/aliases.csv", "data/review/identity_review.csv",
             "data/review/pubchem-synonym-review.csv", "data/review/compound-name-review.csv"]
    if subprocess.check_output(["git", "-C", str(root), "status", "--porcelain",
                                 "--untracked-files=no", "--", *paths], text=True).strip():
        parser.error("Reference inputs have uncommitted changes")
    result = reconcile(card_rows(), *[read_pipe(root / p) for p in paths[:4]],
                       *[read_csv(root / p) for p in paths[4:]])
    result["inputSha256"] = {p: hashlib.sha256((root / p).read_bytes()).hexdigest() for p in paths}
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in result.items() if k not in ("queue", "inputSha256")}, indent=2))


if __name__ == "__main__":
    main()
