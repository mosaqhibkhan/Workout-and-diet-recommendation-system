import { useEffect, useRef } from "react";

import Results from "./Results";

import InputField from "../../ui/InputField";
import SelectField from "../../ui/SelectField";
import Button from "../../ui/Button";
import ErrorAlert from "../../ui/ErrorAlert";

const WorkoutForm = ({
  values,
  setField,
  loading,
  error,
  result,
  onSubmit,
  onLoadSample,
}) => {
  const resultRef = useRef(null);

  useEffect(() => {
    if (result && window.innerWidth < 1024) {
      resultRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [result]);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      {/* Left Column: Structured 10-Input Panel */}
      <form
        onSubmit={onSubmit}
        className="rounded-[2px] border border-[#161616] bg-[#EAE6DF] p-6 sm:p-7 lg:col-span-5"
      >
        <div className="mb-5 flex items-baseline justify-between border-b border-[#D6D2C9] pb-3.5">
          <h2 className="font-display text-3xl leading-none tracking-[0.03em] text-[#161616]">
            Athlete Parameters
          </h2>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#5C5A55] tabular-nums">
            10 Fields
          </span>
        </div>

        <ErrorAlert message={error} />

        {/* 01 Biometrics */}
        <fieldset className="mb-5 border-0 p-0">
          <legend className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1F4D3A]">
            01 / Biometrics
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id="input-weight"
              label="Weight (kg)"
              type="number"
              placeholder="72"
              min={20}
              max={300}
              step="0.1"
              value={values.weight}
              onChange={setField("weight")}
            />

            <InputField
              id="input-height"
              label="Height (cm)"
              type="number"
              placeholder="175"
              min={100}
              max={250}
              step="0.1"
              value={values.height}
              onChange={setField("height")}
            />

            <InputField
              id="input-age"
              label="Age (years)"
              type="number"
              placeholder="28"
              min={16}
              max={80}
              step={1}
              value={values.age}
              onChange={setField("age")}
            />

            <SelectField
              id="input-sex"
              label="Sex"
              value={values.sex}
              onChange={setField("sex")}
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ]}
            />
          </div>
        </fieldset>

        {/* 02 Training */}
        <fieldset className="mb-5 border-0 border-t border-[#D6D2C9] p-0 pt-5">
          <legend className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1F4D3A]">
            02 / Training
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="input-goal"
              label="Goal"
              value={values.goal}
              onChange={setField("goal")}
              options={[
                { value: "Cut", label: "Cut: Fat Loss" },
                { value: "Bulk", label: "Bulk: Muscle Gain" },
                { value: "Maintain", label: "Maintain: Stay Fit" },
              ]}
            />

            <SelectField
              id="input-experience"
              label="Experience"
              value={values.experience}
              onChange={setField("experience")}
              options={[
                { value: "Beginner", label: "Beginner" },
                { value: "Intermediate", label: "Intermediate" },
                { value: "Advanced", label: "Advanced" },
              ]}
            />

            <SelectField
              id="input-days"
              label="Days / Week"
              value={values.daysPerWeek}
              onChange={setField("daysPerWeek")}
              options={[
                { value: "3", label: "3 Days / Week" },
                { value: "4", label: "4 Days / Week" },
                { value: "5", label: "5 Days / Week" },
                { value: "6", label: "6 Days / Week" },
              ]}
            />

            <SelectField
              id="input-equipment"
              label="Equipment"
              value={values.equipment}
              onChange={setField("equipment")}
              options={[
                { value: "gym", label: "Full Gym" },
                { value: "dumbbells", label: "Dumbbells Only" },
                { value: "bodyweight", label: "Bodyweight / Calisthenics" },
              ]}
            />
          </div>
        </fieldset>

        {/* 03 Nutrition */}
        <fieldset className="mb-6 border-0 border-t border-[#D6D2C9] p-0 pt-5">
          <legend className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1F4D3A]">
            03 / Nutrition
          </legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="input-activity"
              label="Activity Level"
              value={values.activityLevel}
              onChange={setField("activityLevel")}
              options={[
                { value: "sedentary", label: "Sedentary (Desk / Low Activity)" },
                { value: "light", label: "Light (1 to 3 Days / Week)" },
                { value: "moderate", label: "Moderate (3 to 5 Days / Week)" },
                { value: "active", label: "Active (6 to 7 Days / Week)" },
              ]}
            />

            <SelectField
              id="input-diet"
              label="Diet Type"
              value={values.dietType}
              onChange={setField("dietType")}
              options={[
                { value: "non_veg", label: "Non-Vegetarian" },
                { value: "eggetarian", label: "Eggetarian" },
                { value: "veg", label: "Vegetarian" },
              ]}
            />
          </div>
        </fieldset>

        <Button type="submit" loading={loading}>
          Generate Recommendation
        </Button>
      </form>

      {/* Right Column: Standby, Skeleton, or Live Recommendation */}
      <div ref={resultRef} className="lg:col-span-7">
        <Results
          result={result}
          loading={loading}
          onRunSample={onLoadSample}
        />
      </div>
    </div>
  );
};

export default WorkoutForm;
