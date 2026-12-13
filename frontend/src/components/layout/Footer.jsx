const Footer = () => {
  return (
    <footer className="mt-14 border-t border-[#D6D2C9] pt-5 pb-6">
      <div className="flex flex-col justify-between gap-2 text-xs text-[#5C5A55] sm:flex-row sm:items-center">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#161616]">
          Workout &amp; Diet Planner
        </span>
        <span className="font-mono text-[11px] tracking-[0.06em]">
          7-Day Split Classification / Linear-Programmed Nutrition / Local SQLite
        </span>
      </div>
    </footer>
  );
};

export default Footer;
