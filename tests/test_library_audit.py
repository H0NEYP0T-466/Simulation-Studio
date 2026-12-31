from backend.media import runtime
from scripts.audit_library import audit, cases


def test_straight_paddles_leave_time_for_settling():
    scene = dict(cases())["B060-1"]
    assert scene["arms"] == 4 and scene["bend"] == 0
    with runtime() as page:
        report = audit(page, scene, None)
    assert not report["warnings"]
    assert 0 < report["chamber"]["burstAt"] < scene["duration"] - 1
