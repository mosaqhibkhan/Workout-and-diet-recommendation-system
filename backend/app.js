const crypto = require("node:crypto");
const path = require("node:path");
const { performance } = require("node:perf_hooks");
const express = require("express");
const cors = require("cors");
const axios = require("axios");

const { createDb } = require("./db");
const { LRUCache, buildCacheKey } = require("./cache");

/* ─── Workout Plans (12 Canonical Classes) ─────────────────────────────────── */

const WORKOUT_PLANS = {
  LowImpact_FatLoss: {
    "Day 1": "Incline Treadmill Walk (35 min), Seated Leg Press (3×12), Wall Push-Ups (3×12)",
    "Day 2": "Recumbent Cycling (30 min), Seated Cable Rows (3×12), Dead Bugs (3×10)",
    "Day 3": "Rest / Gentle Mobility & Stretching",
    "Day 4": "Elliptical Low-Resistance (30 min), Goblet Box Squats (3×10), Dumbbell Shoulder Press (3×10)",
    "Day 5": "Swimming or Aqua Aerobics (35 min), Glute Bridges (3×15), Bird-Dogs (3×12)",
    "Day 6": "Brisk Walking (40 min), Resistance Band Pull-Aparts (3×15), Plank on Knees (3×30 sec)",
    "Day 7": "Full Rest"
  },

  JointSafe_Strength: {
    "Day 1": "Chest-Supported DB Row (3×10), Machine Chest Press (3×10), Face Pulls (3×15)",
    "Day 2": "Seated Leg Curl (3×12), Leg Extension (3×12), Standing Calf Raises (3×15)",
    "Day 3": "Rest / Mobility & Joint Care",
    "Day 4": "Lat Pulldown (3×10), Neutral-Grip DB Shoulder Press (3×10), Hammer Curls (3×12)",
    "Day 5": "Goblet Squat to Box (3×10), Cable Pull-Through (3×12), Pallof Press (3×12)",
    "Day 6": "Light Stationary Bike (25 min), Core Stability & Foam Rolling",
    "Day 7": "Full Rest"
  },

  Calisthenics_Beginner: {
    "Day 1": "Incline Push-Ups (3×12), Bodyweight Squats (3×15), Dead Hangs (3×20 sec)",
    "Day 2": "Inverted Bodyweight Rows (3×8), Glute Bridges (3×15), Plank (3×30 sec)",
    "Day 3": "Rest / Mobility Flow",
    "Day 4": "Knee Push-Ups (3×12), Reverse Lunges (3×10/leg), Hollow Body Hold (3×20 sec)",
    "Day 5": "Scapular Pull-Ups (3×8), Step-Ups (3×12/leg), Side Plank (3×25 sec/side)",
    "Day 6": "Brisk Walk or Light Jog (25 min), Cat-Cow & Shoulder Mobility",
    "Day 7": "Full Rest"
  },

  Calisthenics_Advanced: {
    "Day 1": "Weighted or Archer Push-Ups (4×10), Pistol Squat Progressions (4×6/leg), L-Sit Hold (4×20 sec)",
    "Day 2": "Pull-Ups (4×10), Tuck Front Lever Rows (4×8), Hanging Leg Raises (4×12)",
    "Day 3": "Active Recovery – Handstand Balance & Wrist/Shoulder Mobility",
    "Day 4": "Parallel Bar Dips (4×12), Bulgarian Split Squats (4×12/leg), Dragon Flag Negatives (3×6)",
    "Day 5": "Explosive Chest-to-Bar Pull-Ups (4×6), Pike Push-Ups (4×10), Pseudo-Planche Hold (4×20 sec)",
    "Day 6": "Conditioning – Burpees, Jump Squats & Core Circuit (25 min)",
    "Day 7": "Full Rest"
  },

  FullBody_Cut: {
    "Day 1": "Barbell Back Squat (4×8), Bench Press (4×8), Bent-Over Row (4×10), Plank (3×45 sec)",
    "Day 2": "Active Recovery – Brisk Incline Walk (35 min)",
    "Day 3": "Romanian Deadlift (4×10), Overhead Press (4×8), Lat Pulldown (4×10), Mountain Climbers (3×30)",
    "Day 4": "Rest / Mobility",
    "Day 5": "Goblet Squats (4×12), Incline DB Press (4×10), Cable Rows (4×12), Kettlebell Swings (4×15)",
    "Day 6": "HIIT Intervals (20 min) + Core Superset (3 rounds)",
    "Day 7": "Full Rest"
  },

  FullBody_Bulk: {
    "Day 1": "Barbell Squat (4×6), Flat Bench Press (4×6), Barbell Row (4×8), Calf Raises (3×15)",
    "Day 2": "Rest / Light Walk & Stretching",
    "Day 3": "Deadlift (3×5), Overhead Press (4×6), Pull-Ups (4×8), Barbell Bicep Curls (3×10)",
    "Day 4": "Rest",
    "Day 5": "Front Squat or Leg Press (4×8), Incline DB Press (4×8), Seated Cable Row (4×10), Tricep Dips (3×10)",
    "Day 6": "Light Conditioning (20 min) + Rear Delt Flyes & Abs (3×15)",
    "Day 7": "Full Rest"
  },

  FullBody_Maintain: {
    "Day 1": "Squat (3×8), Bench Press (3×8), Dumbbell Rows (3×10), Plank (3×40 sec)",
    "Day 2": "Zone-2 Cardio – Cycling or Jogging (30 min)",
    "Day 3": "Romanian Deadlift (3×10), Overhead Press (3×8), Lat Pulldown (3×10)",
    "Day 4": "Rest / Yoga or Mobility",
    "Day 5": "Walking Lunges (3×12), Push-Ups or DB Press (3×12), Face Pulls (3×15), Core Work",
    "Day 6": "Recreational Sport or Hiking (35 min)",
    "Day 7": "Full Rest"
  },

  UpperLower_Cut: {
    "Day 1": "Upper – Bench Press (4×8), Barbell Row (4×8), Overhead Press (3×10), Superset Arms (3×12)",
    "Day 2": "Lower – Squat (4×8), Romanian Deadlift (4×10), Walking Lunges (3×12), Hanging Leg Raises (3×12)",
    "Day 3": "Cardio Conditioning – Rowing or Cycling Intervals (30 min)",
    "Day 4": "Upper – Incline DB Press (4×10), Pull-Ups (4×8), Lateral Raises (4×15), Cable Flyes (3×12)",
    "Day 5": "Lower – Deadlift (3×5), Leg Press (4×12), Seated Leg Curl (3×12), Standing Calf Raises (4×15)",
    "Day 6": "Active Recovery – 10,000 Steps & Stretching",
    "Day 7": "Full Rest"
  },

  UpperLower_Bulk: {
    "Day 1": "Upper Power – Heavy Bench Press (4×5), Pendlay Row (4×6), Overhead Press (3×8), Weighted Dips (3×8)",
    "Day 2": "Lower Power – Back Squat (4×5), Romanian Deadlift (4×8), Leg Press (3×10), Calf Raises (4×12)",
    "Day 3": "Rest / Mobility",
    "Day 4": "Upper Hypertrophy – Incline DB Press (4×10), Weighted Pull-Ups (4×8), Lateral Raises (4×15), Arms (3×12)",
    "Day 5": "Lower Hypertrophy – Front Squat (4×8), Hip Thrusts (4×10), Leg Curls (4×12), Weighted Ab Crunch (3×15)",
    "Day 6": "Light Recovery Walk (25 min) & Foam Rolling",
    "Day 7": "Full Rest"
  },

  UpperLower_Maintain: {
    "Day 1": "Upper – Bench Press (3×8), Cable Row (3×10), Dumbbell Shoulder Press (3×10), Face Pulls (3×15)",
    "Day 2": "Lower – Squat (3×8), Romanian Deadlift (3×10), Calf Raises (3×15), Plank (3×45 sec)",
    "Day 3": "Active Recovery – 30 min Brisk Walk or Yoga",
    "Day 4": "Upper – Incline DB Press (3×10), Lat Pulldown (3×10), Lateral Raises (3×12), Bicep/Tricep Superset",
    "Day 5": "Lower – Leg Press (3×12), Hamstring Curls (3×12), Bulgarian Split Squat (3×10), Core Work",
    "Day 6": "Recreational Cardio (30 min)",
    "Day 7": "Full Rest"
  },

  PushPullLegs_Bulk: {
    "Day 1": "Push – Bench Press (4×6), Overhead Press (4×8), Incline DB Press (3×10), Lateral Raises (4×15), Tricep Pushdown (3×12)",
    "Day 2": "Pull – Deadlift (3×5), Weighted Pull-Ups (4×8), Barbell Row (4×8), Face Pulls (3×15), Barbell Curls (3×10)",
    "Day 3": "Legs – Barbell Squat (4×6), Leg Press (4×10), Romanian Deadlift (3×10), Leg Curls (3×12), Calf Raises (4×15)",
    "Day 4": "Push – Incline Barbell Press (4×8), Seated DB Shoulder Press (4×10), Cable Flyes (3×12), Overhead Tricep Ext (3×12)",
    "Day 5": "Pull – Chest-Supported Row (4×10), Lat Pulldown (4×10), Rear Delt Flyes (4×15), Hammer Curls (3×12)",
    "Day 6": "Legs – Hack Squat or Front Squat (4×8), Walking Lunges (3×12), Seated Leg Curl (3×12), Hanging Leg Raises (3×15)",
    "Day 7": "Full Rest"
  },

  PushPullLegs_Cut: {
    "Day 1": "Push – Bench Press (4×8), DB Shoulder Press (4×10), Cable Flyes (3×15), Lateral Raises (4×15), Tricep Dips (3×12)",
    "Day 2": "Pull – Pull-Ups (4×8), Seated Cable Row (4×10), Straight-Arm Pulldown (3×12), Face Pulls (3×15), DB Curls (3×12)",
    "Day 3": "Legs – Squat (4×8), Romanian Deadlift (4×10), Bulgarian Split Squat (3×12), Leg Curls (3×15), Core Circuit",
    "Day 4": "Push – Incline DB Press (4×10), Arnold Press (3×10), Push-Up Finisher (3×15), 20 min Incline Walk",
    "Day 5": "Pull – Barbell Row (4×8), Lat Pulldown (4×12), Shrugs (3×12), Hammer Curls (3×12), 20 min Row/Bike",
    "Day 6": "Legs & Conditioning – Goblet Squat (4×12), Kettlebell Swings (4×15), Step-Ups (3×12), HIIT Sprints (15 min)",
    "Day 7": "Full Rest"
  }
};

/* ─── Diet Guidance Templates ─────────────────────────────────────────────── */

const DIET_PLANS = {
  Cut: {
    Goal: "Calorie Deficit – Fat Loss",
    Hydration: "3–4 litres of water daily",
    Avoid: "Processed sugar, fried foods, liquid calories, white bread"
  },
  Bulk: {
    Goal: "Calorie Surplus – Muscle Gain",
    Hydration: "3–4 litres of water daily",
    Avoid: "Empty-calorie junk food, skipped post-workout meals"
  },
  Maintain: {
    Goal: "Balanced Nutrition – Weight Maintenance",
    Hydration: "2.5–3.5 litres of water daily",
    Avoid: "Overeating, skipping meals, excess refined sugar"
  }
};

const VALID_GOALS = ["Cut", "Bulk", "Maintain"];
const VALID_EXP = ["Beginner", "Intermediate", "Advanced"];
const VALID_EQUIPMENT = ["gym", "dumbbells", "bodyweight"];
const VALID_SEX = ["male", "female"];
const VALID_ACTIVITY = ["sedentary", "light", "moderate", "active"];
const VALID_DIET = ["veg", "eggetarian", "non_veg"];
const VALID_DAYS = [3, 4, 5, 6];
const VALID_DIFFICULTY = ["too_easy", "just_right", "too_hard"];

const REQUIRED_PREDICT_FIELDS = [
  "weight",
  "height",
  "age",
  "sex",
  "activity_level",
  "days_per_week",
  "equipment",
  "diet_type",
  "goal",
  "experience",
];

function parseFiniteNumber(raw) {
  if (typeof raw === "boolean" || raw === null || raw === undefined || Array.isArray(raw)) {
    return NaN;
  }
  if (typeof raw === "string" && raw.trim() === "") {
    return NaN;
  }
  const num = Number(raw);
  return Number.isFinite(num) ? num : NaN;
}

function createApp(options = {}) {
  const app = express();

  const mlServiceUrl = options.mlServiceUrl || process.env.ML_SERVICE_URL || "http://127.0.0.1:5001";
  const corsRaw = options.corsOrigin !== undefined ? options.corsOrigin : process.env.CORS_ORIGIN;
  const corsOrigins = corsRaw
    ? corsRaw.split(",").map((origin) => origin.trim()).filter(Boolean)
    : null;
  const dbPath = options.dbPath || process.env.DB_PATH || path.join(__dirname, "data", "recommendations.db");

  const db = createDb(dbPath);
  const cache = new LRUCache({ maxEntries: 500, ttlMs: 3600000 });

  app.locals.db = db;
  app.locals.cache = cache;

  app.use(cors({
    ...(corsOrigins ? { origin: corsOrigins } : {}),
    exposedHeaders: ["X-Request-ID", "X-Cache"],
  }));
  app.use(express.json());

  /* ─── Request Tracing & Structured Logging ─────────────────────────────── */

  app.use((req, res, next) => {
    const incomingId = req.get("x-request-id");
    const requestId = incomingId && incomingId.trim() ? incomingId.trim() : crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader("X-Request-ID", requestId);
    res.locals.mlLatencyMs = null;
    res.locals.cacheStatus = "BYPASS";

    const startedAt = performance.now();
    res.on("finish", () => {
      const durationMs = Math.round((performance.now() - startedAt) * 100) / 100;
      console.log(JSON.stringify({
        timestamp: new Date().toISOString(),
        service: "backend",
        request_id: requestId,
        method: req.method,
        path: req.path,
        status_code: res.statusCode,
        ml_latency_ms: res.locals.mlLatencyMs,
        cache_status: res.locals.cacheStatus,
        duration_ms: durationMs,
      }));
    });

    next();
  });

  /* ─── Prediction Endpoint ──────────────────────────────────────────────── */

  app.post("/predict", async (req, res) => {
    try {
      const data = req.body;

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return res.status(400).json({ error: "Invalid JSON body." });
      }

      for (const field of REQUIRED_PREDICT_FIELDS) {
        if (!(field in data)) {
          return res.status(400).json({ error: `Missing field: '${field}'` });
        }
      }

      const goal = String(data.goal).trim();
      const experience = String(data.experience).trim();
      const equipment = String(data.equipment).trim();
      const sex = String(data.sex).trim();
      const activityLevel = String(data.activity_level).trim();
      const dietType = String(data.diet_type).trim();

      const categoryChecks = [
        ["goal", goal, VALID_GOALS],
        ["experience", experience, VALID_EXP],
        ["equipment", equipment, VALID_EQUIPMENT],
        ["sex", sex, VALID_SEX],
        ["activity_level", activityLevel, VALID_ACTIVITY],
        ["diet_type", dietType, VALID_DIET],
      ];
      for (const [name, val, allowed] of categoryChecks) {
        if (!allowed.includes(val)) {
          return res.status(400).json({
            error: `Invalid ${name} '${val}'. Choose: ${allowed.join(", ")}`,
          });
        }
      }

      const weight = parseFiniteNumber(data.weight);
      const height = parseFiniteNumber(data.height);
      if (Number.isNaN(weight) || Number.isNaN(height)) {
        return res.status(400).json({ error: "Weight and height must be numbers." });
      }
      if (weight < 20 || weight > 300) {
        return res.status(400).json({ error: "Weight must be between 20 and 300 kg." });
      }
      if (height < 100 || height > 250) {
        return res.status(400).json({ error: "Height must be between 100 and 250 cm." });
      }

      const age = parseFiniteNumber(data.age);
      if (Number.isNaN(age) || !Number.isInteger(age) || age < 16 || age > 80) {
        return res.status(400).json({ error: "Age must be an integer between 16 and 80." });
      }

      const daysPerWeek = parseFiniteNumber(data.days_per_week);
      if (Number.isNaN(daysPerWeek) || !Number.isInteger(daysPerWeek) || !VALID_DAYS.includes(daysPerWeek)) {
        return res.status(400).json({
          error: `Invalid days_per_week '${data.days_per_week}'. Choose: ${VALID_DAYS.join(", ")}`,
        });
      }

      const normalizedInputs = {
        weight,
        height,
        age,
        sex,
        activity_level: activityLevel,
        days_per_week: daysPerWeek,
        equipment,
        diet_type: dietType,
        goal,
        experience,
      };

      const cacheKey = buildCacheKey(normalizedInputs);
      let cached = cache.get(cacheKey);
      let planName;
      let modelVersion;
      let nutrition;

      if (cached) {
        ({ plan: planName, modelVersion, nutrition } = cached);
        res.setHeader("X-Cache", "HIT");
        res.locals.cacheStatus = "HIT";
        res.locals.mlLatencyMs = 0;
      } else {
        const mlStart = performance.now();
        const response = await axios.post(
          `${mlServiceUrl}/ml-predict`,
          normalizedInputs,
          {
            timeout: 10000,
            headers: { "X-Request-ID": req.requestId },
          }
        );
        res.locals.mlLatencyMs = Math.round((performance.now() - mlStart) * 100) / 100;

        planName = response.data && response.data.plan;
        modelVersion = response.data && response.data.model_version;
        nutrition = response.data && response.data.nutrition;

        if (typeof planName !== "string" || !Object.hasOwn(WORKOUT_PLANS, planName)) {
          throw new Error(`Unexpected plan from ML service: ${JSON.stringify(planName)}`);
        }
        if (typeof modelVersion !== "string" || !modelVersion) {
          throw new Error("Missing model_version from ML service");
        }
        if (!nutrition || typeof nutrition !== "object" || !Array.isArray(nutrition.meals)) {
          throw new Error("Missing or invalid nutrition payload from ML service");
        }

        cache.set(cacheKey, { plan: planName, modelVersion, nutrition });
        res.setHeader("X-Cache", "MISS");
        res.locals.cacheStatus = "MISS";
      }

      const recommendationId = crypto.randomUUID();
      db.insertRecommendation({
        id: recommendationId,
        requestId: req.requestId,
        inputs: normalizedInputs,
        predictedPlan: planName,
        nutrition,
        modelVersion,
      });

      return res.json({
        recommendationId,
        plan: planName,
        modelVersion,
        workout: WORKOUT_PLANS[planName],
        nutrition,
        diet: DIET_PLANS[goal] || {},
        message: "Follow this plan consistently for 4 weeks for best results!",
      });
    } catch (error) {
      console.error(error.message);
      return res.status(500).json({ error: "Prediction failed" });
    }
  });

  /* ─── Feedback & Stats Endpoints ───────────────────────────────────────── */

  app.get("/recommendations/stats", (req, res) => {
    return res.json(db.getStats());
  });

  app.post("/recommendations/:id/feedback", (req, res) => {
    const data = req.body;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return res.status(400).json({ error: "Invalid JSON body." });
    }

    const { rating, difficulty, completed_week: completedWeek } = data;

    if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Rating must be an integer between 1 and 5." });
    }

    const diffStr = typeof difficulty === "string" ? difficulty.trim() : "";
    if (!VALID_DIFFICULTY.includes(diffStr)) {
      return res.status(400).json({
        error: `Invalid difficulty '${difficulty}'. Choose: ${VALID_DIFFICULTY.join(", ")}`,
      });
    }

    if (typeof completedWeek !== "boolean") {
      return res.status(400).json({ error: "completed_week must be a boolean." });
    }

    const rec = db.getRecommendation(req.params.id);
    if (!rec) {
      return res.status(404).json({ error: "Recommendation not found." });
    }

    const feedback = db.insertFeedback({
      id: crypto.randomUUID(),
      recommendationId: req.params.id,
      rating,
      difficulty: diffStr,
      completedWeek,
    });

    return res.status(201).json(feedback);
  });

  /* ─── Health Route ─────────────────────────────────────────────────────── */

  app.get("/health", (req, res) => {
    res.json({
      status: "ok",
      cache: cache.stats(),
    });
  });

  /* ─── Error Handling ───────────────────────────────────────────────────── */

  app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Invalid JSON body." });
    }

    const status = err.status || 500;
    if (status >= 500) console.error(err);

    return res.status(status).json({
      error: status < 500 ? err.message : "Internal server error",
    });
  });

  return app;
}

const app = createApp();
const PORT = Number(process.env.PORT) || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = { app, createApp, WORKOUT_PLANS, DIET_PLANS };
