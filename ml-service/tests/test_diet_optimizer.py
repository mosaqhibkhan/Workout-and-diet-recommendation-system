import pytest

from diet_optimizer import (
    ACTIVITY_FACTORS, DIET_TYPES, MAX_SERVING_G, MEAL_SLOTS, MIN_SERVING_G,
    build_nutrition_plan, calculate_bmr, calculate_targets, calculate_tdee,
    load_foods, optimize_meals,
)


def test_foods_catalog_completeness():
    foods = load_foods()
    assert len(foods) >= 40
    slots = {f["slot"] for f in foods}
    assert slots == set(MEAL_SLOTS)
    for diet in DIET_TYPES:
        for slot in MEAL_SLOTS:
            matches = [f for f in foods if f["slot"] == slot and diet in f["diet_types"]]
            assert len(matches) >= 2, f"Need >=2 foods for diet={diet}, slot={slot}"


def test_mifflin_st_jeor_bmr_and_tdee():
    assert calculate_bmr(72, 175, 28, "male") == round(10 * 72 + 6.25 * 175 - 5 * 28 + 5, 1)
    assert calculate_bmr(60, 165, 30, "female") == round(10 * 60 + 6.25 * 165 - 5 * 30 - 161, 1)
    for level, factor in ACTIVITY_FACTORS.items():
        assert calculate_tdee(1600, level) == round(1600 * factor, 1)


def test_calorie_targets_and_1200_floor():
    cut = calculate_targets(75, 175, 30, "male", "moderate", "Cut")
    bulk = calculate_targets(75, 175, 30, "male", "moderate", "Bulk")
    maintain = calculate_targets(75, 175, 30, "male", "moderate", "Maintain")
    assert cut["target_calories"] == round(cut["tdee"] - 450, 1)
    assert bulk["target_calories"] == round(bulk["tdee"] + 350, 1)
    assert maintain["target_calories"] == maintain["tdee"]
    assert cut["macros_g"]["protein"] == 150.0
    assert bulk["macros_g"]["protein"] == 135.0
    assert cut["macros_g"]["fat"] == 60.0

    # Small sedentary cut should floor at 1200 kcal and carbs >= 50g
    tiny = calculate_targets(42, 150, 65, "female", "sedentary", "Cut")
    assert tiny["target_calories"] == 1200.0
    assert tiny["macros_g"]["carbs"] >= 50.0


@pytest.mark.parametrize("diet_type", DIET_TYPES)
@pytest.mark.parametrize("goal", ["Cut", "Bulk", "Maintain"])
def test_linprog_solves_typical_profiles_within_serving_bounds(diet_type, goal):
    plan = build_nutrition_plan(75, 175, 28, "male", "moderate", diet_type, goal)
    assert plan["solver"] == "linprog"
    assert len(plan["meals"]) == 4
    assert [m["slot"] for m in plan["meals"]] == MEAL_SLOTS

    foods_by_name = {f["name"]: f for f in load_foods()}
    for meal in plan["meals"]:
        assert len(meal["items"]) == 2
        for item in meal["items"]:
            assert MIN_SERVING_G <= item["grams"] <= MAX_SERVING_G
            assert diet_type in foods_by_name[item["name"]]["diet_types"]

    # Calorie target achieved within LP constraint band [0.85, 1.15]
    ratio = plan["totals"]["calories"] / plan["target_calories"]
    assert 0.84 <= ratio <= 1.16


def test_diet_filtering_excludes_forbidden_foods():
    veg_plan = build_nutrition_plan(70, 172, 26, "female", "light", "veg", "Maintain")
    veg_names = [i["name"].lower() for m in veg_plan["meals"] for i in m["items"]]
    for forbidden in ("egg", "chicken", "salmon", "fish", "tuna", "prawn", "turkey"):
        assert all(forbidden not in n for n in veg_names)

    egg_plan = build_nutrition_plan(70, 172, 26, "male", "moderate", "eggetarian", "Bulk")
    egg_names = [i["name"].lower() for m in egg_plan["meals"] for i in m["items"]]
    for forbidden in ("chicken", "salmon", "fish", "tuna", "prawn", "turkey"):
        assert all(forbidden not in n for n in egg_names)


def test_deterministic_fallback_on_extreme_biometrics():
    # Extreme 290 kg Bulk requires ~5000+ kcal which exceeds 8x250g LP capacity -> clean fallback
    extreme = build_nutrition_plan(290, 200, 22, "male", "active", "veg", "Bulk")
    assert extreme["solver"] == "fallback"
    assert len(extreme["meals"]) == 4
    for meal in extreme["meals"]:
        for item in meal["items"]:
            assert MIN_SERVING_G <= item["grams"] <= MAX_SERVING_G

    # Tiny 22 kg profile -> fallback also remains bounded and valid
    tiny_lp = optimize_meals(400.0, {"protein": 40.0, "carbs": 50.0, "fat": 15.0}, "veg", "Cut")
    assert tiny_lp["solver"] == "fallback"
    for meal in tiny_lp["meals"]:
        for item in meal["items"]:
            assert MIN_SERVING_G <= item["grams"] <= MAX_SERVING_G
