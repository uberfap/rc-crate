import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from review_compounds_evidence import review

class EvidenceReviewTests(unittest.TestCase):
    def setUp(self):
        self.cards = [{"id": 1, "name": "Alias"}, {"id": 2, "name": "Unknown"}]
        self.compounds = [{"name": "Reference", "formula": "C2H6O"}]
        self.identities = [{"name": "Reference", "pubchem_cid": "123",
                            "inchi_key": "ABCDEFGHIJKLMN-ABCDEFGHIJ-A", "aliases": "Alias"}]
        self.aliases = [{"name": "Reference", "alias": "Alias", "source_url": "https://example.org/ref",
                         "source_note": "Reviewed source lead"}]
        self.flagged = []
        self.structures = []
    def result(self):
        return review(self.cards, self.compounds, self.identities, self.flagged, self.aliases, self.structures)
    def row(self):
        return self.result()["queue"][0]
    def test_sourced_alias_is_only_a_lead(self):
        self.assertEqual(self.row()["aliasStatus"], "sourced_lead")
        self.assertEqual(self.row()["identityStatus"], "unmatched")
        self.assertNotIn("formula", self.row())
    def test_identity_conflict(self):
        self.identities.append({"name": "Other", "pubchem_cid": "321",
                                "inchi_key": "BCDEFGHIJKLMNO-ABCDEFGHIJ-A", "aliases": "Alias"})
        self.assertEqual(self.row()["aliasStatus"], "ambiguous")
    def test_existing_card_conflict(self):
        self.cards.append({"id": 3, "name": "Reference"})
        self.assertEqual(self.row()["aliasStatus"], "existing_card_conflict")
    def test_identity_review_blocks_lead(self):
        self.flagged.append({"catalogue_name": "Reference"})
        self.assertEqual(self.row()["aliasStatus"], "identity_review")
    def test_cached_structure_flag_visible(self):
        self.structures.append({"name": "Reference"})
        self.assertTrue(self.row()["cachedStructureReview"])
    def test_unsafe_reference_url_is_not_sourced(self):
        self.aliases[0]["source_url"] = "https://user:pass@example.org/"
        self.assertEqual(self.row()["aliasStatus"], "unsourced")
    def test_multiple_card_conflict(self):
        self.aliases.append({**self.aliases[0], "alias": "Unknown"})
        self.assertEqual(self.result()["aliasCounts"], {"multiple_card_conflict": 2})
    def test_empty_reference_leads(self):
        self.aliases = []
        self.assertEqual(self.row()["aliasStatus"], "unsourced")
        self.assertEqual(self.result()["queue"][1]["aliasStatus"], "no_lead")

if __name__ == "__main__":
    unittest.main()
