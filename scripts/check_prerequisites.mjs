// Checks that Node and uv are ready before dev, seed and test run.
import { spawnSync } from "node:child_process";

const minimumNodeMajor = 24;
const nodeMajor = Number(process.versions.node.split(".")[0]);
const problems = [];

if (nodeMajor < minimumNodeMajor) {
  problems.push(
    `Node ${process.versions.node} is too old. Install Node ${minimumNodeMajor} or later from https://nodejs.org`,
  );
}

const uvCheck = spawnSync("uv --version", { stdio: "ignore", shell: true });
if (uvCheck.status !== 0) {
  problems.push(
    "uv is not installed or not on your PATH. Install it from https://docs.astral.sh/uv/getting-started/installation/ and open a new terminal.",
  );
}

if (problems.length > 0) {
  console.error("Accountable can't start yet:");
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
  process.exit(1);
}
