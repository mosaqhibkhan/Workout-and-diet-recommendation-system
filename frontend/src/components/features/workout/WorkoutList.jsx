const WorkoutList = ({ workout }) => {
  return (
    <div className="divide-y divide-[#D6D2C9]">
      {Object.entries(workout).map(([day, exercise], idx) => {
        const isRest = exercise.toLowerCase().includes("rest");
        const dayCode = String(idx + 1).padStart(2, "0");

        return (
          <div
            key={day}
            className={`flex flex-col gap-1.5 px-6 py-3.5 sm:flex-row sm:items-baseline sm:gap-6 ${
              isRest ? "bg-[#EFECE5]" : "bg-[#F5F3EE]"
            }`}
          >
            <div className="flex w-24 shrink-0 items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.1em]">
              <span className={isRest ? "text-[#5C5A55]" : "text-[#1F4D3A]"}>
                DAY {dayCode}
              </span>
              {isRest && (
                <span className="rounded-[2px] border border-[#D6D2C9] px-1 py-0.5 text-[10px] font-medium text-[#5C5A55]">
                  REST
                </span>
              )}
            </div>

            <div
              className={`text-sm leading-relaxed ${
                isRest ? "text-[#5C5A55]" : "text-[#161616]"
              }`}
            >
              {exercise}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default WorkoutList;
