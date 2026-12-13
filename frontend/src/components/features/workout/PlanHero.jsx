const PlanHero = ({ result }) => {
  const planName = result.plan.replaceAll("_", " ");

  return (
    <div className="rounded-[2px] border border-[#161616] bg-[#EFECE5] p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D6D2C9] pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1F4D3A]">
            Output Specification / Recommended Split
          </div>
          <h2 className="font-display mt-1 text-4xl leading-none tracking-[0.03em] text-[#161616] sm:text-5xl">
            {planName}
          </h2>
        </div>

        <div className="rounded-[2px] border border-[#1F4D3A] bg-[#E6EDE9] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#1F4D3A]">
          {result.plan}
        </div>
      </div>

      <div className="mt-4 flex flex-col justify-between gap-2 text-xs text-[#5C5A55] sm:flex-row sm:items-center">
        <p className="font-medium text-[#161616]">{result.message}</p>
        {result.modelVersion && (
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-[0.08em] text-[#5C5A55]">
            Model: {result.modelVersion}
          </span>
        )}
      </div>
    </div>
  );
};

export default PlanHero;
