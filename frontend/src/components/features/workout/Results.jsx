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
      <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EAE6DF] p-6 sm:p-8">
        <div className="mb-4 flex items-center justify-between border-b border-[#D6D2C9] pb-4">
          <h2 className="font-display text-3xl leading-none tracking-[0.03em] text-[#161616]">
            Recommendation Sheet
          </h2>
          <span className="rounded-[2px] border border-[#D6D2C9] bg-[#F5F3EE] px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#5C5A55]">
            Ready
          </span>
        </div>

        <p className="mb-5 text-sm leading-relaxed text-[#5C5A55]">
          Submit your measurements and schedule on the left, or load the sample profile to inspect a complete 7-day split and gram-portioned meal plan.
        </p>

        <div className="mb-6 divide-y divide-[#D6D2C9] border border-[#D6D2C9] bg-[#F5F3EE] text-sm">
          <div className="flex items-baseline gap-4 px-4 py-3">
            <span className="font-mono text-xs font-bold text-[#1F4D3A] tabular-nums">01</span>
            <span className="text-[#161616]">
              7-day workout split selected from 12 templates via Random Forest classification
            </span>
          </div>
          <div className="flex items-baseline gap-4 px-4 py-3">
            <span className="font-mono text-xs font-bold text-[#1F4D3A] tabular-nums">02</span>
            <span className="text-[#161616]">
              BMR, TDEE, and daily gram macro targets tailored to body weight and goal
            </span>
          </div>
          <div className="flex items-baseline gap-4 px-4 py-3">
            <span className="font-mono text-xs font-bold text-[#1F4D3A] tabular-nums">03</span>
            <span className="text-[#161616]">
              4-meal gram allocations solved within 50 g to 250 g bounds via linear programming
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRunSample}
          className="cursor-pointer rounded-[2px] border border-[#1F4D3A] bg-[#1F4D3A] px-5 py-3 text-xs font-bold uppercase tracking-[0.14em] text-[#F5F3EE] transition-colors hover:border-[#16382A] hover:bg-[#16382A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]"
        >
          Load Sample Profile (72 kg / Cut / Veg)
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
