import json
import math
import os
import time
import uuid
from pathlib import Path

import joblib
from flask import Flask, g, jsonify, request

from diet_optimizer import ACTIVITY_LEVELS, DIET_TYPES, SEXES, build_nutrition_plan
from workout_ml import (
    AGE_RANGE, DAYS_PER_WEEK, EQUIPMENT, EXPERIENCES, FEATURES, GOALS,
    HEIGHT_RANGE_CM, METADATA_PATH, MODEL_PATH, PLANS, WEIGHT_RANGE_KG, build_features,
)

REQUIRED_FIELDS = [
    "weight",
    "height",
    "age",
    "sex",
    "activity_level",
    "days_per_week",
    "equipment",
    "diet_type",
    "goal",
    "experience",
]


def load_model(path):
    """Load the trained pipeline produced by train_model.py (never trained here)."""
    model = joblib.load(path)
    expected = list(getattr(model, "feature_names_in_", []))
    if expected != FEATURES:
        raise ValueError(f"Model was trained on features {expected}, but the service sends {FEATURES}")
    unknown = set(map(str, model.classes_)) - set(PLANS)
    if unknown:
        raise ValueError(f"Model predicts unknown plans: {sorted(unknown)}")
    return model


def load_model_version(metadata_path):
    """Read model_version from model_metadata.json if present."""
    try:
        meta = json.loads(Path(metadata_path).read_text())
        if isinstance(meta.get("model_version"), str):
            return meta["model_version"]
    except Exception:
        pass
    return "v2-unknown"


def parse_number(data, field, lo, hi):
    value = data[field]
    if isinstance(value, bool):
        raise ValueError(f"'{field}' must be a number.")
    try:
        value = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"'{field}' must be a number.")
    if not math.isfinite(value) or not lo <= value <= hi:
        raise ValueError(f"'{field}' must be between {lo:g} and {hi:g}.")
    return value


def parse_int(data, field, lo, hi, allowed=None):
    value = data[field]
    if isinstance(value, bool):
        raise ValueError(f"'{field}' must be an integer.")
    try:
        num = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"'{field}' must be an integer.")
    if not math.isfinite(num) or num % 1 != 0:
        raise ValueError(f"'{field}' must be an integer.")
    ival = int(num)
    if allowed is not None:
        if ival not in allowed:
            raise ValueError(f"Invalid {field} '{ival}'. Choose: {', '.join(map(str, allowed))}")
    elif not lo <= ival <= hi:
        raise ValueError(f"'{field}' must be between {lo} and {hi}.")
    return ival


def create_app(model_path=None, metadata_path=None):
    # Only the Express backend calls this service, so CORS is not enabled.
    app = Flask(__name__)

    model_path = Path(model_path or os.environ.get("MODEL_PATH", MODEL_PATH))
    metadata_path = Path(metadata_path or os.environ.get("METADATA_PATH", METADATA_PATH))
    model_version = load_model_version(metadata_path)

    try:
        model = load_model(model_path)
    except Exception as exc:  # keep the service up so /health can report the problem
        model = None
        app.logger.error("Could not load model from %s: %s: %s", model_path, type(exc).__name__, exc)

    @app.before_request
    def attach_request_id():
        g.request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        g.start_time = time.perf_counter()

    @app.after_request
    def log_and_trace(response):
        response.headers["X-Request-ID"] = g.get("request_id", "")
        latency_ms = round((time.perf_counter() - g.get("start_time", time.perf_counter())) * 1000, 2)
        app.logger.info(json.dumps({
            "service": "ml-service",
            "request_id": g.get("request_id"),
            "method": request.method,
            "path": request.path,
            "status_code": response.status_code,
            "ml_latency_ms": latency_ms,
            "cache_status": "BYPASS",
        }))
        return response

    @app.route("/ml-predict", methods=["POST"])
    def predict():
        if model is None:
            return jsonify({"error": "Model not loaded."}), 503

        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"error": "Request body must be a JSON object."}), 400

        for field in REQUIRED_FIELDS:
            if field not in data:
                return jsonify({"error": f"Missing field: '{field}'"}), 400

        try:
            weight = parse_number(data, "weight", *WEIGHT_RANGE_KG)
            height = parse_number(data, "height", *HEIGHT_RANGE_CM)
            age = parse_int(data, "age", *AGE_RANGE)
            days_per_week = parse_int(data, "days_per_week", 3, 6, allowed=DAYS_PER_WEEK)
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        goal = str(data["goal"]).strip()
        experience = str(data["experience"]).strip()
        equipment = str(data["equipment"]).strip()
        sex = str(data["sex"]).strip()
        activity_level = str(data["activity_level"]).strip()
        diet_type = str(data["diet_type"]).strip()

        for field, val, allowed in [
            ("goal", goal, GOALS),
            ("experience", experience, EXPERIENCES),
            ("equipment", equipment, EQUIPMENT),
            ("sex", sex, SEXES),
            ("activity_level", activity_level, ACTIVITY_LEVELS),
            ("diet_type", diet_type, DIET_TYPES),
        ]:
            if val not in allowed:
                return jsonify({"error": f"Invalid {field} '{val}'. Choose: {', '.join(allowed)}"}), 400

        features = build_features(weight, height, age, days_per_week, goal, experience, equipment)
        plan_name = str(model.predict(features)[0])
        nutrition = build_nutrition_plan(weight, height, age, sex, activity_level, diet_type, goal)

        return jsonify({
            "plan": plan_name,
            "model_version": model_version,
            "nutrition": nutrition,
        })

    @app.route("/health")
    def health():
        if model is None:
            return jsonify({"status": "error", "error": "Model not loaded."}), 503
        return jsonify({
            "status": "ok",
            "model_version": model_version,
        })

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 5001)))
