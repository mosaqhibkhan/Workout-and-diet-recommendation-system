"""
Dynamic Macro & Linear-Programming Meal Optimizer.

Computes Mifflin-St Jeor BMR, activity-adjusted TDEE, goal-based target
calories (floored at 1200 kcal), target protein/carbs/fat in grams, and solves
a bounded Linear Program via scipy.optimize.linprog to portion 4 daily meals
(50g-250g per item) with a deterministic proportional-scaling fallback.
"""

import json
from pathlib import Path

import numpy as np
from scipy.optimize import linprog

FOODS_PATH = Path(__file__).resolve().parent / "data" / "foods.json"

SEXES = ["male", "female"]
ACTIVITY_LEVELS = ["sedentary", "light", "moderate", "active"]
ACTIVITY_FACTORS = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
}
DIET_TYPES = ["veg", "eggetarian", "non_veg"]
MEAL_SLOTS = ["breakfast", "lunch", "snack", "dinner"]

MIN_SERVING_G = 50.0
MAX_SERVING_G = 250.0


def load_foods(path=FOODS_PATH):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def calculate_bmr(weight_kg, height_cm, age, sex):
    """Mifflin-St Jeor BMR equation."""
    sex_offset = 5.0 if sex == "male" else -161.0
    return round(10.0 * float(weight_kg) + 6.25 * float(height_cm) - 5.0 * int(age) + sex_offset, 1)


def calculate_tdee(bmr, activity_level):
    return round(float(bmr) * ACTIVITY_FACTORS[activity_level], 1)


def calculate_targets(weight_kg, height_cm, age, sex, activity_level, goal):
    """Compute BMR, TDEE, goal-adjusted target calories (>=1200) and macro targets (g)."""
    bmr = calculate_bmr(weight_kg, height_cm, age, sex)
    tdee = calculate_tdee(bmr, activity_level)

    if goal == "Cut":
        raw_cal = tdee - 450.0
    elif goal == "Bulk":
        raw_cal = tdee + 350.0
    else:
        raw_cal = tdee

    target_calories = round(max(1200.0, raw_cal), 1)
    protein_g = round((2.0 if goal == "Cut" else 1.8) * float(weight_kg), 1)
    fat_g = round(0.8 * float(weight_kg), 1)
    carbs_g = round(max(50.0, (target_calories - (protein_g * 4.0 + fat_g * 9.0)) / 4.0), 1)

    return {
        "bmr": bmr,
        "tdee": tdee,
        "target_calories": target_calories,
        "macros_g": {
            "protein": protein_g,
            "carbs": carbs_g,
            "fat": fat_g,
        },
    }


def _select_candidates(foods, diet_type, goal):
    """
    Deterministically select 2 balanced foods per slot (1 high-protein anchor
    + 1 complementary carb/healthy-fat food) filtered strictly by diet_type.
    """
    allowed = [f for f in foods if diet_type in f["diet_types"]]
    by_slot = {slot: [f for f in allowed if f["slot"] == slot] for slot in MEAL_SLOTS}

    preferred_by_diet = {
        "veg": {
            "breakfast": ("Greek Yogurt (Low-Fat)", "Rolled Oats"),
            "lunch": ("Boiled Soya Chunks" if goal == "Cut" else "Paneer (Cottage Cheese)", "Whole Wheat Chapati (Roti)"),
            "snack": ("Whey Protein Isolate (Prepared)", "Banana" if goal == "Cut" else "Natural Peanut Butter"),
            "dinner": ("Soya Keema (Minced Soya)" if goal == "Cut" else "Grilled Tofu Tikka", "Cooked Quinoa"),
        },
        "eggetarian": {
            "breakfast": ("Whole Eggs (Boiled)", "Rolled Oats"),
            "lunch": ("Egg Curry (Egg Whites & Yolk)", "Cooked Brown Rice" if goal == "Bulk" else "Whole Wheat Chapati (Roti)"),
            "snack": ("Boiled Egg Whites", "Roasted Almonds" if goal == "Bulk" else "Banana"),
            "dinner": ("Egg Bhurji (Spiced Scrambled Eggs)", "Cooked Quinoa"),
        },
        "non_veg": {
            "breakfast": ("Egg Whites (Scrambled)" if goal == "Cut" else "Whole Eggs (Boiled)", "Rolled Oats"),
            "lunch": ("Grilled Chicken Breast", "Cooked Brown Rice"),
            "snack": ("Whey Protein Isolate (Prepared)", "Roasted Almonds" if goal == "Bulk" else "Banana"),
            "dinner": ("Lean Chicken Tikka" if goal == "Cut" else "Baked Salmon", "Cooked Quinoa"),
        },
    }

    selected = []
    for slot in MEAL_SLOTS:
        slot_foods = by_slot[slot]
        name_map = {f["name"]: f for f in slot_foods}
        p_name, c_name = preferred_by_diet[diet_type][slot]
        if p_name in name_map and c_name in name_map:
            selected.append(name_map[p_name])
            selected.append(name_map[c_name])
        else:
            # Deterministic fallback if a custom food list is passed in tests
            sorted_by_prot = sorted(slot_foods, key=lambda f: (-f["protein"], f["name"]))
            chosen = sorted_by_prot[:1]
            rem = [f for f in slot_foods if f not in chosen]
            if rem:
                chosen.append(sorted(rem, key=lambda f: (-f["carbs"], f["name"]))[0])
            selected.extend(chosen)
    return selected


def _format_meals(selected_foods, weights_g):
    meals_map = {slot: [] for slot in MEAL_SLOTS}
    total_cal = total_pro = total_carb = total_fat = 0.0

    for food, grams in zip(selected_foods, weights_g):
        g_rounded = round(float(grams), 1)
        scale = g_rounded / 100.0
        cal = round(food["calories"] * scale, 1)
        pro = round(food["protein"] * scale, 1)
        carb = round(food["carbs"] * scale, 1)
        fat = round(food["fat"] * scale, 1)

        total_cal += cal
        total_pro += pro
        total_carb += carb
        total_fat += fat

        meals_map[food["slot"]].append({
            "name": food["name"],
            "grams": g_rounded,
            "calories": cal,
            "protein": pro,
            "carbs": carb,
            "fat": fat,
        })

    meals = []
    for slot in MEAL_SLOTS:
        items = meals_map[slot]
        meals.append({
            "slot": slot,
            "items": items,
            "totals": {
                "calories": round(sum(i["calories"] for i in items), 1),
                "protein": round(sum(i["protein"] for i in items), 1),
                "carbs": round(sum(i["carbs"] for i in items), 1),
                "fat": round(sum(i["fat"] for i in items), 1),
            },
        })

    return meals, {
        "calories": round(total_cal, 1),
        "protein": round(total_pro, 1),
        "carbs": round(total_carb, 1),
        "fat": round(total_fat, 1),
    }


def optimize_meals(target_calories, macros_g, diet_type, goal, foods=None):
    """
    Solve bounded LP (50g-250g per item) with scipy.optimize.linprog to hit
    target calories and macro targets, with a deterministic proportional fallback.
    """
    foods = foods if foods is not None else load_foods()
    selected = _select_candidates(foods, diet_type, goal)
    n = len(selected)

    # Decision variables:
    #   x_0 .. x_{n-1}: serving size in 100g units, bounded in [0.5, 2.5] (50g..250g)
    #   dC+, dC-, dP+, dP-, dK+, dK-, dF+, dF- >= 0 (L1 slack variables)
    # Objective weights prioritize calorie match, then protein, then carbs and fat.
    c = np.concatenate([
        np.zeros(n),
        np.array([1.0, 1.0, 4.0, 6.0, 1.5, 1.5, 2.5, 2.5]),
    ])

    cal_vec = np.array([f["calories"] for f in selected], dtype=float)
    pro_vec = np.array([f["protein"] for f in selected], dtype=float)
    carb_vec = np.array([f["carbs"] for f in selected], dtype=float)
    fat_vec = np.array([f["fat"] for f in selected], dtype=float)

    # Equality constraints: achieved - d+ + d- = target
    A_eq = np.zeros((4, n + 8))
    b_eq = np.array([
        float(target_calories),
        float(macros_g["protein"]),
        float(macros_g["carbs"]),
        float(macros_g["fat"]),
    ])
    for row_idx, vec in enumerate([cal_vec, pro_vec, carb_vec, fat_vec]):
        A_eq[row_idx, :n] = vec
        A_eq[row_idx, n + 2 * row_idx] = -1.0
        A_eq[row_idx, n + 2 * row_idx + 1] = 1.0

    # Inequality constraints: keep calories within [0.85, 1.15] and protein >= 0.85 * target
    A_ub = np.zeros((3, n + 8))
    b_ub = np.zeros(3)
    # cal <= 1.15 * target
    A_ub[0, :n] = cal_vec
    b_ub[0] = 1.15 * float(target_calories)
    # -cal <= -0.85 * target
    A_ub[1, :n] = -cal_vec
    b_ub[1] = -0.85 * float(target_calories)
    # -pro <= -0.85 * target_protein
    A_ub[2, :n] = -pro_vec
    b_ub[2] = -0.85 * float(macros_g["protein"])

    bounds = [(MIN_SERVING_G / 100.0, MAX_SERVING_G / 100.0)] * n + [(0.0, None)] * 8

    res = linprog(c, A_ub=A_ub, b_ub=b_ub, A_eq=A_eq, b_eq=b_eq, bounds=bounds, method="highs")

    if res.success:
        weights_g = res.x[:n] * 100.0
        solver = "linprog"
    else:
        # Deterministic proportional-scaling fallback clamped to [50g, 250g]
        base_cal = float(np.sum(cal_vec)) or 1.0
        scale = float(target_calories) / base_cal
        weights_g = np.clip(np.full(n, 100.0 * scale), MIN_SERVING_G, MAX_SERVING_G)
        solver = "fallback"

    meals, totals = _format_meals(selected, weights_g)
    return {
        "diet_type": diet_type,
        "solver": solver,
        "meals": meals,
        "totals": totals,
    }


def build_nutrition_plan(weight, height, age, sex, activity_level, diet_type, goal, foods=None):
    targets = calculate_targets(weight, height, age, sex, activity_level, goal)
    meal_plan = optimize_meals(
        targets["target_calories"],
        targets["macros_g"],
        diet_type,
        goal,
        foods=foods,
    )
    return {
        **targets,
        **meal_plan,
    }
