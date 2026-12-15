import sys
import unittest
from pathlib import Path
from rdkit import Chem
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build_molecule_artwork import build

class MoleculeArtworkTests(unittest.TestCase):
    def setUp(self):
        self.cards = [{"id": 0, "name": "Example"}]
        self.compounds = [{"name": "Example", "formula": "C2H6O"}]
        self.identities = [{"name": "Example", "inchi_key": Chem.MolToInchiKey(Chem.MolFromSmiles("CCO"))}]
        self.cache = {"Example": "CCO"}
        self.flags = set()

    def result(self):
        return build(self.cards, self.compounds, self.identities, self.cache, self.flags)

    def test_exact_identity(self):
        result = self.result()
        self.assertEqual(result["counts"], {"source_consistent_preview": 1})
        self.assertTrue(result["icons"][0]["paths"])
        self.assertNotIn("smiles", result["icons"][0])

    def test_same_formula_different_identity(self):
        self.cache["Example"] = "COC"
        self.assertEqual(self.result()["counts"], {"identity_disagreement": 1})

    def test_formula_mismatch(self):
        self.compounds[0]["formula"] = "CH4"
        self.assertEqual(self.result()["counts"], {"formula_disagreement": 1})

    def test_multifragment(self):
        self.cache["Example"] = "CCO.O"
        self.assertEqual(self.result()["counts"], {"invalid_or_multifragment": 1})

    def test_source_flag(self):
        self.flags.add("example")
        self.assertFalse(self.result()["icons"])

    def test_missing_identity(self):
        self.identities = []
        self.assertFalse(self.result()["icons"])

if __name__ == "__main__":
    unittest.main()
