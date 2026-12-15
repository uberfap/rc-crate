import sys
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from import_compounds import prepare

class ImportTests(unittest.TestCase):
    def setUp(self):
        self.cards = [{"id": 27, "name": "α-Example"}, {"id": 89, "name": "Other"}]
        self.compounds = [{"name": "alpha-Example", "formula": "C2H6O"}]
        self.identities = [{"name": "alpha-Example", "pubchem_cid": "123",
                            "inchi_key": "ABCDEFGHIJKLMN-ABCDEFGHIJ-A"}]
        self.report = {"name": "alpha-Example", "status": "MATCH", "name_confirmed": "yes",
                       "pubchem_cid": "123", "expected_inchikey": "ABCDEFGHIJKLMN-ABCDEFGHIJ-A",
                       "pubchem_inchikey": "ABCDEFGHIJKLMN-ABCDEFGHIJ-A",
                       "csv_formula": "C2H6O", "pubchem_formula": "C2H6O"}
    def run_import(self, report=(), flagged=()):
        return prepare(self.cards, self.compounds, self.identities, flagged, report)
    def test_candidate_not_verified_without_report(self):
        result = self.run_import()
        self.assertEqual(result["counts"], {"candidate": 1, "unmatched": 1})
        self.assertEqual(result["verified"], [])
    def test_verified_row_preserves_card_id(self):
        result = self.run_import([self.report])
        self.assertEqual(result["verified"][0]["id"], 27)
        self.assertEqual(result["verified"][0]["formula"], "C2H6O")
    def test_report_mismatches_fail_closed(self):
        for key, value in [("status", "NAME NOT CONFIRMED"), ("name_confirmed", "no"),
                           ("pubchem_cid", "321"), ("pubchem_inchikey", "wrong"),
                           ("pubchem_formula", "C2H8O2"), ("csv_formula", "C2H4O")]:
            with self.subTest(key=key):
                self.assertEqual(self.run_import([{**self.report, key: value}])["verified"], [])
    def test_review_flag_beats_match(self):
        self.assertEqual(self.run_import([self.report], [{"catalogue_name": "α-Example"}])["counts"],
                         {"identity_review": 1, "unmatched": 1})
    def test_duplicate_identity_fails_closed(self):
        self.identities.append({**self.identities[0], "name": "Unrelated"})
        self.assertEqual(self.run_import([self.report])["verified"], [])
    def test_no_fuzzy_match(self):
        self.cards[0]["name"] = "alphaExample"
        self.assertEqual(self.run_import([self.report])["verified"], [])

if __name__ == "__main__":
    unittest.main()
