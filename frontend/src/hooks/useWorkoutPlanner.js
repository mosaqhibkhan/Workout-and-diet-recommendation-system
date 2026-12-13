import { useState } from "react";
import { getWorkoutPlan } from "../services/api";

export const SAMPLE_PROFILE = {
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

const INITIAL_VALUES = {
  weight: "",
  height: "",
  age: "28",
  sex: "male",
  activityLevel: "moderate",
  daysPerWeek: "4",
  equipment: "gym",
  dietType: "non_veg",
  goal: "Cut",
  experience: "Beginner",
};

export function useWorkoutPlanner() {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const setField = (field) => (event) => {
    const nextVal = event.target.value;
    setValues((prev) => ({ ...prev, [field]: nextVal }));
  };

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
    submitProfile(values);
  };

  const handleLoadSample = () => {
    setValues(SAMPLE_PROFILE);
    submitProfile(SAMPLE_PROFILE);
  };

  return {
    values,
    setField,
    loading,
    error,
    result,
    handleSubmit,
    handleLoadSample,
  };
}
