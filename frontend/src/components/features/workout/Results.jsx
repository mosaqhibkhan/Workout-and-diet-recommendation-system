import PlanHero from "./PlanHero";
import WorkoutCard from "./WorkoutCard";
import DietCard from "./DietCard";
import FeedbackCard from "./FeedbackCard";
import ResultsSkeleton from "./ResultsSkeleton";

const Results = ({ result, loading, onRunSample }) => {
  if (loading) {
    return <ResultsSkeleton />;
  }

  if (!result) {
    return (
      <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5] p-6 sm:p-8">
        <div className="mb-4 flex items-center justify-between border-b border-[#D6D2C9] pb-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#5C5A55]">
              Output Preview / Standby
            </div>
            <h2 className="font-display mt-1 text-3xl leading-none tracking-[0.03em] text-[#161616]">
              Recommendation Sheet
            </h2>
          </div>
          <span className="rounded-[2px] border border-[#D6D2C9] bg-[#F5F3EE] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#5C5A55]">
            Awaiting Input
          </span>
        </div>

        <p className="mb-6 text-sm leading-relaxed text-[#5C5A55]">
          Submit your parameters on the left or run the sample profile to inspect a complete 7-day training split and gram-portioned daily meal plan.
        </p>

        <div className="mb-6 divide-y divide-[#D6D2C9] border border-[#D6D2C9] bg-[#F5F3EE]">
          <div className="flex gap-4 px-4 py-3 text-sm">
            <span className="font-mono text-xs font-bold text-[#1F4D3A]">01</span>
            <span className="text-[#161616]">
              RandomForest classifier selects one of 12 workout schedules using BMI, age, training days, equipment, goal, and experience.
            </span>
          </div>
          <div className="flex gap-4 px-4 py-3 text-sm">
            <span className="font-mono text-xs font-bold text-[#1F4D3A]">02</span>
            <span className="text-[#161616]">
              Mifflin-St Jeor BMR and activity-adjusted TDEE calculate calorie and gram-based protein, carbohydrate, and fat targets.
            </span>
          </div>
          <div className="flex gap-4 px-4 py-3 text-sm">
            <span className="font-mono text-xs font-bold text-[#1F4D3A]">03</span>
            <span className="text-[#161616]">
              SciPy linear programming optimizes serving weights between 50 g and 250 g across breakfast, lunch, snack, and dinner.
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRunSample}
          className="cursor-pointer rounded-[2px] border border-[#1F4D3A] bg-[#1F4D3A] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F5F3EE] transition-colors hover:border-[#16382A] hover:bg-[#16382A]"
        >
          Run Sample Profile (72 kg / Cut / Veg)
        </button>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <PlanHero result={result} />

      <WorkoutCard workout={result.workout} />

      <DietCard nutrition={result.nutrition} diet={result.diet} />

      <FeedbackCard
        key={result.recommendationId}
        recommendationId={result.recommendationId}
      />
    </section>
  );
};

export default Results;
