#!/usr/bin/env python3
"""Build a maintainer-only review queue from Compounds' pinned source evidence.

This tool does not verify references online, promote aliases to confirmed matches,
or publish chemical metadata to the game. It emits only review decisions and
source provenance; the verified exporter remains the release gate.
"""
import argparse
import csv
import hashlib
import json
import subprocess
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit

from import_compounds import SOURCE_REVISION, card_rows, grouped, name_key, prepare, read_pipe


def source_url(value):
    try:
        parts = urlsplit(value)
        return parts.scheme == "https" and bool(parts.hostname) and not parts.username and not parts.password
    except ValueError:
        return False


def review(cards, compounds, identities, flagged, aliases, structure_flags, verification=()):
    baseline = prepare(cards, compounds, identities, flagged, verification)
    catalogue = grouped(compounds)
    identity = grouped(identities)
    review_flags = {name_key(r["catalogue_name"]) for r in flagged}
    structure_review = {name_key(r["name"]) for r in structure_flags}
    aliases_by_name = defaultdict(list)
    for row in aliases:
        # A reference lead is evidence to inspect, not independent confirmation.
        if row.get("alias") and row.get("name"):
            aliases_by_name[name_key(row["alias"])].append(row)
    declared_aliases = defaultdict(set)
    for row in identities:
        for alias in (row.get("aliases") or "").split(";"):
            if alias.strip():
                declared_aliases[name_key(alias)].add(name_key(row["name"]))
    used = defaultdict(set)
    for row in baseline["audit"]:
        if row.get("sourceName"):
            used[name_key(row["sourceName"])].add(row["id"])
    queue = []
    for row in baseline["audit"]:
        k = name_key(row["name"])
        exact = row.get("sourceName")
        record = {"id": row["id"], "name": row["name"], "identityStatus": row["status"]}
        if exact:
            record["sourceName"] = exact
            record["cachedStructureReview"] = name_key(exact) in structure_review
        if row["status"] == "unmatched":
            leads = aliases_by_name[k]
            owners = {name_key(a["name"]) for a in leads} | declared_aliases[k]
            if len(owners) > 1:
                record["aliasStatus"] = "ambiguous"
            elif not owners:
                record["aliasStatus"] = "no_lead"
            elif not leads:
                record["aliasStatus"] = "unsourced"
            else:
                owner = next(iter(owners))
                urls = sorted({a["source_url"] for a in leads
                               if source_url(a.get("source_url", "")) and a.get("source_note", "").strip()})
                if len(catalogue[owner]) != 1 or len(identity[owner]) != 1:
                    record["aliasStatus"] = "missing_or_ambiguous_source"
                elif owner in review_flags:
                    record["aliasStatus"] = "identity_review"
                elif used[owner]:
                    record["aliasStatus"] = "existing_card_conflict"
                elif not urls:
                    record["aliasStatus"] = "unsourced"
                else:
                    record["aliasStatus"] = "sourced_lead"
                    record["candidateSourceName"] = catalogue[owner][0]["name"]
                    # URL and source record only; do not copy source notes or pharmacology.
                    record["referenceUrls"] = urls
                    record["cachedStructureReview"] = owner in structure_review
        queue.append(record)
    # Several unmatched cards can point to the same source. Flag all, never choose one.
    candidates = Counter(name_key(r["candidateSourceName"]) for r in queue
                         if r.get("aliasStatus") == "sourced_lead")
    for row in queue:
        if row.get("aliasStatus") == "sourced_lead" and candidates[name_key(row["candidateSourceName"])] > 1:
            row["aliasStatus"] = "multiple_card_conflict"
    return {
        "sourceRevision": SOURCE_REVISION,
        "identityCounts": baseline["counts"],
        "aliasCounts": dict(sorted(Counter(r["aliasStatus"] for r in queue if "aliasStatus" in r).items())),
        "structureReviewCount": sum(bool(r.get("cachedStructureReview")) for r in queue),
        "queue": queue,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("compounds", type=Path)
    parser.add_argument("--verification", type=Path)
    parser.add_argument("--output", type=Path, default=Path("compounds-evidence-review.json"))
    args = parser.parse_args()
    root = args.compounds.resolve()
    rev = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
    if rev != SOURCE_REVISION:
        parser.error("Expected pinned Compounds revision " + SOURCE_REVISION)
    paths = ["data/catalogue/compounds.csv", "data/catalogue/identities.csv",
             "data/review/identity_review.csv", "data/catalogue/aliases.csv",
             "data/review/smiles_formula_audit.csv"]
    if subprocess.check_output(["git", "-C", str(root), "status", "--porcelain",
                                 "--untracked-files=no", "--", *paths], text=True).strip():
        parser.error("Reference input files have uncommitted changes")
    compounds, identities, flagged, aliases = [read_pipe(root / p) for p in paths[:4]]
    with (root / paths[4]).open(encoding="utf-8-sig", newline="") as stream:
        structure_flags = list(csv.DictReader(stream))
    report = read_pipe(args.verification) if args.verification else []
    result = review(card_rows(), compounds, identities, flagged, aliases, structure_flags, report)
    result["inputSha256"] = {p: hashlib.sha256((root / p).read_bytes()).hexdigest() for p in paths}
    if args.verification:
        result["verificationReportSha256"] = hashlib.sha256(args.verification.read_bytes()).hexdigest()
    args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({k: result[k] for k in ("identityCounts", "aliasCounts", "structureReviewCount")}, indent=2))


if __name__ == "__main__":
    main()
