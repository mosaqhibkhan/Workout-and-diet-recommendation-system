import joblib
import pytest

from ml_api import REQUIRED_FIELDS, create_app
from workout_ml import PLANS, load_dataset, make_decision_tree, split_dataset

VALID = {
    "weight": 72,
    "height": 175,
    "age": 28,
    "sex": "male",
    "activity_level": "moderate",
    "days_per_week": 4,
    "equipment": "gym",
    "diet_type": "non_veg",
    "goal": "Cut",
    "experience": "Beginner",
}


@pytest.fixture(scope="module")
def client():
    return create_app().test_client()


def test_health(client):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.get_json()
    assert body["status"] == "ok"
    assert body["model_version"].startswith("v2-")


def test_predict_returns_plan_version_and_nutrition(client):
    res = client.post("/ml-predict", json=VALID)
    assert res.status_code == 200
    body = res.get_json()
    assert body["plan"] in PLANS
    assert body["model_version"].startswith("v2-")
    nut = body["nutrition"]
    assert set(["bmr", "tdee", "target_calories", "macros_g", "diet_type", "solver", "meals", "totals"]) <= set(nut)
    assert set(nut["macros_g"]) == {"protein", "carbs", "fat"}
    assert len(nut["meals"]) == 4


def test_x_request_id_echoed_and_generated(client):
    res1 = client.post("/ml-predict", json=VALID, headers={"X-Request-ID": "trace-abc-123"})
    assert res1.headers.get("X-Request-ID") == "trace-abc-123"

    res2 = client.get("/health")
    req_id = res2.headers.get("X-Request-ID")
    assert req_id and len(req_id) >= 32


def test_numeric_strings_still_accepted(client):
    res = client.post(
        "/ml-predict",
        json={**VALID, "weight": "72", "height": "175.5", "age": "28", "days_per_week": "4"},
    )
    assert res.status_code == 200 and res.get_json()["plan"] in PLANS


@pytest.mark.parametrize("field", REQUIRED_FIELDS)
def test_missing_field(client, field):
    body = {k: v for k, v in VALID.items() if k != field}
    res = client.post("/ml-predict", json=body)
    assert res.status_code == 400 and field in res.get_json()["error"]


@pytest.mark.parametrize("override", [
    {"goal": "Shred"},
    {"experience": "Pro"},
    {"equipment": "machines"},
    {"sex": "other"},
    {"activity_level": "extreme"},
    {"diet_type": "keto"},
    {"goal": None},
])
def test_invalid_category(client, override):
    res = client.post("/ml-predict", json={**VALID, **override})
    assert res.status_code == 400 and "Invalid" in res.get_json()["error"]


@pytest.mark.parametrize("override", [
    {"weight": "abc"}, {"weight": None}, {"weight": True}, {"height": [175]},
    {"weight": 19.9}, {"weight": 301}, {"height": 99}, {"height": 251},
    {"age": 15}, {"age": 81}, {"age": 25.5}, {"age": True},
    {"days_per_week": 2}, {"days_per_week": 7}, {"days_per_week": 4.5},
])
def test_invalid_numeric(client, override):
    res = client.post("/ml-predict", json={**VALID, **override})
    assert res.status_code == 400 and "error" in res.get_json()


@pytest.mark.parametrize("raw", [
    '{"weight": NaN, "height": 175, "age": 28, "sex": "male", "activity_level": "moderate", "days_per_week": 4, "equipment": "gym", "diet_type": "veg", "goal": "Cut", "experience": "Beginner"}',
    '{"weight": 72, "height": Infinity, "age": 28, "sex": "male", "activity_level": "moderate", "days_per_week": 4, "equipment": "gym", "diet_type": "veg", "goal": "Cut", "experience": "Beginner"}',
])
def test_nan_and_infinity_rejected(client, raw):
    res = client.post("/ml-predict", data=raw, content_type="application/json")
    assert res.status_code == 400


@pytest.mark.parametrize("kwargs", [
    {"data": "not json", "content_type": "application/json"},
    {"json": [1, 2, 3]},
    {"data": "weight=72", "content_type": "application/x-www-form-urlencoded"},
])
def test_non_object_body(client, kwargs):
    assert client.post("/ml-predict", **kwargs).status_code == 400


def test_missing_model_file_is_controlled(tmp_path):
    _assert_model_unavailable(create_app(tmp_path / "missing.joblib").test_client())


def test_corrupt_model_file_is_controlled(tmp_path):
    path = tmp_path / "corrupt.joblib"
    path.write_bytes(b"not a model")
    _assert_model_unavailable(create_app(path).test_client())


def test_model_with_wrong_feature_schema_is_rejected(tmp_path):
    X_train, _, y_train, _ = split_dataset(load_dataset())
    wrong = make_decision_tree(numeric=[]).fit(X_train[["Goal", "Experience", "Equipment"]], y_train)
    path = tmp_path / "wrong_schema.joblib"
    joblib.dump(wrong, path)
    _assert_model_unavailable(create_app(path).test_client())


def _assert_model_unavailable(client):
    assert client.get("/health").status_code == 503
    res = client.post("/ml-predict", json=VALID)
    assert res.status_code == 503 and res.get_json() == {"error": "Model not loaded."}


def test_cors_not_enabled(client):
    res = client.post("/ml-predict", json=VALID, headers={"Origin": "http://evil.example"})
    assert "Access-Control-Allow-Origin" not in res.headers


def test_no_training_endpoints_exposed():
    rules = {r.rule for r in create_app().url_map.iter_rules()}
    assert rules == {"/ml-predict", "/health", "/static/<path:filename>"}
