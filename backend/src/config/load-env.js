const path = require("node:path");
const dotenv = require("dotenv");

const rootDirectory = path.resolve(__dirname, "../../..");
const envFiles = [
  path.join(rootDirectory, ".env.local"),
  path.join(rootDirectory, ".env"),
  path.join(rootDirectory, "backend", ".env.local"),
  path.join(rootDirectory, "backend", ".env")
];

function loadEnv() {
  for (const envFile of envFiles) {
    dotenv.config({ path: envFile });
  }
}

module.exports = loadEnv;
