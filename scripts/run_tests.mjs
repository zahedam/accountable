// `npm test`: runs every suite (backend unit, frontend unit, end-to-end), even after one fails,
// then prints a summary and exits non-zero if any suite failed.
import { spawnSync } from "node:child_process";

const suites = [
  { name: "Backend unit tests (pytest)", command: "npm run test:backend" },
  { name: "Frontend unit tests (Vitest)", command: "npm run test:frontend" },
  { name: "End-to-end tests (Playwright)", command: "npm run test:e2e" },
];

const results = suites.map((suite) => {
  console.log(`\n=== ${suite.name} ===\n`);
  const started = Date.now();
  const run = spawnSync(suite.command, { stdio: "inherit", shell: true });
  return { ...suite, passed: run.status === 0, seconds: Math.round((Date.now() - started) / 1000) };
});

console.log("\n=== Summary ===");
for (const result of results) {
  console.log(`${result.passed ? "PASS" : "FAIL"}  ${result.name} (${result.seconds}s)`);
}

const failed = results.filter((result) => !result.passed);
if (failed.length > 0) {
  console.log(`\n${failed.length} of ${results.length} suites failed.`);
  process.exit(1);
}
console.log(`\nAll ${results.length} suites passed.`);
