import pytest

from app import app
from messages import CATEGORIES, GREETINGS, TONES, WISHES


@pytest.fixture
def client():
    app.config["TESTING"] = True
    return app.test_client()


def test_pages(client):
    assert client.get("/").status_code == 200
    assert client.get("/health").get_json() == {"status": "ok"}
    assert client.get("/nope").status_code == 404


def test_message_collections():
    assert len(set(WISHES)) >= 40
    assert len({GREETINGS[c][t] for c in CATEGORIES for t in TONES}) == 30


def test_wish_never_repeats(client):
    previous = None
    for _ in range(60):
        data = client.post("/api/wish", json={"name": "Asha", "previous": previous}).get_json()
        assert data["id"] != previous and data["wish"].startswith("Asha, ")
        previous = data["id"]


@pytest.mark.parametrize("body", [None, [], {"name": 5}, {"name": "x" * 41}])
def test_wish_rejects_bad_input(client, body):
    assert client.post("/api/wish", json=body).status_code == 400


def test_greeting(client):
    good = {"recipient": "<b>Riya</b>", "sender": "पलक", "category": "friends",
            "tone": "funny", "design": "winter"}
    data = client.post("/api/greeting", json=good).get_json()
    assert data["message"] == GREETINGS["friends"]["funny"]
    assert data["sender"] == "पलक"
    assert client.post("/api/greeting", json={**good, "sender": "  "}).status_code == 400
    assert client.post("/api/greeting", json={**good, "tone": "rude"}).status_code == 400
    assert client.post("/api/greeting", json={**good, "design": []}).status_code == 400


def test_large_body(client):
    response = client.post("/api/wish", data="x" * 9000, content_type="application/json")
    assert response.status_code in (400, 413)
