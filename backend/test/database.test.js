require("../src/config/load-env")();

const assert = require("node:assert/strict");
const test = require("node:test");

test("PostgreSQL connects and executes SELECT 1", {
  skip: !process.env.DATABASE_URL && "DATABASE_URL is not configured."
}, async () => {
  const pool = require("../src/db");
  try {
    const result = await pool.query("SELECT 1 AS connected");
    assert.equal(result.rows[0].connected, 1);
  } finally {
    await pool.end();
  }
});
