require("../src/config/load-env")();

const port = Number(process.env.PORT) || 4000;
const healthUrl = process.env.HEALTHCHECK_URL || `http://127.0.0.1:${port}/api/health`;

async function main() {
  const response = await fetch(healthUrl, { signal: AbortSignal.timeout(5000) });
  const body = await response.json();
  if (!response.ok || body.success !== true || body.database !== "connected") {
    throw new Error(`Health endpoint returned HTTP ${response.status} with status "${body.status || "unknown"}".`);
  }
  console.log("K-Play API health check passed.");
}

main().catch((error) => {
  console.error("K-Play API health check failed:", error.message);
  process.exitCode = 1;
});
