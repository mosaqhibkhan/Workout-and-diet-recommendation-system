# Workout & Diet Recommendation System

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.7-F7931E?logo=scikitlearn&logoColor=white)
![SciPy](https://img.shields.io/badge/SciPy-1.15-8CAAE6?logo=scipy&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)
![ML tests](https://img.shields.io/badge/ML_tests-87_passed-brightgreen?logo=pytest&logoColor=white)
![Backend tests](https://img.shields.io/badge/Backend_tests-62_passed-brightgreen?logo=nodedotjs&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

A three-service local web application that pairs an 8-feature **scikit-learn** `RandomForestClassifier` (selecting from 12 canonical 7-day workout schedules) with a **Mifflin-St Jeor + SciPy linear-programming meal optimizer** over a 48-food catalog (`veg`, `eggetarian`, `non_veg`), **SQLite** persistence (`node:sqlite`) for closed-loop user feedback, a **SHA-256 LRU response cache**, and end-to-end **`X-Request-ID`** request tracing. Every service runs locally on development ports (`:5173`, `:3000`, `:5001`) with zero external database daemons, Docker configurations, or cloud deployments.

> **Project brief:** React 19 + Vite 8 + Tailwind CSS v4 frontend, Express 5 API gateway with built-in SQLite persistence and LRU caching, and Flask 3.1 ML + HiGHS linear-programming microservice backed by three-layer input validation and a reproducible synthetic training and evaluation pipeline.

**Repository:** [github.com/mosaqhibkhan/Workout-and-diet-recommendation-system](https://github.com/mosaqhibkhan/Workout-and-diet-recommendation-system) · Runs locally only (no live hosted demo).

---

## Contents

- [Quick start](#quick-start)
- [Features](#features)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [The data model](#the-data-model)
- [What happens when a user generates a plan](#what-happens-when-a-user-generates-a-plan)
- [Topic map: where each concept lives](#topic-map-where-each-concept-lives)
- [Machine learning pipeline & evaluation](#machine-learning-pipeline--evaluation)
- [Dynamic nutrition & linear-programming meal optimizer](#dynamic-nutrition--linear-programming-meal-optimizer)
- [Performance, caching, persistence & tracing](#performance-caching-persistence--tracing)
- [API reference](#api-reference)
- [Environment variables](#environment-variables)
- [Automated tests](#automated-tests)
- [Design decisions](#design-decisions)
- [Future improvements](#future-improvements)

---

## Quick start

**Requirements**

| Tool | Minimum | Tested On | Purpose |
|---|---|---|---|
| Python | 3.11+ | 3.13.2 | Flask 3.1, scikit-learn 1.7.2, SciPy 1.15.2, pandas 3.0.2 |
| Node.js | 22.9+ | 22.18.0 | Express 5, built-in `node:sqlite`, `node --test`, `--env-file-if-exists` |
| npm | bundled | bundled | Backend & frontend scripts |

The trained model artifact (`ml-service/artifacts/workout_pipeline.joblib`) and food catalog (`ml-service/data/foods.json`) are committed, so the app runs immediately after installing dependencies.

```bash
git clone https://github.com/mosaqhibkhan/Workout-and-diet-recommendation-system.git
cd Workout-and-diet-recommendation-system

# 1. ML & Optimization Service (:5001)
cd ml-service
python -m venv .venv
source .venv/bin/activate              # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd ..

# 2. Express Backend (:3000)
cd backend
npm install
cp .env.example .env                   # PowerShell: Copy-Item .env.example .env
cd ..

# 3. React Frontend (:5173)
cd frontend
npm install
cp .env.example .env.local             # PowerShell: Copy-Item .env.example .env.local
cd ..

# Run all three services in separate terminals
cd ml-service && python ml_api.py      # http://127.0.0.1:5001
cd backend && npm start                # http://127.0.0.1:3000
cd frontend && npm run dev             # http://localhost:5173
```

**Verification & optional ML rebuild commands**

```bash
# ML service tests (install pytest via requirements-dev.txt first)
cd ml-service
pip install -r requirements-dev.txt
python -m pytest -q

# Optional: regenerate synthetic data, retrain, and re-evaluate
python generate_synthetic_data.py
python train_model.py
python evaluate_model.py

# Backend tests (in-memory SQLite + in-process fake Flask server)
cd ../backend
npm test

# Frontend lint and production build
cd ../frontend
npm run lint
npm run build
```

**Expected terminal output**

```text
# ml-service (python ml_api.py)
 * Serving Flask app 'ml_api'
 * Running on http://127.0.0.1:5001

# backend (npm start)
> workout-diet-backend@1.0.0 start
> node --env-file-if-exists=.env app.js
Server running on port 3000

# frontend (npm run dev)
  VITE v8.2.0  ready in ~800 ms
  ➜  Local:   http://localhost:5173/
```

---

## Features

| Capability | Details |
|---|---|
| **Personalized Workout Classification** | Classifies 8 user features (`Weight`, `Height`, `BMI`, `Age`, `DaysPerWeek`, `Goal`, `Experience`, `Equipment`) into 12 canonical 7-day schedules via a 200-tree `RandomForestClassifier`. |
| **Dynamic BMR/TDEE & LP Meal Optimization** | Computes Mifflin-St Jeor BMR, activity-adjusted TDEE, goal calorie targets (1,200 kcal floor), and gram-portioned macros across 4 meal slots (`50g–250g` bounds) using `scipy.optimize.linprog` (`highs`) with a proportional-scaling fallback. |
| **Closed-Loop Plan Feedback** | Persists every generated recommendation and optional user feedback (`rating` 1–5, `difficulty`, `completed_week`) in local SQLite (`node:sqlite`) and exposes aggregate metrics at `GET /recommendations/stats`. |
| **Request Caching & Tracing** | SHA-256 LRU cache (500 entries, 1h TTL) skips duplicate Flask calls (`X-Cache: HIT | MISS`), while `X-Request-ID` flows across Express and Flask with single-line JSON structured logs. |
| **Editorial Responsive UI** | Warm off-white Swiss-utilitarian React 19 interface with 10 validated inputs, a one-click **Load Sample Profile** live demo trigger, flat architectural skeleton loaders, and **Terms of Service** / **Privacy Policy** modals. |

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (React 19 + Vite 8, :5173)"]
    UI["WorkoutForm.jsx<br/>10-field validation + Sample Demo"]
    RES["Results.jsx<br/>Skeleton + WorkoutCard + DietCard + FeedbackCard"]
  end

  subgraph Express["Express 5 API (:3000)"]
    CORS["cors()<br/>exposes X-Request-ID, X-Cache"]
    TRACE["X-Request-ID middleware<br/>+ JSON structured logs"]
    VAL_E["POST /predict validation<br/>10 fields, types, ranges"]
    LRU["SHA-256 LRU Cache<br/>max 500, 1h TTL"]
    GUARD["Object.hasOwn(WORKOUT_PLANS)<br/>12 plans x 7 days"]
    SQL[("node:sqlite<br/>recommendations & plan_feedback")]
    ERR["JSON Error Middleware<br/>400 / 500"]
  end

  subgraph Flask["Flask ML & Optimizer Service (127.0.0.1:5001)"]
    VAL_F["POST /ml-predict validation<br/>parse_number(), parse_int()"]
    FEAT["build_features()<br/>compute_bmi()"]
    MODEL[("RandomForest Pipeline<br/>workout_pipeline.joblib")]
    LP["SciPy linprog Optimizer<br/>Mifflin-St Jeor + foods.json (48 items)"]
  end

  subgraph Offline["Offline ML Pipeline (ml-service/)"]
    GEN["generate_synthetic_data.py<br/>5,000 rows, ~7% boundary noise"]
    TRN["train_model.py<br/>5-fold CV + TIE_TOLERANCE=0.005"]
    EVL["evaluate_model.py<br/>holdout + permutation importance"]
    GEN --> TRN --> EVL
    TRN -.->|"saves artifact at build time"| MODEL
  end

  UI -->|"POST /predict"| CORS --> TRACE --> VAL_E --> LRU
  LRU -->|"MISS (X-Request-ID, 10s timeout)"| VAL_F --> FEAT --> MODEL
  VAL_F --> LP
  MODEL -->|"plan + model_version"| GUARD
  LP -->|"nutrition JSON"| GUARD
  LRU -->|"HIT (skips Flask)"| SQL
  GUARD --> SQL -->|"recommendationId + workout + nutrition"| RES
  RES -->|"POST /recommendations/:id/feedback"| SQL
  VAL_E -.->|"malformed JSON"| ERR
```

| Layer | Responsibility |
|---|---|
| **`frontend/`** | React 19 + Vite 8 + Tailwind CSS v4 client collecting 10 inputs, checking ranges client-side, offering a one-click Sample Profile trigger, displaying flat skeleton loaders while loading, and rendering the 7-day workout table, 4-meal LP diet breakdown, feedback card, and legal modals. |
| **`backend/`** | Express 5 gateway handling CORS, `X-Request-ID` tracing, 10-field validation, SHA-256 LRU caching, Flask HTTP calls (`axios`, 10s timeout), `Object.hasOwn` template allow-listing, SQLite persistence, and `/recommendations/stats` + `/feedback`. |
| **`ml-service/`** | Flask 3.1 service loading the frozen `workout_pipeline.joblib` at startup, running independent validation, predicting the workout split, and solving the 4-meal Linear Program over `data/foods.json`. |
| **SQLite (`node:sqlite`)** | Zero-daemon embedded database (`backend/data/recommendations.db` locally; `:memory:` in tests) storing `recommendations` and `plan_feedback`. |

---

## Project structure

```text
Workout-and-diet-recommendation-system/
├── backend/
│   ├── app.js                       # Express 5 app factory, tracing, LRU cache, /predict, /feedback, /stats, /health
│   ├── cache.js                     # LRUCache (500 entries, 1h TTL) and SHA-256 buildCacheKey()
│   ├── db.js                        # node:sqlite wrapper: recommendations & plan_feedback schema, stats queries
│   ├── package.json                 # Node >= 22.9, Express 5, axios, cors, node --test
│   ├── .env.example                 # PORT, ML_SERVICE_URL, CORS_ORIGIN, DB_PATH
│   └── test/
│       ├── app.test.js              # 58 tests: 10-field validation, 12 plans, LRU cache, SQLite feedback/stats, tracing, ML errors
│       ├── cors.test.js             # 3 tests: CORS_ORIGIN allow/block/preflight behavior
│       └── ml-unavailable.test.js   # 1 test: closed ML port -> 500 Prediction failed, /health stays 200
├── frontend/
│   ├── index.html                   # Vite HTML shell
│   ├── vite.config.js               # React + React Compiler + Tailwind CSS v4 Vite config
│   ├── eslint.config.js             # ESLint flat config (recommended + react-hooks + react-refresh)
│   ├── public/favicon.svg           # Geometric editorial SVG icon
│   ├── .env.example                 # VITE_API_URL
│   └── src/
│       ├── main.jsx                 # Self-hosted DM Sans (400/500/700) & Bebas Neue imports
│       ├── index.css                # Warm paper canvas (#F5F3EE), charcoal ink (#161616), .font-display
│       ├── App.jsx                  # Flex shell: Header, WorkoutForm, Footer
│       ├── services/api.js          # getWorkoutPlan() and submitPlanFeedback()
│       └── components/
│           ├── layout/
│           │   ├── Header.jsx       # Swiss editorial masthead
│           │   ├── Footer.jsx       # Legal notice bar with Terms & Privacy triggers
│           │   └── LegalModal.jsx   # Accessible Terms of Service & Privacy Policy modal
│           ├── features/workout/
│           │   ├── WorkoutForm.jsx  # 12-col asymmetric layout, 10 inputs, validation, Load Sample Profile
│           │   ├── Results.jsx      # Standby view, ResultsSkeleton, or live PlanHero + cards + FeedbackCard
│           │   ├── ResultsSkeleton.jsx # Shimmer-free flat skeleton matching PlanHero, WorkoutCard, DietCard
│           │   ├── PlanHero.jsx     # Plan title, message, modelVersion metadata
│           │   ├── WorkoutCard.jsx / WorkoutList.jsx  # 7-day table with DAY 01..07 & REST tags
│           │   ├── DietCard.jsx / DietList.jsx        # BMR/TDEE/Target strip, macro targets, 4-meal gram breakdown
│           │   └── FeedbackCard.jsx # 1-5 rating stars, difficulty pills, completed-week toggle
│           └── ui/
│               ├── Button.jsx / ErrorAlert.jsx / InputField.jsx / SelectField.jsx
├── ml-service/
│   ├── workout_ml.py                # 8-feature schema, 12 PLANS, validation, encoders, CV select_model()
│   ├── diet_optimizer.py            # Mifflin-St Jeor BMR/TDEE, macro targets, HiGHS LP meal solver + fallback
│   ├── ml_api.py                    # Flask app factory, X-Request-ID hooks, /ml-predict, /health
│   ├── generate_synthetic_data.py   # 5,000-row correlated synthetic generator with ~7% boundary noise
│   ├── train_model.py               # Validate -> dedupe -> 80/20 split -> 5-fold CV -> save joblib & metadata
│   ├── evaluate_model.py            # Label audit, held-out metrics, permutation importance, input sweeps
│   ├── data/
│   │   ├── synthetic_workout_plans.csv # Committed 5,000-row dataset (seed=42)
│   │   └── foods.json               # 48 Indian & global whole foods (breakfast, lunch, snack, dinner)
│   ├── artifacts/
│   │   ├── workout_pipeline.joblib  # Frozen ColumnTransformer + RandomForestClassifier pipeline
│   │   └── model_metadata.json      # Model version, CV scores, feature list, dataset SHA-256
│   ├── reports/evaluation_results.json # Held-out scores, confusion matrix, permutation importance
│   ├── DATASET_CARD.md              # Synthetic data generation & class distribution card
│   ├── MODEL_EVALUATION.md          # Model selection, held-out results & permutation importance report
│   ├── requirements.txt             # Pinned Flask, scikit-learn, scipy, numpy, pandas, joblib
│   ├── requirements-dev.txt         # + pytest
│   └── tests/
│       ├── conftest.py              # Adds ml-service/ to sys.path
│       ├── test_api.py              # 46 tests: Flask validation, nutrition payload, X-Request-ID, 503 guards, no CORS
│       ├── test_data.py             # 17 tests: 5,000-row reproducibility, validation errors, dedupe, split
│       ├── test_diet_optimizer.py   # 14 tests: catalog completeness, BMR/TDEE, 1200 floor, LP bounds, diet filtering, fallback
│       └── test_training.py         # 10 tests: training reproducibility, round-trip, parsimony selection, permutation importance
├── .gitattributes                   # Preserves \n CSV line endings and binary .joblib files
└── .gitignore                       # Ignores node_modules, venvs, dist, *.db, backend/data/
```

---

## The data model

SQLite persistence (`backend/db.js` via `node:sqlite`) stores every generated recommendation and any linked post-plan user feedback using foreign-key enforcement (`PRAGMA foreign_keys = ON`):

```mermaid
erDiagram
  RECOMMENDATION ||--o{ PLAN_FEEDBACK : "receives"
  RECOMMENDATION {
    TEXT id PK "UUID v4"
    TEXT request_id "X-Request-ID trace UUID"
    TEXT inputs_json "Normalized 10-field JSON"
    TEXT predicted_plan "One of 12 canonical WORKOUT_PLANS keys"
    TEXT nutrition_json "BMR, TDEE, macros_g, 4-meal LP breakdown"
    TEXT model_version "e.g. v2-random_forest-0e9c0216"
    TEXT created_at "ISO-8601 UTC timestamp"
  }
  PLAN_FEEDBACK {
    TEXT id PK "UUID v4"
    TEXT recommendation_id FK "References RECOMMENDATION(id)"
    INTEGER rating "Integer 1 to 5"
    TEXT difficulty "too_easy | just_right | too_hard"
    INTEGER completed_week "0 or 1 (boolean)"
    TEXT created_at "ISO-8601 UTC timestamp"
  }
```

---

## What happens when a user generates a plan

| # | Step | Technique |
|---|---|---|
| 1 | `WorkoutForm.jsx` collects all 10 inputs (or loads the one-click Sample Profile) and checks weight (`20–300`), height (`100–250`), integer age (`16–80`), and days (`3, 4, 5, 6`). | Client-side fail-fast validation; sets `loading = true` to display `ResultsSkeleton` and prevent duplicate requests. |
| 2 | `services/api.js` sends `POST /predict` to Express (`:3000`) with JSON payload. | Fetch wrapper maps network failures and non-2xx JSON errors into user-visible `ErrorAlert` messages. |
| 3 | Express `cors()` and tracing middleware run. | Reads incoming `X-Request-ID` or assigns `crypto.randomUUID()`; logs single-line JSON metrics on response finish. |
| 4 | `POST /predict` validates all 10 required fields, trims categories against allow-lists, parses finite numbers, and verifies integer rules. | Rejects invalid inputs with `400` before touching the cache or calling Flask. |
| 5 | Express computes `buildCacheKey(normalizedInputs)` (SHA-256 over sorted keys) and queries `LRUCache`. | On **HIT**: sets `X-Cache: HIT` and skips Flask (`ml_latency_ms: 0`). On **MISS**: sets `X-Cache: MISS` after querying Flask. |
| 6 | On cache miss, Express calls `POST http://127.0.0.1:5001/ml-predict` (`axios`, 10s timeout, forwarding `X-Request-ID`). | Service-to-service boundary with bounded latency and propagated trace ID. |
| 7 | Flask `predict()` validates the 10 fields independently, runs `build_features()` + `RandomForestClassifier` pipeline, and executes `build_nutrition_plan()`. | Same `compute_bmi()` function as training prevents training/serving skew; LP solver optimizes meal grams in `[50g, 250g]`. |
| 8 | Express checks `typeof plan === "string" && Object.hasOwn(WORKOUT_PLANS, plan)`, validates `model_version` and `nutrition`, and caches the result. | Strict prototype-safe allow-list guard prevents unexpected model strings or `Object.prototype` keys from reaching the UI. |
| 9 | Express generates a fresh `recommendationId`, inserts the row into SQLite `recommendations`, and returns `{ recommendationId, plan, modelVersion, workout, nutrition, diet, message }`. | Every prediction (including cache hits) receives a unique persistent ID for the feedback loop. |
| 10 | `Results.jsx` renders `PlanHero`, `WorkoutCard`, `DietCard`, and `FeedbackCard` (`key={result.recommendationId}`), which posts to `POST /recommendations/:id/feedback`. | Keyed mounting resets feedback UI state cleanly per recommendation without `useEffect` state resets. |

### Edge cases the tests cover

| Scenario | Behavior |
|---|---|
| Missing field or invalid category (`goal`, `experience`, `equipment`, `sex`, `activity_level`, `diet_type`) | `400` JSON error in both Express and Flask; zero ML requests sent by Express. |
| Non-numeric, boolean, `NaN`, `Infinity`, float `age`/`days_per_week`, or out-of-range measurements | `400` JSON error; numeric strings (e.g. `"72"`, `"175.5"`) are parsed cleanly. |
| Unknown plan, `"constructor"`, array plan, missing `nutrition`, or non-JSON ML response | Express catches and returns `500` `{"error": "Prediction failed"}` without leaking internals. |
| Flask unreachable, closed port, or 500/400 response | Express returns `500` `{"error": "Prediction failed"}`; `GET /health` remains `200`. |
| Missing, corrupt, or wrong-feature-schema `workout_pipeline.joblib` | Flask stays alive and returns `503` `{"error": "Model not loaded."}` on `/health` and `/ml-predict`. |
| Infeasible LP bounds on extreme biometrics (e.g. 290 kg Bulk or 400 kcal synthetic target) | `diet_optimizer.py` switches to deterministic proportional scaling clamped to `[50g, 250g]` (`solver: "fallback"`). |
| Repeated identical normalized inputs within 1 hour | `X-Cache: HIT` skips Flask, increments `/health` `cache.hits`, and still persists a distinct `recommendationId`. |
| Invalid feedback (`rating` outside 1–5, float rating, invalid `difficulty`, non-boolean `completed_week`) | `400` JSON error from `POST /recommendations/:id/feedback`. |
| Feedback submitted for unknown `recommendationId` | `404` `{"error": "Recommendation not found."}`. |

---

## Topic map: where each concept lives

| Concept | Where |
|---|---|
| ML schema, 12 plans, encoders & CV parsimony selector | [`ml-service/workout_ml.py`](ml-service/workout_ml.py) |
| Synthetic 5,000-row generator & ~7% boundary noise | [`ml-service/generate_synthetic_data.py`](ml-service/generate_synthetic_data.py) |
| Model training, artifact serialization & metadata | [`ml-service/train_model.py`](ml-service/train_model.py), [`ml-service/artifacts/model_metadata.json`](ml-service/artifacts/model_metadata.json) |
| Held-out evaluation, permutation importance & sweeps | [`ml-service/evaluate_model.py`](ml-service/evaluate_model.py), [`ml-service/reports/evaluation_results.json`](ml-service/reports/evaluation_results.json) |
| BMR/TDEE, macro engine & SciPy HiGHS LP meal optimizer | [`ml-service/diet_optimizer.py`](ml-service/diet_optimizer.py) |
| 48-item Indian & global whole-food nutrition catalog | [`ml-service/data/foods.json`](ml-service/data/foods.json) |
| Three-layer input validation | [`WorkoutForm.jsx`](frontend/src/components/features/workout/WorkoutForm.jsx), [`backend/app.js`](backend/app.js), [`ml-service/ml_api.py`](ml-service/ml_api.py) |
| SHA-256 LRU cache (500 entries, 1h TTL) | [`backend/cache.js`](backend/cache.js) |
| `X-Request-ID` tracing & structured JSON logging | [`backend/app.js`](backend/app.js), [`ml-service/ml_api.py`](ml-service/ml_api.py) |
| SQLite persistence & closed-loop feedback stats | [`backend/db.js`](backend/db.js), [`backend/app.js`](backend/app.js) |
| Editorial Swiss UI, Sample Profile demo & skeleton loader | [`WorkoutForm.jsx`](frontend/src/components/features/workout/WorkoutForm.jsx), [`Results.jsx`](frontend/src/components/features/workout/Results.jsx), [`ResultsSkeleton.jsx`](frontend/src/components/features/workout/ResultsSkeleton.jsx), [`FeedbackCard.jsx`](frontend/src/components/features/workout/FeedbackCard.jsx) |
| Terms of Service & Privacy Policy modals | [`Footer.jsx`](frontend/src/components/layout/Footer.jsx), [`LegalModal.jsx`](frontend/src/components/layout/LegalModal.jsx) |

---

## Machine learning pipeline & evaluation

- **8 Input Features:** `Weight`, `Height`, `BMI` (derived via `compute_bmi`), `Age` (`16–80`), `DaysPerWeek` (`3 | 4 | 5 | 6`), `Goal` (`Cut | Bulk | Maintain`), `Experience` (`Beginner | Intermediate | Advanced`), and `Equipment` (`gym | dumbbells | bodyweight`).
- **12 Canonical Workout Plans:** `LowImpact_FatLoss`, `JointSafe_Strength`, `Calisthenics_Beginner`, `Calisthenics_Advanced`, `FullBody_Cut`, `FullBody_Bulk`, `FullBody_Maintain`, `UpperLower_Cut`, `UpperLower_Bulk`, `UpperLower_Maintain`, `PushPullLegs_Bulk`, and `PushPullLegs_Cut`.
- **Non-Deterministic Synthetic Dataset:** 5,000 correlated profiles (`seed=42`, SHA-256 `0e9c0216b11fde2351f8c7c2446e3621e76d5cdd4056aca0008fad6ffee5cbe9`, 0 exact duplicates) labeled via interacting biometric/constraint rules with ~7% boundary noise on borderline profiles (`BMI` 28–32, `Age` 51–59, adjacent day/experience tiers), then split 80/20 stratified (`4,000` train / `1,000` test).
- **Model Selection:** 5-fold stratified CV on the 4,000-row training split compares baselines and learned models ordered by complexity (`decision_tree < logistic_regression < random_forest < gradient_boosting`). Because `random_forest` (`0.9161`) is within `TIE_TOLERANCE = 0.005` of `gradient_boosting` (`0.9172`), parsimony selects **`RandomForestClassifier`** (`v2-random_forest-0e9c0216`).

### Candidate Model Comparison

| Candidate | Type | 5-Fold CV Macro-F1 | 5-Fold CV Accuracy | Held-Out Macro-F1 | Held-Out Accuracy |
|---|---|---|---|---|---|
| `dummy_most_frequent` | baseline | `0.0218 ± 0.0001` | `0.1505 ± 0.0006` | — | — |
| `dummy_stratified` | baseline | `0.0756 ± 0.0132` | `0.0890 ± 0.0130` | `0.0770` | `0.0930` |
| `rule_lookup` (`RuleBasedClassifier`) | baseline | `0.7943 ± 0.0130` | `0.7975 ± 0.0117` | `0.7891` | `0.7920` |
| `logistic_regression` | learned | `0.8365 ± 0.0085` | `0.8308 ± 0.0102` | — | — |
| `decision_tree` | learned | `0.8439 ± 0.0211` | `0.8498 ± 0.0200` | — | — |
| **`random_forest` (Selected)** | learned | **`0.9161 ± 0.0084`** | **`0.9197 ± 0.0095`** | **`0.9244`** | **`0.9270`** |
| `gradient_boosting` | learned | `0.9172 ± 0.0079` | `0.9225 ± 0.0095` | — | — |

### Held-Out Permutation Importance (1,000 test rows, `n_repeats=10`)

| Feature | Macro-F1 Drop (mean ± std) | Interpretation |
|---|---|---|
| `Goal` | `0.4833 ± 0.0094` | Primary split & Cut/Bulk/Maintain discriminator |
| `DaysPerWeek` | `0.3290 ± 0.0153` | Drives FullBody (3d) vs UpperLower (4d) vs PPL (5–6d) |
| `Equipment` | `0.2465 ± 0.0092` | Routes `bodyweight` users to Calisthenics splits |
| `BMI` | `0.2074 ± 0.0079` | Joint-safe / low-impact override (`BMI >= 30.0`) |
| `Experience` | `0.1559 ± 0.0108` | Separates Beginner vs Intermediate/Advanced tiers |
| `Age` | `0.0943 ± 0.0052` | Joint-safe override (`Age >= 55` & `BMI`/`Age` interaction) |
| `Weight` / `Height` (individual) | `-0.0011` / `-0.0014` | Signal captured directly by derived `BMI`; grouped `Weight+Height+BMI` drop is `0.2123 ± 0.0094` |

Full details are documented in [`ml-service/DATASET_CARD.md`](ml-service/DATASET_CARD.md) and [`ml-service/MODEL_EVALUATION.md`](ml-service/MODEL_EVALUATION.md).

---

## Dynamic nutrition & linear-programming meal optimizer

Implemented in [`ml-service/diet_optimizer.py`](ml-service/diet_optimizer.py) using [`ml-service/data/foods.json`](ml-service/data/foods.json):

1. **BMR & TDEE:** Mifflin-St Jeor equation (`10 * weight + 6.25 * height - 5 * age + (5 if male else -161)`) multiplied by activity level (`sedentary: 1.2`, `light: 1.375`, `moderate: 1.55`, `active: 1.725`).
2. **Calorie & Macro Targets:** `Cut` (`TDEE - 450`), `Bulk` (`TDEE + 350`), `Maintain` (`TDEE`), floored at `1200 kcal`. Protein is `2.0 g/kg` (`Cut`) or `1.8 g/kg` (`Bulk`/`Maintain`), fat is `0.8 g/kg`, and carbohydrates fill remaining calories floored at `50 g`.
3. **Food Selection & HiGHS LP Solver:** Filters the 48-food Indian & global whole-food catalog strictly by `diet_type` (`veg`, `eggetarian`, `non_veg`), picks 2 balanced items per slot (`breakfast`, `lunch`, `snack`, `dinner`), and solves `scipy.optimize.linprog(..., method="highs")` for serving weights bounded in `50g–250g`, minimizing weighted L1 calorie and macro deviations while keeping calories within `[0.85, 1.15]` and protein `>= 0.85` of target.
4. **Deterministic Fallback:** If `linprog` encounters an infeasible target on extreme biometrics, serving weights scale proportionally to `target_calories` and clamp to `[50g, 250g]` (`solver: "fallback"`), ensuring `/ml-predict` never fails on extreme edge inputs.

---

## Performance, caching, persistence & tracing

| Mechanism | Implementation | Operational Behavior |
|---|---|---|
| **SHA-256 LRU Cache** | `backend/cache.js` (`LRUCache`, max `500`, TTL `3600000 ms`) | Keys normalized 10-field inputs via sorted-key SHA-256; sets `X-Cache: HIT | MISS`; exposes `{ hits, misses, size }` on `GET /health`. |
| **Request Tracing** | Middleware in `backend/app.js` & hooks in `ml-service/ml_api.py` | Accepts or generates `X-Request-ID` UUID, forwards it on Express → Flask `axios` calls, attaches it to responses, and emits single-line JSON logs (`request_id`, `service`, `ml_latency_ms`, `cache_status`, `status_code`). |
| **SQLite Persistence** | `backend/db.js` (`node:sqlite` `DatabaseSync`) | Stores every prediction in `recommendations` and feedback in `plan_feedback` locally (`backend/data/recommendations.db`, git-ignored); tests use `:memory:`. |

---

## API reference

| Method | Endpoint | Service | Description |
|---|---|---|---|
| `POST` | `/predict` | Express (`:3000`) | Validates 10 inputs, checks LRU cache, calls Flask on miss, persists to SQLite, returns `{ recommendationId, plan, modelVersion, workout, nutrition, diet, message }`. |
| `POST` | `/recommendations/:id/feedback` | Express (`:3000`) | Validates `rating` (`1..5`), `difficulty` (`too_easy \| just_right \| too_hard`), and `completed_week` (`boolean`); inserts into `plan_feedback`. |
| `GET` | `/recommendations/stats` | Express (`:3000`) | Returns `{ total_recommendations, total_feedback, average_rating, difficulty_breakdown }`. |
| `GET` | `/health` | Express (`:3000`) | Returns `{ status: "ok", cache: { hits, misses, size } }`. |
| `POST` | `/ml-predict` | Flask (`:5001`) | Internal endpoint validating 10 inputs and returning `{ plan, model_version, nutrition }`. |
| `GET` | `/health` | Flask (`:5001`) | Returns `{ status: "ok", model_version }` or `503` if model loading failed. |

| Status Code | Meaning |
|---|---|
| `200` | Successful prediction, stats lookup, or health check |
| `201` | Feedback recorded (`POST /recommendations/:id/feedback`) |
| `204` | CORS preflight succeeded (Express) |
| `400` | Malformed JSON, missing field, invalid category, or out-of-range / non-integer number |
| `404` | Recommendation ID not found when submitting feedback |
| `500` | Express: ML service unreachable, timeout, bad ML payload, or unexpected error (`{"error":"Prediction failed"}`) |
| `503` | Flask: model missing, corrupt, or failed schema contract check (`{"error":"Model not loaded."}`) |

---

## Environment variables

**Backend (`backend/.env`, loaded automatically by `npm start` / `npm run dev`)**

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Express HTTP port |
| `ML_SERVICE_URL` | `http://127.0.0.1:5001` | Base URL of the Flask ML & LP service |
| `CORS_ORIGIN` | unset (allows `*`) | Comma-separated allowed browser origins (`.env.example` sets Vite `:5173` origins) |
| `DB_PATH` | `backend/data/recommendations.db` | Local SQLite database file path (use `:memory:` for tests) |

**ML Service (`ml-service/`, shell environment)**

| Variable | Default | Purpose |
|---|---|---|
| `MODEL_PATH` | `artifacts/workout_pipeline.joblib` | Trained scikit-learn pipeline artifact path |
| `METADATA_PATH` | `artifacts/model_metadata.json` | Metadata JSON path for `model_version` |
| `PORT` | `5001` | Flask dev server port |

**Frontend (`frontend/.env.local`, read by Vite)**

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://127.0.0.1:3000` | Express API base URL (no trailing slash) |

---

## Automated tests

| Suite | Command | Result | What It Proves |
|---|---|---|---|
| **ML Service (`pytest`)** | `cd ml-service && python -m pytest -q` | **87 passed** | `test_api.py` (46): 10-field validation, `nutrition` & `model_version` shape, `X-Request-ID` tracing, `503` model guards, no CORS, exact routes. `test_data.py` (17): 5,000-row CSV reproducibility, 12 validation failure modes, dedupe, stratified split. `test_diet_optimizer.py` (14): 48-food catalog, BMR/TDEE, `1200 kcal` floor, `linprog` `50g–250g` bounds, `veg`/`eggetarian` filtering, extreme-biometric fallback. `test_training.py` (10): reproducibility, joblib round-trip, `random_forest` parsimony selection, held-out permutation importance & sweeps. |
| **Backend (`node:test`)** | `cd backend && npm test` | **62 passed** | `app.test.js` (58): 10-field validation, all 12 × 7-day plan mappings, SHA-256 LRU hit/miss/eviction/TTL, SQLite persistence, feedback `201/400/404`, `/recommendations/stats`, `X-Request-ID` forwarding, ML failure resilience. `cors.test.js` (3): origin allow/block/preflight. `ml-unavailable.test.js` (1): closed ML port → `500`, `/health` stays `200`. |
| **Frontend (`eslint` + `vite build`)** | `cd frontend && npm run lint && npm run build` | **0 lint errors, clean build** | ESLint flat config (`react-hooks`, `react-refresh`) passes with 0 errors; Vite 8 builds 39 modules cleanly (`dist/`). |

---

## Design decisions

- **Three decoupled services (`React`, `Express`, `Flask`):** Keeps scikit-learn and SciPy in Python while isolating HTTP caching, SQLite persistence, and API gateway concerns in Node.js, at the cost of running three local processes and validating inputs at each boundary.
- **`RandomForestClassifier` via pre-declared `TIE_TOLERANCE = 0.005`:** Parallel bagging (`0.9161` CV macro-F1) ties sequential `GradientBoostingClassifier` (`0.9172`) within tolerance and generalizes slightly better on the untouched held-out set (`0.9244` vs `0.9160` macro-F1) with fewer sensitive hyperparameters.
- **Synthetic data + SQLite feedback loop:** Because no real-world coached outcome dataset exists yet, the 5,000-row dataset tests a realistic noisy classification boundary (~7% label flips) while `recommendations` and `plan_feedback` establish the schema needed to collect real adherence signals later.
- **Built-in `node:sqlite`:** Provides zero-dependency ACID persistence using Node 22+'s native SQLite bindings without requiring a separate database daemon or native C++ compilation.
- **LP optimization with deterministic fallback:** Using `scipy.optimize.linprog` (`highs`) satisfies calorie and macro constraints analytically within `50g–250g` serving bounds, while proportional clamping ensures extreme user inputs never cause a `500` error.
- **`Object.hasOwn(WORKOUT_PLANS, planName)` allow-list:** Prevents prototype-chain keys (such as `"constructor"`) or unexpected model strings from indexing into `WORKOUT_PLANS`.

---

## Future improvements

- Retrain the workout classifier on anonymized real user adherence and `plan_feedback` outcomes collected via SQLite.
- Add React component and integration tests (e.g., Vitest + Testing Library) covering `WorkoutForm`, `ResultsSkeleton`, `FeedbackCard`, and `LegalModal`.
- Add a JSON 404 catch-all handler and rate-limiting / `helmet` middleware in Express before any non-local deployment.
- Serve Flask behind a production WSGI server (e.g., Gunicorn / Waitress) and add CI workflows for all three test suites.

---

**Mohammed Saqhib Uddin Khan** — Information Science and Engineering Student ·
[GitHub](https://github.com/mosaqhibkhan) ·
[LinkedIn](https://www.linkedin.com/in/mohammed-saqhib-uddin-khan)
