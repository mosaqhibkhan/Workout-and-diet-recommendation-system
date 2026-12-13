const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

function createDb(dbPath = path.join(__dirname, "data", "recommendations.db")) {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY,
      request_id TEXT,
      inputs_json TEXT NOT NULL,
      predicted_plan TEXT NOT NULL,
      nutrition_json TEXT NOT NULL,
      model_version TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS plan_feedback (
      id TEXT PRIMARY KEY,
      recommendation_id TEXT NOT NULL REFERENCES recommendations(id),
      rating INTEGER NOT NULL,
      difficulty TEXT NOT NULL,
      completed_week INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const insertRecStmt = db.prepare(`
    INSERT INTO recommendations (
      id, request_id, inputs_json, predicted_plan, nutrition_json, model_version, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const getRecStmt = db.prepare(`
    SELECT id, request_id, inputs_json, predicted_plan, nutrition_json, model_version, created_at
    FROM recommendations
    WHERE id = ?
  `);

  const insertFeedbackStmt = db.prepare(`
    INSERT INTO plan_feedback (
      id, recommendation_id, rating, difficulty, completed_week, created_at
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  const countRecsStmt = db.prepare(`SELECT COUNT(*) AS count FROM recommendations`);
  const feedbackAggStmt = db.prepare(`
    SELECT
      COUNT(*) AS total_feedback,
      AVG(rating) AS average_rating
    FROM plan_feedback
  `);
  const difficultyStmt = db.prepare(`
    SELECT difficulty, COUNT(*) AS count
    FROM plan_feedback
    GROUP BY difficulty
  `);

  function insertRecommendation({
    id,
    requestId,
    inputs,
    predictedPlan,
    nutrition,
    modelVersion,
    createdAt = new Date().toISOString(),
  }) {
    insertRecStmt.run(
      id,
      requestId || null,
      JSON.stringify(inputs),
      predictedPlan,
      JSON.stringify(nutrition),
      modelVersion,
      createdAt
    );
    return id;
  }

  function getRecommendation(id) {
    return getRecStmt.get(id) || null;
  }

  function insertFeedback({
    id,
    recommendationId,
    rating,
    difficulty,
    completedWeek,
    createdAt = new Date().toISOString(),
  }) {
    insertFeedbackStmt.run(
      id,
      recommendationId,
      rating,
      difficulty,
      completedWeek ? 1 : 0,
      createdAt
    );
    return {
      id,
      recommendationId,
      rating,
      difficulty,
      completedWeek: Boolean(completedWeek),
      createdAt,
    };
  }

  function getStats() {
    const recRow = countRecsStmt.get();
    const fbRow = feedbackAggStmt.get();
    const diffRows = difficultyStmt.all();

    const difficultyBreakdown = {
      too_easy: 0,
      just_right: 0,
      too_hard: 0,
    };
    for (const row of diffRows) {
      if (Object.hasOwn(difficultyBreakdown, row.difficulty)) {
        difficultyBreakdown[row.difficulty] = Number(row.count);
      }
    }

    const totalFeedback = Number(fbRow.total_feedback || 0);
    const averageRating =
      totalFeedback > 0 && fbRow.average_rating !== null
        ? Math.round(Number(fbRow.average_rating) * 100) / 100
        : null;

    return {
      total_recommendations: Number(recRow.count || 0),
      total_feedback: totalFeedback,
      average_rating: averageRating,
      difficulty_breakdown: difficultyBreakdown,
    };
  }

  function close() {
    db.close();
  }

  return {
    insertRecommendation,
    getRecommendation,
    insertFeedback,
    getStats,
    close,
  };
}

module.exports = { createDb };
