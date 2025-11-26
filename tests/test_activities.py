from fastapi.testclient import TestClient
from urllib.parse import quote

from src.app import app

client = TestClient(app)


def test_get_activities():
    resp = client.get("/activities")
    assert resp.status_code == 200
    data = resp.json()
    assert "Chess Club" in data
    assert isinstance(data["Chess Club"]["participants"], list)


def test_signup_and_unregister():
    activity = "Chess Club"
    test_email = "tester+signup@example.com"

    # ensure clean state (not present)
    resp = client.get("/activities")
    assert resp.status_code == 200
    participants = resp.json()[activity]["participants"]
    if test_email in participants:
        # remove if leftover from previous run
        client.delete(f"/activities/{quote(activity)}/participants", params={"email": test_email})

    # sign up
    resp = client.post(f"/activities/{quote(activity)}/signup", params={"email": test_email})
    assert resp.status_code == 200
    assert "Signed up" in resp.json().get("message", "")

    # verify added
    resp = client.get("/activities")
    participants = resp.json()[activity]["participants"]
    assert test_email in participants

    # unregister
    resp = client.delete(f"/activities/{quote(activity)}/participants", params={"email": test_email})
    assert resp.status_code == 200
    assert "Unregistered" in resp.json().get("message", "")

    # verify removed
    resp = client.get("/activities")
    participants = resp.json()[activity]["participants"]
    assert test_email not in participants
