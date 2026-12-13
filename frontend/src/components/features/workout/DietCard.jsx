import DietList from "./DietList";

const DietCard = ({ nutrition, diet }) => {
  return (
    <div className="rounded-[2px] border border-[#161616] bg-[#F5F3EE]">
      <div className="flex items-center justify-between border-b border-[#D6D2C9] bg-[#EFECE5] px-6 py-4">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5C5A55]">
            Schedule 02
          </div>
          <h3 className="font-display text-2xl leading-none tracking-[0.03em] text-[#161616]">
            Macro &amp; Meal Plan
          </h3>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#5C5A55] tabular-nums">
          4 Meals
        </span>
      </div>

      <DietList nutrition={nutrition} diet={diet} />
    </div>
  );
};

export default DietCard;
