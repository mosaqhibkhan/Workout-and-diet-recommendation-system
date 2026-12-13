const ResultsSkeleton = () => {
  return (
    <div aria-busy="true" aria-label="Loading recommendation" className="space-y-6">
      {/* PlanHero Skeleton */}
      <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5] p-6">
        <div className="mb-3 h-3 w-36 rounded-[2px] bg-[#DCD7CD]" />
        <div className="mb-4 h-9 w-64 rounded-[2px] bg-[#D6D2C9]" />
        <div className="grid gap-3 border-t border-[#D6D2C9] pt-4 sm:grid-cols-2">
          <div className="h-4 w-44 rounded-[2px] bg-[#DCD7CD]" />
          <div className="h-4 w-48 rounded-[2px] bg-[#DCD7CD]" />
        </div>
      </div>

      {/* WorkoutCard Skeleton (7-day rows) */}
      <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5]">
        <div className="border-b border-[#D6D2C9] px-6 py-4">
          <div className="h-6 w-52 rounded-[2px] bg-[#D6D2C9]" />
        </div>
        <div className="divide-y divide-[#D6D2C9]">
          {[1, 2, 3, 4, 5, 6, 7].map((day) => (
            <div key={day} className="flex items-center gap-5 px-6 py-3.5">
              <div className="h-4 w-16 shrink-0 rounded-[2px] bg-[#D6D2C9]" />
              <div className="h-4 w-full rounded-[2px] bg-[#E3DFD6]" />
            </div>
          ))}
        </div>
      </div>

      {/* DietCard Skeleton (BMR/TDEE/Target + Macros + 4 Meals) */}
      <div className="rounded-[2px] border border-[#D6D2C9] bg-[#EFECE5]">
        <div className="border-b border-[#D6D2C9] px-6 py-4">
          <div className="h-6 w-48 rounded-[2px] bg-[#D6D2C9]" />
        </div>

        <div className="grid grid-cols-3 gap-3 border-b border-[#D6D2C9] px-6 py-4">
          {[1, 2, 3].map((box) => (
            <div key={box} className="rounded-[2px] border border-[#D6D2C9] bg-[#F5F3EE] p-3">
              <div className="mx-auto mb-2 h-2.5 w-12 rounded-[2px] bg-[#DCD7CD]" />
              <div className="mx-auto h-6 w-16 rounded-[2px] bg-[#D6D2C9]" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 border-b border-[#D6D2C9] px-6 py-4">
          {[1, 2, 3].map((macro) => (
            <div key={macro} className="rounded-[2px] border border-[#D6D2C9] bg-[#F5F3EE] p-3">
              <div className="mb-1.5 h-2.5 w-14 rounded-[2px] bg-[#DCD7CD]" />
              <div className="h-5 w-12 rounded-[2px] bg-[#D6D2C9]" />
            </div>
          ))}
        </div>

        <div className="divide-y divide-[#D6D2C9]">
          {[1, 2, 3, 4].map((slot) => (
            <div key={slot} className="px-6 py-4">
              <div className="mb-3 flex justify-between">
                <div className="h-3 w-24 rounded-[2px] bg-[#D6D2C9]" />
                <div className="h-3 w-28 rounded-[2px] bg-[#DCD7CD]" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-5/6 rounded-[2px] bg-[#E3DFD6]" />
                <div className="h-4 w-3/4 rounded-[2px] bg-[#E3DFD6]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ResultsSkeleton;
