import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from register_participant_sessions import participant_plan


class ParticipantPlanTests(unittest.TestCase):
    def test_first_fifty_get_stable_distinct_codes(self):
        plan = participant_plan(reversed(range(1, 53)))
        self.assertEqual(len(plan), 50)
        self.assertEqual(plan[0], {"reference_id": 1, "participant_code": "P-001"})
        self.assertEqual(plan[-1], {"reference_id": 50, "participant_code": "P-050"})
        self.assertEqual(len({r["participant_code"] for r in plan}), 50)

    def test_no_missing_images_or_invalid_counts(self):
        with self.assertRaises(ValueError):
            participant_plan(range(30))
        with self.assertRaises(ValueError):
            participant_plan(range(52), 0)


if __name__ == "__main__":
    unittest.main()
