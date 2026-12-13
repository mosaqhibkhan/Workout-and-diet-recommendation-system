"""
Generate the SYNTHETIC non-deterministic dataset used by the training pipeline.

THIS IS NOT REAL-WORLD FITNESS DATA. No person, coach or study is behind it.
See DATASET_CARD.md.

  * Height:      Normal(168, 10) cm clipped to [140, 210], rounded to 1 decimal
  * BMI_target:  Normal(25.2, 4.8) clipped to [16.5, 42.0] -> Weight derived realistically
  * BMI:         compute_bmi(Weight, Height), rounded to 2 decimals
  * Age:         Normal(35, 13) clipped to [16, 75] as int
  * DaysPerWeek: {3, 4, 5, 6}
  * Goal:        {Cut, Bulk, Maintain}
  * Experience:  {Beginner, Intermediate, Advanced}
  * Equipment:   {gym, dumbbells, bodyweight}
  * Plan:        Interacting biometric + constraint rules with ~7% realistic
                 boundary noise on borderline profiles.

Usage:  python generate_synthetic_data.py [--rows 5000] [--seed 42]
"""

import argparse

import numpy as np
import pandas as pd

from workout_ml import (
    DATA_PATH, DAYS_PER_WEEK, EXPERIENCES, EQUIPMENT, FEATURES, GOALS,
    RANDOM_SEED, TARGET, compute_bmi, true_rule_plan,
)


def _borderline_alternatives(w, h, age, days, goal, exp, eq, clean_plan):
    """Return plausible adjacent workout plans for borderline profiles."""
    bmi = float(compute_bmi(w, h))
    alts = []

    # Joint-safety / low-impact boundary: BMI 28.0..32.0 or Age 51..59
    if 28.0 <= bmi <= 32.0 or 51 <= age <= 59 or (26.8 <= bmi <= 29.5 and 48 <= age <= 54):
        if clean_plan in ("LowImpact_FatLoss", "JointSafe_Strength"):
            # Could have stayed on standard split instead of joint-safe
            if eq == "bodyweight":
                alts.append("Calisthenics_Beginner" if exp == "Beginner" else "Calisthenics_Advanced")
            elif days == 3:
                alts.append(f"FullBody_{goal}")
            elif days == 4 or exp == "Beginner" or goal == "Maintain":
                alts.append(f"UpperLower_{goal}")
            else:
                alts.append(f"PushPullLegs_{goal}")
        else:
            alts.append("LowImpact_FatLoss" if goal == "Cut" else "JointSafe_Strength")

    # Bodyweight experience boundary (Beginner <-> Intermediate)
    if eq == "bodyweight" and exp in ("Beginner", "Intermediate"):
        other = "Calisthenics_Advanced" if clean_plan == "Calisthenics_Beginner" else "Calisthenics_Beginner"
        alts.append(other)

    # Adjacent DaysPerWeek / Experience boundaries for non-joint-safe equipment plans
    if eq != "bodyweight" and clean_plan not in ("LowImpact_FatLoss", "JointSafe_Strength"):
        if days == 3:
            alts.append(f"UpperLower_{goal}")
        elif days == 4:
            alts.append(f"FullBody_{goal}")
            if exp != "Beginner" and goal != "Maintain":
                alts.append(f"PushPullLegs_{goal}")
        else:  # days in (5, 6)
            if clean_plan.startswith("PushPullLegs_"):
                alts.append(f"UpperLower_{goal}")
            elif clean_plan.startswith("UpperLower_") and exp == "Beginner" and goal != "Maintain":
                alts.append(f"PushPullLegs_{goal}")
            elif clean_plan == "UpperLower_Maintain":
                alts.append("FullBody_Maintain")

    # Remove clean_plan duplicates
    return [a for a in dict.fromkeys(alts) if a != clean_plan]


def generate(n_rows=5000, seed=RANDOM_SEED):
    rng = np.random.default_rng(seed)

    height = np.round(np.clip(rng.normal(168.0, 10.0, n_rows), 140.0, 210.0), 1)
    bmi_target = np.clip(rng.normal(25.2, 4.8, n_rows), 16.5, 42.0)
    weight = np.round(np.clip(bmi_target * (height / 100.0) ** 2, 35.0, 220.0), 1)
    bmi = compute_bmi(weight, height)

    age = np.rint(np.clip(rng.normal(35.0, 13.0, n_rows), 16, 75)).astype(int)
    days_per_week = rng.choice(DAYS_PER_WEEK, size=n_rows, p=[0.28, 0.28, 0.24, 0.20]).astype(int)
    goal = rng.choice(GOALS, size=n_rows)
    experience = rng.choice(EXPERIENCES, size=n_rows, p=[0.35, 0.40, 0.25])
    equipment = rng.choice(EQUIPMENT, size=n_rows, p=[0.50, 0.30, 0.20])

    clean_plans = [
        true_rule_plan(w, h, a, d, g, e, eq)
        for w, h, a, d, g, e, eq in zip(weight, height, age, days_per_week, goal, experience, equipment)
    ]

    # Inject ~7% realistic boundary noise on borderline profiles.
    candidates_per_row = [
        _borderline_alternatives(w, h, a, d, g, e, eq, cp)
        for w, h, a, d, g, e, eq, cp in zip(
            weight, height, age, days_per_week, goal, experience, equipment, clean_plans
        )
    ]
    borderline_idx = [i for i, alts in enumerate(candidates_per_row) if alts]
    target_flips = min(len(borderline_idx), int(round(0.07 * n_rows)))
    flip_indices = set(rng.choice(borderline_idx, size=target_flips, replace=False).tolist())

    final_plans = []
    for i, cp in enumerate(clean_plans):
        if i in flip_indices:
            alts = candidates_per_row[i]
            final_plans.append(str(rng.choice(alts)))
        else:
            final_plans.append(cp)

    df = pd.DataFrame({
        "Weight": weight.astype(float),
        "Height": height.astype(float),
        "BMI": bmi.astype(float),
        "Age": age.astype(int),
        "DaysPerWeek": days_per_week.astype(int),
        "Goal": goal,
        "Experience": experience,
        "Equipment": equipment,
        TARGET: final_plans,
    })
    return df[FEATURES + [TARGET]]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--rows", type=int, default=5000)
    parser.add_argument("--seed", type=int, default=RANDOM_SEED)
    parser.add_argument("--out", default=str(DATA_PATH))
    args = parser.parse_args()

    df = generate(args.rows, args.seed)
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    # Fixed line endings so the file (and its SHA-256) is identical on every OS.
    df.to_csv(args.out, index=False, lineterminator="\n")
    print(f"Wrote {len(df)} SYNTHETIC rows to {args.out}")


if __name__ == "__main__":
    main()
