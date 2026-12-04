require("../src/config/load-env")();

const fs = require("node:fs");
const path = require("node:path");
const pool = require("../src/db");

async function main() {
  const client = await pool.connect();
  let transactionOpen = false;
  try {
    const sql = fs.readFileSync(path.join(__dirname, "../database/001_initial_schema.sql"), "utf8");
    await client.query("BEGIN");
    transactionOpen = true;
    await client.query("SELECT pg_advisory_xact_lock($1, $2)", [113190, 1]);
    await client.query(sql);
    await client.query("COMMIT");
    transactionOpen = false;
    console.log("K-Play database schema applied successfully.");
  } catch (error) {
    if (transactionOpen) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Database migration rollback failed:", rollbackError.code || rollbackError.name);
      }
    }
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Database migration failed:", error.code || error.message);
  process.exitCode = 1;
});
