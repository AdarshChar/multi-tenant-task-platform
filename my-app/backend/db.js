const crypto = require("crypto");
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
require("dotenv").config();

// Absolute path so the database file always lands in backend/, regardless of cwd.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  //Need this for cloud db's like AWS RDS (soon to be implemented)
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false} : false, });

async function initDb() {
  // 1. Create tables (Postgres enforces foreign keys by default—no PRAGMA needed)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      due_date TIMESTAMPTZ
    );
  `);

  //add user_id column if it doesn't exist yet
  await pool.query(`
    ALTER TABLE tasks
    ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
  `);

  //assign any orphan tasks to a seed user
  const { rows: countRows } = await pool.query(
    "SELECT COUNT(*)::int AS count FROM tasks WHERE user_id IS NULL"
  );
  const orphanCount = countRows[0].count;

  if (orphanCount > 0) {
    const seedEmail = "default@email.com";
    const { rows: userRows } = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [seedEmail]
    );

    let defaultUserId;
    if (userRows.length === 0) {
      // Random password: the seed account only holds legacy tasks and is not meant for login.
      const passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
      const { rows: inserted } = await pool.query(
        "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id",
        [seedEmail, passwordHash]
      );
      defaultUserId = inserted[0].id;
    } else {
      defaultUserId = userRows[0].id;
    }

    await pool.query("UPDATE tasks SET user_id = $1 WHERE user_id IS NULL", [
      defaultUserId,
    ]);
  }
}

module.exports = { pool, initDb };