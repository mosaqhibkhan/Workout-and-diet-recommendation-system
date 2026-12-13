const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const { LRUCache } = require("../cache");

/* ─── Fake Flask ML service ───────────────────────────────────────────────── */

let mlHandler;
let mlRequests;
const mlServer = http.createServer((req, res) => {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    mlRequests.push({
      url: req.url,
      headers: req.headers,
      body: JSON.parse(body),
    });
    mlHandler(req, res, JSON.parse(body));
  });
});

const sendJson = (res, status, payload) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
};

const SAMPLE_NUTRITION = {
  bmr: 1678.8,
  tdee: 2602.1,
  target_calories: 2152.1,
  macros_g: { protein: 144, carbs: 264.5, fat: 57.6 },
  diet_type: "non_veg",
  solver: "linprog",
  meals: [
    { slot: "breakfast", items: [{ name: "Rolled Oats", grams: 100, calories: 379, protein: 13.2, carbs: 67.7, fat: 6.5 }], totals: { calories: 379, protein: 13.2, carbs: 67.7, fat: 6.5 } },
    { slot: "lunch", items: [{ name: "Grilled Chicken Breast", grams: 150, calories: 247.5, protein: 46.5, carbs: 0, fat: 5.4 }], totals: { calories: 247.5, protein: 46.5, carbs: 0, fat: 5.4 } },
    { slot: "snack", items: [{ name: "Banana", grams: 120, calories: 106.8, protein: 1.3, carbs: 27.4, fat: 0.4 }], totals: { calories: 106.8, protein: 1.3, carbs: 27.4, fat: 0.4 } },
    { slot: "dinner", items: [{ name: "Baked Salmon", grams: 150, calories: 312, protein: 30.6, carbs: 0, fat: 20.1 }], totals: { calories: 312, protein: 30.6, carbs: 0, fat: 20.1 } },
  ],
  totals: { calories: 1045.3, protein: 91.6, carbs: 95.1, fat: 32.4 },
};

function selectTestPlan(body) {
  const bmi = body.weight / (body.height / 100) ** 2;
  if (bmi >= 30 || body.age >= 55) {
    return body.goal === "Cut" ? "LowImpact_FatLoss" : "JointSafe_Strength";
  }
  if (body.equipment === "bodyweight") {
    return body.experience === "Beginner" ? "Calisthenics_Beginner" : "Calisthenics_Advanced";
  }
  if (body.days_per_week === 3) return `FullBody_${body.goal}`;
  if (body.days_per_week === 4) return `UpperLower_${body.goal}`;
  if (body.experience === "Beginner") return `UpperLower_${body.goal}`;
  if (body.goal === "Maintain") return "UpperLower_Maintain";
  return `PushPullLegs_${body.goal}`;
}

const defaultMlHandler = (req, res, body) =>
  sendJson(res, 200, {
    plan: selectTestPlan(body),
    model_version: "v2-gradient_boosting-test",
    nutrition: { ...SAMPLE_NUTRITION, diet_type: body.diet_type },
  });

let app;
let server;
let baseUrl;
let WORKOUT_PLANS;
let DIET_PLANS;

before(async () => {
  await new Promise((resolve) => mlServer.listen(0, "127.0.0.1", resolve));
  process.env.ML_SERVICE_URL = `http://127.0.0.1:${mlServer.address().port}`;
  process.env.DB_PATH = ":memory:";
  const mod = require("../app");
  ({ app, WORKOUT_PLANS, DIET_PLANS } = mod);
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  app.locals.db.close();
  server.close();
  mlServer.close();
});

beforeEach(() => {
  mlHandler = defaultMlHandler;
  mlRequests = [];
  app.locals.cache.clear();
});

const VALID = {
  weight: 72,
  height: 175,
  age: 28,
  sex: "male",
  activity_level: "moderate",
  days_per_week: 4,
  equipment: "gym",
  diet_type: "non_veg",
  goal: "Cut",
  experience: "Beginner",
};

const predict = async (body, headers = {}) => {
  const res = await fetch(`${baseUrl}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, data: await res.json() };
};

/* ─── Health & Tracing ───────────────────────────────────────────────────── */

test("GET /health returns status and cache stats", async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  assert.ok(res.headers.get("x-request-id"));
  assert.deepEqual(await res.json(), {
    status: "ok",
    cache: { hits: 0, misses: 0, size: 0 },
  });
});

test("X-Request-ID is echoed and forwarded to Flask", async () => {
  const traceId = "req-trace-999";
  const { status, headers } = await predict(VALID, { "X-Request-ID": traceId });
  assert.equal(status, 200);
  assert.equal(headers.get("x-request-id"), traceId);
  assert.equal(mlRequests.length, 1);
  assert.equal(mlRequests[0].headers["x-request-id"], traceId);
});

/* ─── Input Validation ───────────────────────────────────────────────────── */

const REQUIRED = [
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

for (const field of REQUIRED) {
  test(`missing field '${field}' -> 400`, async () => {
    const body = { ...VALID };
    delete body[field];
    const { status, data } = await predict(body);
    assert.equal(status, 400);
    assert.equal(data.error, `Missing field: '${field}'`);
    assert.equal(mlRequests.length, 0);
  });
}

const invalidCases = [
  [{ goal: "Shred" }, "Invalid goal 'Shred'. Choose: Cut, Bulk, Maintain"],
  [{ experience: "Pro" }, "Invalid experience 'Pro'. Choose: Beginner, Intermediate, Advanced"],
  [{ equipment: "kettlebell" }, "Invalid equipment 'kettlebell'. Choose: gym, dumbbells, bodyweight"],
  [{ sex: "other" }, "Invalid sex 'other'. Choose: male, female"],
  [{ activity_level: "extreme" }, "Invalid activity_level 'extreme'. Choose: sedentary, light, moderate, active"],
  [{ diet_type: "keto" }, "Invalid diet_type 'keto'. Choose: veg, eggetarian, non_veg"],
  [{ weight: "abc" }, "Weight and height must be numbers."],
  [{ weight: true }, "Weight and height must be numbers."],
  [{ weight: 19 }, "Weight must be between 20 and 300 kg."],
  [{ weight: 301 }, "Weight must be between 20 and 300 kg."],
  [{ height: 99 }, "Height must be between 100 and 250 cm."],
  [{ height: 251 }, "Height must be between 100 and 250 cm."],
  [{ age: 15 }, "Age must be an integer between 16 and 80."],
  [{ age: 81 }, "Age must be an integer between 16 and 80."],
  [{ age: 25.5 }, "Age must be an integer between 16 and 80."],
  [{ days_per_week: 2 }, "Invalid days_per_week '2'. Choose: 3, 4, 5, 6"],
  [{ days_per_week: 4.5 }, "Invalid days_per_week '4.5'. Choose: 3, 4, 5, 6"],
];

for (const [override, message] of invalidCases) {
  test(`invalid input ${JSON.stringify(override)} -> 400`, async () => {
    const { status, data } = await predict({ ...VALID, ...override });
    assert.equal(status, 400);
    assert.equal(data.error, message);
    assert.equal(mlRequests.length, 0);
  });
}

test("malformed JSON -> 400 with a JSON error body", async () => {
  const res = await fetch(`${baseUrl}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{ not json",
  });
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: "Invalid JSON body." });
});

test("non-JSON content type -> 400", async () => {
  const res = await fetch(`${baseUrl}/predict`, { method: "POST", body: "weight=72" });
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { error: "Invalid JSON body." });
});

test("CORS allows any origin and exposes tracing/cache headers when CORS_ORIGIN is unset", async () => {
  const res = await fetch(`${baseUrl}/health`, { headers: { Origin: "http://localhost:5173" } });
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
  const exposed = res.headers.get("access-control-expose-headers") || "";
  assert.match(exposed, /X-Request-ID/i);
  assert.match(exposed, /X-Cache/i);
});

/* ─── All 12 Plan Mappings & Response Shape ──────────────────────────────── */

const TWELVE_PLAN_CASES = [
  [{ weight: 105, height: 175, goal: "Cut" }, "LowImpact_FatLoss"],
  [{ weight: 105, height: 175, goal: "Bulk" }, "JointSafe_Strength"],
  [{ equipment: "bodyweight", experience: "Beginner" }, "Calisthenics_Beginner"],
  [{ equipment: "bodyweight", experience: "Advanced" }, "Calisthenics_Advanced"],
  [{ days_per_week: 3, goal: "Cut" }, "FullBody_Cut"],
  [{ days_per_week: 3, goal: "Bulk" }, "FullBody_Bulk"],
  [{ days_per_week: 3, goal: "Maintain" }, "FullBody_Maintain"],
  [{ days_per_week: 4, goal: "Cut" }, "UpperLower_Cut"],
  [{ days_per_week: 4, goal: "Bulk" }, "UpperLower_Bulk"],
  [{ days_per_week: 4, goal: "Maintain" }, "UpperLower_Maintain"],
  [{ days_per_week: 5, goal: "Bulk", experience: "Intermediate" }, "PushPullLegs_Bulk"],
  [{ days_per_week: 6, goal: "Cut", experience: "Advanced" }, "PushPullLegs_Cut"],
];

test("WORKOUT_PLANS contains all 12 canonical 7-day templates", () => {
  const expectedNames = TWELVE_PLAN_CASES.map(([, p]) => p).sort();
  assert.deepEqual(Object.keys(WORKOUT_PLANS).sort(), expectedNames);
  for (const schedule of Object.values(WORKOUT_PLANS)) {
    assert.deepEqual(Object.keys(schedule), [
      "Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7",
    ]);
  }
});

for (const [override, expectedPlan] of TWELVE_PLAN_CASES) {
  test(`maps inputs to ${expectedPlan}`, async () => {
    const input = { ...VALID, ...override };
    const { status, data } = await predict(input);
    assert.equal(status, 200);
    assert.equal(data.plan, expectedPlan);
    assert.deepEqual(data.workout, WORKOUT_PLANS[expectedPlan]);
    assert.deepEqual(data.diet, DIET_PLANS[input.goal]);
  });
}

test("response shape includes recommendationId, modelVersion, and nutrition", async () => {
  const { data } = await predict(VALID);
  assert.deepEqual(
    Object.keys(data).sort(),
    ["diet", "message", "modelVersion", "nutrition", "plan", "recommendationId", "workout"]
  );
  assert.equal(typeof data.recommendationId, "string");
  assert.ok(data.recommendationId.length >= 32);
  assert.equal(data.modelVersion, "v2-gradient_boosting-test");
  assert.equal(data.nutrition.meals.length, 4);
});

/* ─── LRU Cache Behavior ─────────────────────────────────────────────────── */

test("SHA-256 LRU cache returns MISS then HIT, skips Flask, and persists new recommendationId", async () => {
  const first = await predict({ ...VALID, weight: "72" });
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("x-cache"), "MISS");
  assert.equal(mlRequests.length, 1);

  const second = await predict({ ...VALID, weight: 72 });
  assert.equal(second.status, 200);
  assert.equal(second.headers.get("x-cache"), "HIT");
  assert.equal(mlRequests.length, 1);
  assert.notEqual(second.data.recommendationId, first.data.recommendationId);
  assert.equal(second.data.plan, first.data.plan);

  const health = await (await fetch(`${baseUrl}/health`)).json();
  assert.deepEqual(health.cache, { hits: 1, misses: 1, size: 1 });
});

test("LRUCache unit behavior: maxEntries eviction and TTL expiry", () => {
  const tiny = new LRUCache({ maxEntries: 2, ttlMs: 5000 });
  tiny.set("a", 1);
  tiny.set("b", 2);
  assert.equal(tiny.get("a"), 1); // refreshes "a", so "b" is now LRU
  tiny.set("c", 3); // evicts "b"
  assert.equal(tiny.get("b"), undefined);
  assert.equal(tiny.get("a"), 1);
  assert.equal(tiny.get("c"), 3);

  const expiring = new LRUCache({ maxEntries: 10, ttlMs: -1 });
  expiring.set("x", 42);
  assert.equal(expiring.get("x"), undefined);
});

/* ─── SQLite Persistence, Feedback & Stats ───────────────────────────────── */

test("feedback loop: 201 on valid feedback, 400 on invalid inputs, 404 on unknown id, stats reflect rows", async () => {
  const statsBefore = await (await fetch(`${baseUrl}/recommendations/stats`)).json();

  const { data: pred1 } = await predict(VALID);
  const { data: pred2 } = await predict({ ...VALID, goal: "Bulk" });

  // 404 unknown recommendation id
  const notFound = await fetch(`${baseUrl}/recommendations/non-existent-id/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rating: 5, difficulty: "just_right", completed_week: true }),
  });
  assert.equal(notFound.status, 404);

  // 400 invalid rating / difficulty / completed_week
  for (const badBody of [
    { rating: 0, difficulty: "just_right", completed_week: true },
    { rating: 6, difficulty: "just_right", completed_week: true },
    { rating: 4.5, difficulty: "just_right", completed_week: true },
    { rating: 4, difficulty: "impossible", completed_week: true },
    { rating: 4, difficulty: "just_right", completed_week: "yes" },
  ]) {
    const bad = await fetch(`${baseUrl}/recommendations/${pred1.recommendationId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(badBody),
    });
    assert.equal(bad.status, 400);
  }

  // 201 valid feedback submissions
  const fb1 = await fetch(`${baseUrl}/recommendations/${pred1.recommendationId}/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rating: 5, difficulty: "just_right", completed_week: true }),
  });
  assert.equal(fb1.status, 201);
  const fb1Json = await fb1.json();
  assert.equal(fb1Json.recommendationId, pred1.recommendationId);
  assert.equal(fb1Json.rating, 5);
  assert.equal(fb1Json.completedWeek, true);

  const fb2 = await fetch(`${baseUrl}/recommendations/${pred2.recommendationId}/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rating: 3, difficulty: "too_hard", completed_week: false }),
  });
  assert.equal(fb2.status, 201);

  const statsAfter = await (await fetch(`${baseUrl}/recommendations/stats`)).json();
  assert.equal(statsAfter.total_recommendations, statsBefore.total_recommendations + 2);
  assert.equal(statsAfter.total_feedback, statsBefore.total_feedback + 2);
  assert.ok(typeof statsAfter.average_rating === "number");
  assert.ok(statsAfter.difficulty_breakdown.just_right >= 1);
  assert.ok(statsAfter.difficulty_breakdown.too_hard >= 1);
});

/* ─── ML Service Failures ────────────────────────────────────────────────── */

const failureHandlers = {
  "ML service returns 500": (req, res) => sendJson(res, 500, { error: "boom" }),
  "ML service returns 400": (req, res) => sendJson(res, 400, { error: "bad input" }),
  "ML service drops the connection": (req) => req.socket.destroy(),
  "ML response has no plan": (req, res) => sendJson(res, 200, { model_version: "v2", nutrition: SAMPLE_NUTRITION }),
  "ML response has an unknown plan": (req, res) => sendJson(res, 200, { plan: "Yoga_Beginner", model_version: "v2", nutrition: SAMPLE_NUTRITION }),
  "ML response plan is an Object prototype key": (req, res) => sendJson(res, 200, { plan: "constructor", model_version: "v2", nutrition: SAMPLE_NUTRITION }),
  "ML response plan is not a string": (req, res) => sendJson(res, 200, { plan: ["FullBody_Cut"], model_version: "v2", nutrition: SAMPLE_NUTRITION }),
  "ML response missing nutrition": (req, res) => sendJson(res, 200, { plan: "UpperLower_Cut", model_version: "v2" }),
  "ML response is not JSON": (req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("UpperLower_Cut");
  },
};

for (const [name, handler] of Object.entries(failureHandlers)) {
  test(`${name} -> 500 Prediction failed`, async () => {
    mlHandler = handler;
    const { status, data } = await predict(VALID);
    assert.equal(status, 500);
    assert.deepEqual(data, { error: "Prediction failed" });
  });
}
