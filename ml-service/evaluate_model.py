"""
Evaluate the trained workout-plan model.

1. Label audit       - confirms non-determinism across categorical cells and
                       checks clean-rule & coarse-rule agreement.
2. Held-out test     - the saved model, the rule baseline and a dummy baseline,
                       evaluated once on the untouched test split.
3. Feature relevance - permutation importance (single and grouped) on the
                       untouched test split for the deployed model and RF.
4. Input sweep       - verifies that varying BMI, Age, DaysPerWeek, and
                       Equipment changes the deployed model's predictions.

Model-selection (cross-validation) results are read from the metadata written
by train_model.py, so the test split is never used to choose a model.
Results are written to reports/evaluation_results.json.

Usage:  python evaluate_model.py        (run train_model.py first)
"""

import json

import joblib
import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.inspection import permutation_importance
from sklearn.metrics import (
    accuracy_score, classification_report, confusion_matrix, f1_score, precision_score, recall_score,
)
from sklearn.tree import export_text

from workout_ml import (
    CATEGORICAL_FEATURES, DAYS_PER_WEEK, EQUIPMENT, EXPERIENCES, FEATURES, GOALS,
    METADATA_PATH, MODEL_PATH, NUMERIC_FEATURES, PLANS, RANDOM_SEED, REPORT_DIR, TARGET,
    RuleBasedClassifier, build_features, load_dataset, make_random_forest,
    rule_based_plan, split_dataset, true_rule_plan,
)


def r4(x):
    return round(float(x), 4)


def label_audit(df):
    cell_labels = df.groupby(CATEGORICAL_FEATURES)[TARGET].nunique()
    coarse_rule = [
        rule_based_plan(w, h, a, d, g, e, eq)
        for w, h, a, d, g, e, eq in zip(
            df["Weight"], df["Height"], df["Age"], df["DaysPerWeek"],
            df["Goal"], df["Experience"], df["Equipment"],
        )
    ]
    clean_rule = [
        true_rule_plan(w, h, a, d, g, e, eq)
        for w, h, a, d, g, e, eq in zip(
            df["Weight"], df["Height"], df["Age"], df["DaysPerWeek"],
            df["Goal"], df["Experience"], df["Equipment"],
        )
    ]
    return {
        "max_distinct_labels_per_categorical_cell": int(cell_labels.max()),
        "label_is_deterministic_in_categorical_features": bool(cell_labels.max() == 1),
        "fraction_rows_matching_clean_rule": r4(np.mean(np.array(clean_rule) == df[TARGET].to_numpy())),
        "fraction_rows_matching_coarse_rule": r4(np.mean(np.array(coarse_rule) == df[TARGET].to_numpy())),
    }


def holdout_metrics(y_true, y_pred):
    return {
        "accuracy": r4(accuracy_score(y_true, y_pred)),
        "macro_precision": r4(precision_score(y_true, y_pred, average="macro", zero_division=0)),
        "macro_recall": r4(recall_score(y_true, y_pred, average="macro", zero_division=0)),
        "macro_f1": r4(f1_score(y_true, y_pred, average="macro", zero_division=0)),
    }


def per_class_report(y_true, y_pred):
    report = classification_report(y_true, y_pred, labels=PLANS, output_dict=True, zero_division=0)
    return {c: {k: r4(v) for k, v in report[c].items()} for c in PLANS}


def grouped_biometric_permutation(model, X, y, n_repeats=10):
    """Shuffle Weight, Height and BMI together so their correlation is preserved."""
    rng = np.random.default_rng(RANDOM_SEED)
    base = f1_score(y, model.predict(X), average="macro")
    cols = ["Weight", "Height", "BMI"]
    drops = []
    for _ in range(n_repeats):
        Xp = X.copy()
        Xp[cols] = X[cols].to_numpy()[rng.permutation(len(X))]
        drops.append(base - f1_score(y, model.predict(Xp), average="macro"))
    return {"mean": r4(np.mean(drops)), "std": r4(np.std(drops))}


def feature_relevance(deployed, X_train, y_train, X_test, y_test):
    """Measure held-out permutation importance for the deployed model (and RF reference)."""
    perm_deployed = permutation_importance(
        deployed, X_test, y_test, scoring="f1_macro", n_repeats=10, random_state=RANDOM_SEED,
    )
    rf = make_random_forest().fit(X_train, y_train)
    names = rf.named_steps["preprocess"].get_feature_names_out()
    return {
        "model": type(deployed.named_steps["model"]).__name__,
        "permutation_importance_macro_f1_drop": {
            f: {"mean": r4(m), "std": r4(s)}
            for f, m, s in zip(FEATURES, perm_deployed.importances_mean, perm_deployed.importances_std)
        },
        "grouped_biometric_permutation_macro_f1_drop": grouped_biometric_permutation(deployed, X_test, y_test),
        "rf_impurity_importance": {
            n.split("__", 1)[1]: r4(v) for n, v in zip(names, rf.named_steps["model"].feature_importances_)
        },
    }


def input_sweep(model):
    """Check whether varying BMI, Age, DaysPerWeek, and Equipment changes predictions."""
    height = 175.0
    bmi_weights = [60.0, 75.0, 90.0, 105.0, 120.0]
    bmi_preds = [
        str(model.predict(build_features(w, height, 30, 4, "Cut", "Intermediate", "gym"))[0])
        for w in bmi_weights
    ]

    age_values = [22, 35, 48, 56, 65]
    age_preds = [
        str(model.predict(build_features(72.0, height, a, 4, "Bulk", "Intermediate", "gym"))[0])
        for a in age_values
    ]

    days_preds = [
        str(model.predict(build_features(72.0, height, 30, d, "Bulk", "Intermediate", "gym"))[0])
        for d in DAYS_PER_WEEK
    ]

    equip_preds = [
        str(model.predict(build_features(72.0, height, 30, 4, "Cut", "Intermediate", eq))[0])
        for eq in EQUIPMENT
    ]

    return {
        "distinct_plans_across_bmi_sweep": len(set(bmi_preds)),
        "distinct_plans_across_age_sweep": len(set(age_preds)),
        "distinct_plans_across_days_sweep": len(set(days_preds)),
        "distinct_plans_across_equipment_sweep": len(set(equip_preds)),
        "bmi_sweep_samples": dict(zip([str(w) for w in bmi_weights], bmi_preds)),
        "age_sweep_samples": dict(zip([str(a) for a in age_values], age_preds)),
        "days_sweep_samples": dict(zip([str(d) for d in DAYS_PER_WEEK], days_preds)),
        "equipment_sweep_samples": dict(zip(EQUIPMENT, equip_preds)),
    }


def describe_model(pipeline):
    est = pipeline.named_steps["model"]
    names = [n.split("__", 1)[1] for n in pipeline.named_steps["preprocess"].get_feature_names_out()]
    info = {"estimator": type(est).__name__, "features_used": names}
    if hasattr(est, "n_estimators"):
        info["n_estimators"] = int(est.n_estimators)
    if hasattr(est, "max_depth") and est.max_depth is not None:
        info["max_depth"] = int(est.max_depth)
    if hasattr(est, "tree_"):
        info.update(depth=int(est.get_depth()), leaves=int(est.get_n_leaves()),
                    rules=export_text(est, feature_names=names))
    return info


def evaluate(model_path=MODEL_PATH, metadata_path=METADATA_PATH, out_dir=REPORT_DIR):
    df = load_dataset()
    X_train, X_test, y_train, y_test = split_dataset(df)
    deployed = joblib.load(model_path)
    metadata = json.loads(metadata_path.read_text())

    y_deployed = deployed.predict(X_test)
    y_rule = RuleBasedClassifier().fit(X_train, y_train).predict(X_test)
    y_dummy = DummyClassifier(strategy="stratified", random_state=RANDOM_SEED).fit(X_train, y_train).predict(X_test)

    results = {
        "dataset": {
            "type": "SYNTHETIC",
            "rows_after_dedup": int(len(df)),
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
        },
        "label_audit": label_audit(df),
        "model_selection": {
            "model_version": metadata["model_version"],
            "selected_model": metadata["selected_model"],
            "selection_rule": metadata["selection_rule"],
            "cross_validation_on_train_split": metadata["cross_validation"],
        },
        "deployed_model": describe_model(deployed),
        "holdout_test": {
            "deployed_model": holdout_metrics(y_test, y_deployed),
            "rule_baseline": holdout_metrics(y_test, y_rule),
            "dummy_stratified": holdout_metrics(y_test, y_dummy),
            "deployed_vs_rule_agreement": r4(np.mean(y_deployed == y_rule)),
            "deployed_per_class": per_class_report(y_test, y_deployed),
            "deployed_confusion_matrix": {
                "labels": PLANS,
                "matrix": confusion_matrix(y_test, y_deployed, labels=PLANS).tolist(),
            },
        },
        "feature_relevance": feature_relevance(deployed, X_train, y_train, X_test, y_test),
        "input_sweep_deployed_model": input_sweep(deployed),
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "evaluation_results.json").write_text(json.dumps(results, indent=2))
    return results


def main():
    res = evaluate()
    print("Dataset: SYNTHETIC |", res["dataset"])
    print("Label audit:", res["label_audit"])
    sel = res["model_selection"]
    print("\n5-fold CV on the training split (from train_model.py), macro-F1:")
    for name, r in sel["cross_validation_on_train_split"].items():
        print(f"  [{r['type']:8s}] {name:24s} {r['cv_macro_f1_mean']:.4f} +/- {r['cv_macro_f1_std']:.4f}")
    print("Selected:", sel["selected_model"], "| version:", sel["model_version"])
    dm = res["deployed_model"]
    print(f"\nDeployed model: {dm['estimator']} on {len(dm['features_used'])} encoded features")
    ho = res["holdout_test"]
    print("\nHeld-out test:")
    for k in ["deployed_model", "rule_baseline", "dummy_stratified"]:
        print(f"  {k:18s}", ho[k])
    print("  deployed vs rule agreement:", ho["deployed_vs_rule_agreement"])
    fr = res["feature_relevance"]
    print("\nFeature relevance (held-out permutation importance, macro-F1 drop):")
    for f, vals in fr["permutation_importance_macro_f1_drop"].items():
        print(f"  {f:14s}: {vals['mean']:.4f} +/- {vals['std']:.4f}")
    print("  grouped Weight+Height+BMI permutation:", fr["grouped_biometric_permutation_macro_f1_drop"])
    print("\nInput sweep (deployed model):", res["input_sweep_deployed_model"])
    print("Saved reports/evaluation_results.json")


if __name__ == "__main__":
    main()
