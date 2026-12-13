const Header = () => {
  return (
    <header className="mb-10 border-b border-[#D6D2C9] pb-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <span className="inline-block rounded-[2px] border border-[#161616] bg-[#EAE6DF] px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#161616]">
          00 / Training &amp; Nutrition System
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5A55]">
          Local Microservice Edition
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <h1 className="font-display text-5xl leading-[0.95] tracking-[0.03em] text-[#161616] sm:text-7xl">
            Workout &amp; Diet{" "}
            <span className="text-[#1F4D3A]">Planner</span>
          </h1>
        </div>

        <div className="lg:col-span-5">
          <p className="text-sm leading-relaxed text-[#5C5A55]">
            Enter your biometrics, schedule, equipment, and dietary preference to generate an ML-selected 7-day training split and a linear-programmed daily meal schedule.
          </p>
        </div>
      </div>
    </header>
  );
};

export default Header;
