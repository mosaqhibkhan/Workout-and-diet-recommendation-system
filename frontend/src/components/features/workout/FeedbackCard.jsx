import { useState } from "react";
import { submitPlanFeedback } from "../../../services/api";

const DIFFICULTY_OPTIONS = [
  { value: "too_easy", label: "Too Easy" },
  { value: "just_right", label: "Just Right" },
  { value: "too_hard", label: "Too Hard" },
];

const StarIcon = ({ filled }) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill={filled ? "currentColor" : "none"}
    aria-hidden="true"
  >
    <path
      d="M8 1.5L9.9 5.6L14.4 6.2L11.1 9.3L11.9 13.8L8 11.6L4.1 13.8L4.9 9.3L1.6 6.2L6.1 5.6L8 1.5Z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="miter"
    />
  </svg>
);

const FeedbackCard = ({ recommendationId }) => {
  const [rating, setRating] = useState(5);
  const [difficulty, setDifficulty] = useState("just_right");
  const [completedWeek, setCompletedWeek] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  if (!recommendationId) return null;

  const handleSubmit = async () => {
    setError("");
    try {
      setSubmitting(true);
      await submitPlanFeedback(recommendationId, {
        rating,
        difficulty,
        completed_week: completedWeek,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-[2px] border border-[#161616] bg-[#EAE6DF] p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#D6D2C9] pb-3">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#5C5A55]">
            Adherence Log
          </div>
          <h3 className="font-display text-2xl leading-none tracking-[0.03em] text-[#161616]">
            Plan Feedback
          </h3>
        </div>
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5C5A55] tabular-nums">
          ID: {recommendationId.slice(0, 8)}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-[2px] border border-[#9E3B24] bg-[#F7ECE9] px-4 py-2.5 text-sm text-[#9E3B24]"
        >
          {error}
        </div>
      )}

      {submitted ? (
        <div className="rounded-[2px] border border-[#1F4D3A] bg-[#E6EDE9] px-4 py-3 text-sm font-medium text-[#1F4D3A] tabular-nums">
          Feedback recorded ({rating}/5 rating, {difficulty.replace("_", " ")}).
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            {/* 1-5 Star Selector */}
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5A55]">
                Rating (1 to 5)
              </div>
              <div className="flex gap-1.5" role="group" aria-label="Plan rating">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= rating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`${star} star${star > 1 ? "s" : ""}`}
                      className={`flex h-9 w-11 cursor-pointer items-center justify-center gap-1 rounded-[2px] border font-mono text-xs font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A] ${
                        active
                          ? "border-[#1F4D3A] bg-[#E6EDE9] text-[#1F4D3A]"
                          : "border-[#D6D2C9] bg-[#F5F3EE] text-[#5C5A55] hover:border-[#161616]"
                      }`}
                    >
                      <StarIcon filled={active} />
                      <span>{star}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Pills */}
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5A55]">
                Perceived Difficulty
              </div>
              <div className="flex flex-wrap gap-2">
                {DIFFICULTY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDifficulty(opt.value)}
                    className={`cursor-pointer rounded-[2px] border px-3 py-2 text-xs font-semibold uppercase tracking-[0.08em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A] ${
                      difficulty === opt.value
                        ? "border-[#161616] bg-[#161616] text-[#F5F3EE]"
                        : "border-[#D6D2C9] bg-[#F5F3EE] text-[#5C5A55] hover:border-[#161616] hover:text-[#161616]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Completed Week Toggle + Submit */}
          <div className="flex flex-col justify-between gap-3 border-t border-[#D6D2C9] pt-4 sm:flex-row sm:items-center">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#161616] select-none">
              <input
                type="checkbox"
                checked={completedWeek}
                onChange={(e) => setCompletedWeek(e.target.checked)}
                className="h-4 w-4 rounded-[2px] border border-[#D6D2C9] accent-[#1F4D3A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]"
              />
              Completed 1 or more weeks on this plan
            </label>

            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className={`cursor-pointer rounded-[2px] border px-5 py-2.5 text-xs font-bold uppercase tracking-[0.14em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A] ${
                submitting
                  ? "cursor-not-allowed border-[#D6D2C9] bg-[#E3DFD6] text-[#5C5A55]"
                  : "border-[#1F4D3A] bg-[#1F4D3A] text-[#F5F3EE] hover:border-[#16382A] hover:bg-[#16382A]"
              }`}
            >
              {submitting ? "Saving..." : "Submit Feedback"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeedbackCard;
