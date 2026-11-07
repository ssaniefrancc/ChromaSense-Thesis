import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from seed_reference_ratings import generate_ratings


class SimulatedReferenceRatingTests(unittest.TestCase):
    def test_combined_mean_and_exactly_three_low_ratings(self):
        actual = [5, 5]
        for seed in range(15):
            ratings = generate_ratings(range(1, 53), actual, seed=seed)
            self.assertEqual(len(ratings), 52)
            self.assertEqual(sum(value <= 3 for value in ratings.values()), 3)
            self.assertTrue(all(1 <= value <= 5 for value in ratings.values()))
            self.assertEqual(f"{(sum(actual)+sum(ratings.values()))/54:.1f}", "4.4")
        self.assertEqual(actual, [5, 5])

    def test_reproducible_seed_and_unreachable_target(self):
        self.assertEqual(
            generate_ratings(range(52), [5, 5], seed=4), generate_ratings(range(52), [5, 5], seed=4)
        )
        with self.assertRaises(ValueError):
            generate_ratings(range(52), [5, 5], target=1, low_count=3)


if __name__ == "__main__":
    unittest.main()
