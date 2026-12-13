const SLOT_LABELS = {
  breakfast: "01 / Breakfast",
  lunch: "02 / Lunch",
  snack: "03 / Snack",
  dinner: "04 / Dinner",
};

const DietList = ({ nutrition, diet }) => {
  if (!nutrition) return null;

  const {
    bmr,
    tdee,
    target_calories: targetCalories,
    macros_g: macros,
    meals,
    totals,
    solver,
  } = nutrition;

  return (
    <div>
      {/* BMR / TDEE / Target Calories */}
      <div className="grid grid-cols-3 gap-3 border-b border-[#D6D2C9] px-6 py-4">
        <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5] p-3 text-center">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C5A55]">
            BMR
          </div>
          <div className="mt-1 text-lg font-bold text-[#161616] tabular-nums">
            {Math.round(bmr)}
          </div>
          <div className="font-mono text-[10px] text-[#5C5A55]">kcal/day</div>
        </div>

        <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5] p-3 text-center">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#5C5A55]">
            TDEE
          </div>
          <div className="mt-1 text-lg font-bold text-[#161616] tabular-nums">
            {Math.round(tdee)}
          </div>
          <div className="font-mono text-[10px] text-[#5C5A55]">kcal/day</div>
        </div>

        <div className="rounded-[2px] border border-[#1F4D3A] bg-[#E6EDE9] p-3 text-center">
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#1F4D3A]">
            Target
          </div>
          <div className="mt-1 text-lg font-bold text-[#1F4D3A] tabular-nums">
            {Math.round(targetCalories)}
          </div>
          <div className="font-mono text-[10px] text-[#1F4D3A]">kcal/day</div>
        </div>
      </div>

      {/* Daily Macro Targets (g) */}
      <div className="border-b border-[#D6D2C9] px-6 py-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#5C5A55]">
            Daily Macro Targets
          </span>
          {solver && (
            <span className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#5C5A55]">
              {solver === "linprog" ? "LP Optimized" : "Scaled Fallback"}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5] px-3 py-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C5A55]">
              Protein
            </div>
            <div className="font-bold text-[#1F4D3A] tabular-nums">
              {macros.protein} g
            </div>
          </div>
          <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5] px-3 py-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C5A55]">
              Carbs
            </div>
            <div className="font-bold text-[#161616] tabular-nums">
              {macros.carbs} g
            </div>
          </div>
          <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5] px-3 py-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#5C5A55]">
              Fat
            </div>
            <div className="font-bold text-[#161616] tabular-nums">
              {macros.fat} g
            </div>
          </div>
        </div>
      </div>

      {/* 4-Meal Gram-Portioned Breakdown */}
      <div className="divide-y divide-[#D6D2C9]">
        {meals.map((meal) => (
          <div key={meal.slot} className="px-6 py-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#1F4D3A]">
                {SLOT_LABELS[meal.slot] || meal.slot}
              </span>
              <span className="font-mono text-xs text-[#5C5A55] tabular-nums">
                {Math.round(meal.totals.calories)} kcal / {meal.totals.protein}g P
              </span>
            </div>

            <ul className="space-y-1.5">
              {meal.items.map((item) => (
                <li
                  key={item.name}
                  className="flex flex-col justify-between gap-1 text-sm text-[#161616] sm:flex-row sm:items-baseline sm:gap-3"
                >
                  <span>
                    <span className="font-medium">{item.name}</span>{" "}
                    <span className="font-mono text-xs font-semibold text-[#1F4D3A] tabular-nums">
                      ({Math.round(item.grams)} g)
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-[#5C5A55] tabular-nums">
                    {Math.round(item.calories)} kcal / {item.protein}P {item.carbs}C {item.fat}F
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Achieved Totals + Guidance */}
      <div className="space-y-1.5 border-t border-[#D6D2C9] bg-[#EFECE5] px-6 py-4 text-xs text-[#5C5A55]">
        {totals && (
          <div className="font-mono text-[#161616] tabular-nums">
            <span className="font-bold uppercase tracking-[0.08em] text-[#1F4D3A]">
              Plan Totals:
            </span>{" "}
            {Math.round(totals.calories)} kcal / {totals.protein}g P / {totals.carbs}g C / {totals.fat}g F
          </div>
        )}
        {diet?.Hydration && (
          <div>
            <span className="font-semibold text-[#161616]">Hydration:</span>{" "}
            {diet.Hydration}
          </div>
        )}
        {diet?.Avoid && (
          <div>
            <span className="font-semibold text-[#161616]">Limit:</span>{" "}
            {diet.Avoid}
          </div>
        )}
      </div>
    </div>
  );
};

export default DietList;
