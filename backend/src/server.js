require("./config/load-env")();

const createApp = require("./app");
const pool = require("./db");

const port = Number(process.env.PORT) || 4000;
const app = createApp();

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`K-Play API listening on port ${port}`);
});

function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
