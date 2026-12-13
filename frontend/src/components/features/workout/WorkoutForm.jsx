import { useEffect, useRef, useState } from "react";

import Results from "./Results";

import InputField from "../../ui/InputField";
import SelectField from "../../ui/SelectField";
import Button from "../../ui/Button";
import ErrorAlert from "../../ui/ErrorAlert";

import { getWorkoutPlan } from "../../../services/api";

const SAMPLE_PROFILE = {
  weight: "72",
  height: "175",
  age: "28",
  sex: "male",
  activityLevel: "moderate",
  daysPerWeek: "4",
  equipment: "gym",
  dietType: "veg",
  goal: "Cut",
  experience: "Beginner",
};

const WorkoutForm = () => {
  // Form State (all 10 required inputs)
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [age, setAge] = useState("28");
  const [sex, setSex] = useState("male");
  const [activityLevel, setActivityLevel] = useState("moderate");
  const [daysPerWeek, setDaysPerWeek] = useState("4");
  const [equipment, setEquipment] = useState("gym");
  const [dietType, setDietType] = useState("non_veg");
  const [goal, setGoal] = useState("Cut");
  const [experience, setExperience] = useState("Beginner");

  // UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // API Response
  const [result, setResult] = useState(null);

  // Reference to Results Section (for mobile scroll)
  const resultRef = useRef(null);

  useEffect(() => {
    if (result && window.innerWidth < 1024) {
      resultRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [result]);

  const submitProfile = async (profile) => {
    setError("");

    const w = Number(profile.weight);
    const h = Number(profile.height);
    const a = Number(profile.age);
    const days = Number(profile.daysPerWeek);

    if (!profile.weight || !profile.height || !Number.isFinite(w) || !Number.isFinite(h)) {
      setError("Please enter valid weight and height.");
      return;
    }

    if (w < 20 || w > 300) {
      setError("Weight must be between 20 and 300 kg.");
      return;
    }

    if (h < 100 || h > 250) {
      setError("Height must be between 100 and 250 cm.");
      return;
    }

    if (!profile.age || !Number.isInteger(a) || a < 16 || a > 80) {
      setError("Age must be a whole number between 16 and 80.");
      return;
    }

    if (![3, 4, 5, 6].includes(days)) {
      setError("Training days per week must be 3, 4, 5, or 6.");
      return;
    }

    try {
      setLoading(true);

      const data = await getWorkoutPlan({
        weight: w,
        height: h,
        age: a,
        sex: profile.sex,
        activity_level: profile.activityLevel,
        days_per_week: days,
        equipment: profile.equipment,
        diet_type: profile.dietType,
        goal: profile.goal,
        experience: profile.experience,
      });

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    submitProfile({
      weight,
      height,
      age,
      sex,
      activityLevel,
      daysPerWeek,
      equipment,
      dietType,
      goal,
      experience,
    });
  };

  const handleLoadSample = () => {
    setWeight(SAMPLE_PROFILE.weight);
    setHeight(SAMPLE_PROFILE.height);
    setAge(SAMPLE_PROFILE.age);
    setSex(SAMPLE_PROFILE.sex);
    setActivityLevel(SAMPLE_PROFILE.activityLevel);
    setDaysPerWeek(SAMPLE_PROFILE.daysPerWeek);
    setEquipment(SAMPLE_PROFILE.equipment);
    setDietType(SAMPLE_PROFILE.dietType);
    setGoal(SAMPLE_PROFILE.goal);
    setExperience(SAMPLE_PROFILE.experience);
    submitProfile(SAMPLE_PROFILE);
  };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-12">
      {/* Left Column: Structured Input Panel */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[2px] border border-[#161616] bg-[#EFECE5] p-6 sm:p-7 lg:col-span-5"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#D6D2C9] pb-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#5C5A55]">
              Input Specification
            </div>
            <h2 className="font-display mt-0.5 text-3xl leading-none tracking-[0.03em] text-[#161616]">
              Athlete Parameters
            </h2>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleLoadSample}
            className="cursor-pointer rounded-[2px] border border-[#161616] bg-[#F5F3EE] px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#161616] transition-colors hover:bg-[#161616] hover:text-[#F5F3EE] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Load Sample Profile
          </button>
        </div>

        <ErrorAlert message={error} />

        {/* 01 Biometrics */}
        <div className="mb-6">
          <div className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1F4D3A]">
            01 / Biometrics
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField
              id="input-weight"
              label="Weight (kg)"
              type="number"
              placeholder="72"
              min={20}
              max={300}
              step="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />

            <InputField
              id="input-height"
              label="Height (cm)"
              type="number"
              placeholder="175"
              min={100}
              max={250}
              step="0.1"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
            />

            <InputField
              id="input-age"
              label="Age (years)"
              type="number"
              placeholder="28"
              min={16}
              max={80}
              step={1}
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />

            <SelectField
              id="input-sex"
              label="Sex"
              value={sex}
              onChange={(e) => setSex(e.target.value)}
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ]}
            />
          </div>
        </div>

        {/* 02 Training Profile */}
        <div className="mb-6 border-t border-[#D6D2C9] pt-5">
          <div className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1F4D3A]">
            02 / Training Profile
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="input-goal"
              label="Goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              options={[
                { value: "Cut", label: "Cut: Fat Loss" },
                { value: "Bulk", label: "Bulk: Muscle Gain" },
                { value: "Maintain", label: "Maintain: Stay Fit" },
              ]}
            />

            <SelectField
              id="input-experience"
              label="Experience"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              options={[
                { value: "Beginner", label: "Beginner" },
                { value: "Intermediate", label: "Intermediate" },
                { value: "Advanced", label: "Advanced" },
              ]}
            />

            <SelectField
              id="input-days"
              label="Days / Week"
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(e.target.value)}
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
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
              options={[
                { value: "gym", label: "Full Gym" },
                { value: "dumbbells", label: "Dumbbells Only" },
                { value: "bodyweight", label: "Bodyweight / Calisthenics" },
              ]}
            />
          </div>
        </div>

        {/* 03 Nutrition Parameters */}
        <div className="mb-6 border-t border-[#D6D2C9] pt-5">
          <div className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1F4D3A]">
            03 / Nutrition Parameters
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="input-activity"
              label="Activity Level"
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value)}
              options={[
                { value: "sedentary", label: "Sedentary (Desk / Low Activity)" },
                { value: "light", label: "Light (1 to 3 Days / Week)" },
                { value: "moderate", label: "Moderate (3 to 5 Days / Week)" },
                { value: "active", label: "Active (6 to 7 Days / Week)" },
              ]}
            />

            <SelectField
              id="input-diet"
              label="Dietary Preference"
              value={dietType}
              onChange={(e) => setDietType(e.target.value)}
              options={[
                { value: "non_veg", label: "Non-Vegetarian" },
                { value: "eggetarian", label: "Eggetarian" },
                { value: "veg", label: "Vegetarian" },
              ]}
            />
          </div>
        </div>

        <Button type="submit" loading={loading}>
          Generate Recommendation
        </Button>
      </form>

      {/* Right Column: Live Results, Skeleton, or Standby Preview */}
      <div ref={resultRef} className="lg:col-span-7">
        <Results
          result={result}
          loading={loading}
          onRunSample={handleLoadSample}
        />
      </div>
    </div>
  );
};

export default WorkoutForm;
