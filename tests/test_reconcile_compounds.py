import sys
import tempfile
import csv
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from reconcile_compounds import reconcile, spelling_key, read_csv

class ReconciliationTests(unittest.TestCase):
    def setUp(self):
        self.cards = [{"id": 1, "name": "Alias"}]
        self.compounds = [{"name": "Reference", "aliases": ""}]
        self.identities = [{"name": "Reference", "pubchem_cid": "123", "inchi_key": "KEY", "aliases": ""}]
        self.aliases = []
        self.flagged = []
        self.synonyms = [{"name": "Reference", "pubchem_cid": "123", "inchi_key": "KEY",
                          "status": "ok", "candidates_json": '["Alias"]'}]
        self.review = []
    def result(self):
        return reconcile(self.cards, self.compounds, self.identities, self.aliases,
                         self.flagged, self.synonyms, self.review)
    def test_normalization_preserves_locants(self):
        self.assertEqual(spelling_key("Example–α"), spelling_key("Example-alpha"))
        self.assertNotEqual(spelling_key("2-Example"), spelling_key("3-Example"))
        self.assertNotEqual(spelling_key("Example+"), spelling_key("Example"))
    def test_linked_synonym_is_review_only(self):
        self.assertEqual(self.result()["counts"], {"alias_lead": 1})
        self.assertEqual(self.result()["verifiedImports"], 0)
    def test_mismatched_cid(self):
        self.synonyms[0]["pubchem_cid"] = "321"
        self.assertEqual(self.result()["counts"], {"unmatched": 1})
    def test_mismatched_key(self):
        self.synonyms[0]["inchi_key"] = "OTHER"
        self.assertEqual(self.result()["counts"], {"unmatched": 1})
    def test_duplicate_card_mapping(self):
        self.cards.append({"id": 2, "name": "Reference"})
        self.assertEqual(self.result()["counts"], {"card_collision": 2})
    def test_cross_identity_conflict(self):
        self.compounds.append({"name": "Alias", "aliases": ""})
        self.assertEqual(self.result()["counts"], {"ambiguous": 1})
    def test_flagged_identity(self):
        self.flagged.append({"catalogue_name": "Reference"})
        self.assertEqual(self.result()["counts"], {"identity_review": 1})
    def test_review_candidates_not_promoted(self):
        self.synonyms = []
        self.review = [{"catalogue_name": "Reference", "pubchem_cid": "123",
                        "additional_candidates": "Alias"}]
        self.assertEqual(self.result()["counts"], {"alias_lead": 1})
    def test_large_cached_synonym_field(self):
        previous = csv.field_size_limit()
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'large.csv'
            path.write_text('name,detail\nExample,' + 'x' * 200000 + '\n', encoding='utf-8')
            self.assertEqual(len(read_csv(path)[0]['detail']), 200000)
        self.assertEqual(csv.field_size_limit(), previous)
    def test_exact_and_normalized_separate(self):
        self.cards = [{"id": 2, "name": "Reference"}]
        self.assertEqual(self.result()["counts"], {"exact_name": 1})
        self.cards = [{"id": 2, "name": "Refer-ence"}]
        self.assertEqual(self.result()["counts"], {"normalized_name": 1})

if __name__ == "__main__":
    unittest.main()
