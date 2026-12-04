require("../src/config/load-env")();

const pool = require("../src/db");

async function main() {
  try {
    const result = await pool.query("SELECT 1 AS connected");
    if (result.rows[0]?.connected !== 1) {
      throw new Error("PostgreSQL returned an unexpected result for SELECT 1.");
    }
    console.log("PostgreSQL connection check passed.");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("PostgreSQL connection check failed:", error.code || error.message);
  process.exitCode = 1;
});
