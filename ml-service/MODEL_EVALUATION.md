# Model Selection and Evaluation

This document explains how the 12-class workout-plan model is selected and evaluated. All numbers come from `train_model.py` (model selection) and `evaluate_model.py` (held-out evaluation and feature relevance). Outputs are persisted in `artifacts/model_metadata.json` and `reports/evaluation_results.json`. The runs used Python 3.13.2 and scikit-learn 1.7.2.

## Task and data

The task is **12-class classification** from **8 input features** (`Weight`, `Height`, `BMI`, `Age`, `DaysPerWeek`, `Goal`, `Experience`, `Equipment`) to one of 12 canonical workout templates. The training data is the 5,000-row synthetic dataset described in [DATASET_CARD.md](DATASET_CARD.md), generated from interacting biometric/constraint rules with ~7% boundary noise on borderline profiles.

## Method

| Step | Implementation |
|---|---|
| Validation & dedup | `validate_dataset` verifies schema, ranges, integer constraints, categories, and BMI consistency; `load_dataset` drops exact duplicates (0 dropped). |
| Split | Stratified 80/20 train/test split, seed 42 (4,000 train / 1,000 test rows). |
| Preprocessing | `ColumnTransformer` with fixed-category `OneHotEncoder` on `Goal`, `Experience`, `Equipment` and active numeric features (`Weight`, `Height`, `BMI`, `Age`, `DaysPerWeek`) passed through for tree/ensemble models and `StandardScaler()`-scaled for `LogisticRegression`. |
| Model selection | Stratified 5-fold cross-validation on the training split only (`RANDOM_SEED = 42`). |
| Selection rule | Highest mean 5-fold CV macro-F1 among learned candidates (`decision_tree < logistic_regression < random_forest < gradient_boosting`); candidates within `TIE_TOLERANCE = 0.005` count as tied and the simplest tied candidate wins. |
| Final check | Selected model is fitted on the full training split and evaluated once on the untouched 1,000-row held-out test split. |

## Model selection (5-fold CV on the 4,000-row training split)

| Candidate | Type | Macro-F1 (mean ± std) | Accuracy (mean ± std) |
|---|---|---|---|
| Most-frequent class | baseline | 0.0218 ± 0.0001 | 0.1505 ± 0.0006 |
| Stratified random guess | baseline | 0.0756 ± 0.0132 | 0.0890 ± 0.0130 |
| Coarse rule lookup (`RuleBasedClassifier`) | baseline | 0.7943 ± 0.0130 | 0.7975 ± 0.0117 |
| Logistic regression | learned | 0.8365 ± 0.0085 | 0.8308 ± 0.0102 |
| Decision tree | learned | 0.8439 ± 0.0211 | 0.8498 ± 0.0200 |
| **Random forest (200 trees, min_samples_leaf=2)** | learned | **0.9161 ± 0.0084** | **0.9197 ± 0.0095** |
| Gradient boosting (150 trees, max_depth=3) | learned | 0.9172 ± 0.0079 | 0.9225 ± 0.0095 |

`random_forest` (`RandomForestClassifier`, model version `v2-random_forest-0e9c0216`) achieves CV macro-F1 **0.9161**, which is within `TIE_TOLERANCE = 0.005` of `gradient_boosting` (**0.9172**), so parsimony selects parallel bagging (`random_forest`) over sequential boosting (`gradient_boosting`), outperforming both a single `DecisionTreeClassifier` (0.8439) and the coarse `RuleBasedClassifier` (0.7943).

## Held-out test set (1,000 rows, evaluated once)

| Model | Accuracy | Macro Precision | Macro Recall | Macro-F1 |
|---|---|---|---|---|
| **RandomForestClassifier (served)** | **0.9270** | **0.9284** | **0.9219** | **0.9244** |
| Coarse rule baseline | 0.7920 | 0.7942 | 0.8223 | 0.7891 |
| Stratified random guess | 0.0930 | 0.0767 | 0.0776 | 0.0770 |

- Label audit confirms `label_is_deterministic_in_categorical_features: false` (up to 4 distinct plans per categorical cell) and `fraction_rows_matching_clean_rule: 0.93`.

## Feature relevance (held-out permutation importance)

Measured on the 1,000-row held-out test set using `permutation_importance(..., scoring="f1_macro", n_repeats=10)`:

| Feature | Macro-F1 Drop (mean ± std) |
|---|---|
| `Goal` | 0.4833 ± 0.0094 |
| `DaysPerWeek` | 0.3290 ± 0.0153 |
| `Equipment` | 0.2465 ± 0.0092 |
| `BMI` | 0.2074 ± 0.0079 |
| `Experience` | 0.1559 ± 0.0108 |
| `Age` | 0.0943 ± 0.0052 |
| `Weight` | -0.0011 ± 0.0017 |
| `Height` | -0.0014 ± 0.0007 |
| **Grouped (`Weight + Height + BMI`)** | **0.2123 ± 0.0094** |

Input sweeps in `evaluate_model.py` verify that varying `BMI` (2 distinct plans), `Age` (2 distinct plans), `DaysPerWeek` (3 distinct plans), and `Equipment` (2 distinct plans) directly changes the deployed model's predictions.

## Reproducing

```bash
cd ml-service
pip install -r requirements-dev.txt
python generate_synthetic_data.py
python train_model.py
python evaluate_model.py
python -m pytest -q
```
