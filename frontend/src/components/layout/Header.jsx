const Header = ({ loading, onLoadSample }) => {
  return (
    <header className="mb-8 border-b border-[#D6D2C9] pb-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <svg
            width="30"
            height="30"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="1.5" y="1.5" width="29" height="29" stroke="#161616" strokeWidth="1.5" />
            <rect x="7" y="8" width="18" height="3" fill="#161616" />
            <rect x="7" y="14.5" width="12" height="3" fill="#1F4D3A" />
            <rect x="7" y="21" width="18" height="3" fill="#161616" />
          </svg>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-3xl leading-none tracking-[0.03em] text-[#161616] sm:text-4xl">
                Workout &amp; Diet <span className="text-[#1F4D3A]">Planner</span>
              </h1>
              <span className="rounded-[2px] border border-[#D6D2C9] bg-[#EAE6DF] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#5C5A55]">
                RandomForest + HiGHS LP
              </span>
            </div>
            <p className="mt-1 text-sm text-[#5C5A55]">
              Structured 7-day training splits and gram-portioned daily meal plans from your profile.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onLoadSample}
          className="shrink-0 cursor-pointer self-start rounded-[2px] border border-[#161616] bg-[#EAE6DF] px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#161616] transition-colors hover:bg-[#161616] hover:text-[#F5F3EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A] disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
        >
          Load Sample Profile
        </button>
      </div>
    </header>
  );
};

export default Header;
