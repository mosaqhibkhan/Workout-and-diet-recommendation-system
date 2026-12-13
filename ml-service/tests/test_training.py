import json

import joblib
import numpy as np
import pytest
from sklearn.inspection import permutation_importance

from evaluate_model import evaluate
from generate_synthetic_data import generate
from train_model import train
from workout_ml import (
    FEATURES, PLANS, RANDOM_SEED, RuleBasedClassifier, load_dataset,
    make_random_forest, rule_based_plan, split_dataset,
)


@pytest.fixture(scope="module")
def trained(tmp_path_factory):
    out = tmp_path_factory.mktemp("artifacts")
    model, meta = train(model_path=out / "m.joblib", metadata_path=out / "meta.json")
    return out, model, meta


@pytest.fixture(scope="module")
def X_test():
    return split_dataset(load_dataset())[1]


def test_training_is_reproducible(tmp_path, trained, X_test):
    _, first, _ = trained
    second, _ = train(model_path=tmp_path / "m.joblib", metadata_path=tmp_path / "meta.json")
    np.testing.assert_array_equal(first.predict_proba(X_test), second.predict_proba(X_test))


def test_model_serialization_round_trip(trained, X_test):
    out, model, _ = trained
    reloaded = joblib.load(out / "m.joblib")
    np.testing.assert_array_equal(model.predict_proba(X_test), reloaded.predict_proba(X_test))
    assert list(reloaded.classes_) == PLANS


def test_metadata_records_provenance(trained):
    out, _, meta = trained
    assert json.loads((out / "meta.json").read_text()) == meta
    assert meta["dataset"]["type"].startswith("SYNTHETIC")
    assert len(meta["dataset"]["sha256"]) == 64
    assert meta["random_seed"] == RANDOM_SEED
    assert meta["model_version"].startswith("v2-")


def test_rule_baseline_covers_all_12_plans():
    cases = [
        (105, 175, 30, 4, "Cut", "Intermediate", "gym", "LowImpact_FatLoss"),
        (105, 175, 30, 4, "Bulk", "Intermediate", "gym", "JointSafe_Strength"),
        (70, 175, 28, 4, "Cut", "Beginner", "bodyweight", "Calisthenics_Beginner"),
        (70, 175, 28, 4, "Cut", "Advanced", "bodyweight", "Calisthenics_Advanced"),
        (70, 175, 28, 3, "Cut", "Intermediate", "gym", "FullBody_Cut"),
        (70, 175, 28, 3, "Bulk", "Intermediate", "gym", "FullBody_Bulk"),
        (70, 175, 28, 3, "Maintain", "Intermediate", "gym", "FullBody_Maintain"),
        (70, 175, 28, 4, "Cut", "Intermediate", "gym", "UpperLower_Cut"),
        (70, 175, 28, 4, "Bulk", "Intermediate", "gym", "UpperLower_Bulk"),
        (70, 175, 28, 4, "Maintain", "Intermediate", "gym", "UpperLower_Maintain"),
        (70, 175, 28, 5, "Bulk", "Intermediate", "gym", "PushPullLegs_Bulk"),
        (70, 175, 28, 6, "Cut", "Advanced", "gym", "PushPullLegs_Cut"),
    ]
    observed = {rule_based_plan(*c[:-1]) for c in cases}
    assert observed == set(PLANS)
    for *args, expected in cases:
        assert rule_based_plan(*args) == expected


def test_rule_classifier_is_sklearn_compatible():
    X_tr, X_te, y_tr, y_te = split_dataset(load_dataset())
    score = RuleBasedClassifier().fit(X_tr, y_tr).score(X_te, y_te)
    assert 0.70 <= score < 0.90


@pytest.fixture(scope="module")
def results(trained, tmp_path_factory):
    out, _, _ = trained
    report_dir = tmp_path_factory.mktemp("reports")
    res = evaluate(model_path=out / "m.joblib", metadata_path=out / "meta.json", out_dir=report_dir)
    assert json.loads((report_dir / "evaluation_results.json").read_text()) == res
    return res


def test_ensemble_beats_decision_tree_and_rule_in_band(trained):
    _, _, meta = trained
    cv = meta["cross_validation"]
    assert {"dummy_most_frequent", "dummy_stratified", "rule_lookup"} <= set(cv)
    # random_forest (~0.9161) is within TIE_TOLERANCE (0.005) of gradient_boosting (~0.9172),
    # and parallel bagging is ordered before sequential boosting as the simpler tied ensemble.
    assert meta["selected_model"] == "random_forest"
    sel_f1 = cv[meta["selected_model"]]["cv_macro_f1_mean"]
    assert 0.90 <= sel_f1 <= 0.95
    assert sel_f1 > cv["decision_tree"]["cv_macro_f1_mean"]
    assert sel_f1 > cv["rule_lookup"]["cv_macro_f1_mean"]


def test_evaluation_output_structure(results):
    assert {"label_audit", "model_selection", "deployed_model", "holdout_test",
            "feature_relevance", "input_sweep_deployed_model"} <= set(results)
    assert results["label_audit"]["label_is_deterministic_in_categorical_features"] is False
    assert results["holdout_test"]["deployed_confusion_matrix"]["labels"] == PLANS
    assert set(results["holdout_test"]["deployed_per_class"]) == set(PLANS)


def test_baseline_comparison(results):
    ho = results["holdout_test"]
    assert 0.90 <= ho["deployed_model"]["macro_f1"] <= 0.95
    assert ho["deployed_model"]["macro_f1"] > ho["rule_baseline"]["macro_f1"]
    assert ho["dummy_stratified"]["macro_f1"] < 0.2


def test_permutation_importance_positive_for_key_features(results):
    imp = results["feature_relevance"]["permutation_importance_macro_f1_drop"]
    for feat in ("BMI", "Age", "DaysPerWeek", "Equipment", "Goal", "Experience"):
        assert imp[feat]["mean"] > 0.01, f"Expected positive permutation importance for {feat}"
    assert results["feature_relevance"]["grouped_biometric_permutation_macro_f1_drop"]["mean"] > 0.05

    sweep = results["input_sweep_deployed_model"]
    assert sweep["distinct_plans_across_bmi_sweep"] >= 2
    assert sweep["distinct_plans_across_age_sweep"] >= 2
    assert sweep["distinct_plans_across_days_sweep"] >= 3
    assert sweep["distinct_plans_across_equipment_sweep"] >= 2


def test_permutation_importance_detects_a_relevant_numeric_feature():
    """Positive control: the method must flag BMI when a synthetic label depends solely on it."""
    X = generate(600)[FEATURES]
    y = np.where(X["BMI"] >= 25, "High", "Low")
    model = make_random_forest().fit(X.iloc[:400], y[:400])
    perm = permutation_importance(model, X.iloc[400:], y[400:], n_repeats=10, random_state=RANDOM_SEED)
    imp = dict(zip(FEATURES, perm.importances_mean))
    assert imp["BMI"] > 0.1
    assert imp["Goal"] < 0.02 and imp["Experience"] < 0.02
