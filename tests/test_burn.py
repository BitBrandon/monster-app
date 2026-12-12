import tempfile
import unittest
from pathlib import Path
from unittest import mock

from src.storage import db
from src.training import burn


class BurnTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        patcher = mock.patch.object(db, "DB_PATH", Path(self.tmp.name) / "t.db")
        patcher.start()
        self.addCleanup(patcher.stop)
        self.addCleanup(self.tmp.cleanup)
        db.init_db()

    def test_estimate_uses_net_met_weight_and_hours(self):
        self.assertEqual(burn.estimate(80, 60), 280)   # (4.5-1) x 80 x 1 h
        self.assertEqual(burn.estimate(None, 30), 131)  # default 75 kg, half an hour

    def test_minutes_fall_back_to_sets_when_duration_unknown_or_absurd(self):
        self.assertEqual(burn.minutes_of(50, 10), 50)
        self.assertEqual(burn.minutes_of(None, 10), 25)
        self.assertEqual(burn.minutes_of(900, 10), 25)

    def test_manual_value_wins_and_can_be_reset(self):
        kcal, manual = burn.for_session("u", "s1", 60, 10, weight=80)
        self.assertEqual((kcal, manual), (280, False))
        burn.set_manual("u", "s1", 410)
        self.assertEqual(burn.for_session("u", "s1", 60, 10, weight=80), (410, True))
        burn.set_manual("u", "s1", None)
        self.assertEqual(burn.for_session("u", "s1", 60, 10, weight=80), (280, False))


if __name__ == "__main__":
    unittest.main()
