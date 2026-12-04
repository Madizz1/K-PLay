const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const sourceDirectories = ["src", "scripts", "test"];
const files = [];

function collectJavaScriptFiles(directory) {
  if (!fs.existsSync(directory)) return;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      collectJavaScriptFiles(entryPath);
    } else if (entry.isFile() && entry.name.endsWith(".js")) {
      files.push(entryPath);
    }
  }
}

for (const directory of sourceDirectories) {
  collectJavaScriptFiles(path.join(__dirname, "..", directory));
}

for (const file of files) {
  execFileSync(process.execPath, ["--check", file], { stdio: "inherit" });
}

console.log(`JavaScript syntax validation passed for ${files.length} files.`);
