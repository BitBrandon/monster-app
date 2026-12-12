"""Calories burned in a gym session (the watch does not see weights well, so we estimate).

kcal = (MET - 1) x body weight x hours. We subtract 1 MET (resting) so the number is "extra" energy,
comparable with the active calories a watch reports. It is a rough figure: you can correct it by hand
and the correction is remembered.
"""

from src.storage import db
from src.training.extra import ExtraError, _weight

MET_STRENGTH = 4.5          # weights with normal rests (Compendium of Physical Activities: 3.5 light - 6 vigorous)
MIN_PER_SET = 2.5           # when the session has no end time: a set plus its rest
DEFAULT_WEIGHT = 75.0


def estimate(weight_kg, minutes):
    return round((MET_STRENGTH - 1) * (weight_kg or DEFAULT_WEIGHT) * (minutes / 60))


def minutes_of(duration_min, total_sets):
    """Real duration when known and believable (5 min - 4 h); otherwise about 2.5 min per set."""
    if duration_min and 5 <= duration_min <= 240:
        return float(duration_min)
    return min(max(total_sets, 1) * MIN_PER_SET, 120.0)


def overrides(user_id):
    with db.connect() as conn:
        return {r["session_id"]: r["kcal"] for r in conn.execute(
            "SELECT session_id, kcal FROM session_kcal WHERE user_id = ?", [user_id])}


def for_session(user_id, session_id, duration_min, total_sets, weight=None, manual=None):
    """-> (kcal, is_manual). `weight` and `manual` can be passed in when doing many sessions."""
    manual = overrides(user_id) if manual is None else manual
    if session_id in manual:
        return round(manual[session_id]), True
    return estimate(weight if weight is not None else _weight(user_id), minutes_of(duration_min, total_sets)), False


def set_manual(user_id, session_id, kcal):
    """Fix the calories of a session by hand; kcal=None goes back to the automatic estimate."""
    with db.connect() as conn:
        if kcal is None:
            conn.execute("DELETE FROM session_kcal WHERE user_id = ? AND session_id = ?", [user_id, session_id])
            return
    kcal = float(kcal)
    if not 0 < kcal <= 5000:
        raise ExtraError("Las calorías no son válidas.")
    db.write_rows("session_kcal", [{"user_id": user_id, "session_id": session_id, "kcal": round(kcal)}])
