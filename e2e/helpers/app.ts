// Starts, stops and reseeds the app used by the end-to-end tests.
// The tests run their own backend (port 8100) and frontend (port 5180) on e2e/.tmp/test.db,
// so a running dev app and the owner's data are never touched.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const repoRoot = path.resolve(__dirname, "..", "..");
export const tmpDir = path.join(repoRoot, "e2e", ".tmp");
export const testDbPath = path.join(tmpDir, "test.db");
export const processFile = path.join(tmpDir, "processes.json");
export const ownerDbPath = path.join(repoRoot, "data", "accountable.db");

export const apiPort = 8100;
export const webPort = 5180;
export const apiUrl = `http://localhost:${apiPort}`;
export const webUrl = `http://localhost:${webPort}`;

const pythonPath =
  process.platform === "win32"
    ? path.join(repoRoot, ".venv", "Scripts", "python.exe")
    : path.join(repoRoot, ".venv", "bin", "python");

type ProcessIds = { backend?: number; frontend?: number };

function assertTestDatabase(): void {
  if (path.resolve(testDbPath) === path.resolve(ownerDbPath)) {
    throw new Error("End-to-end tests refuse to run against data/accountable.db");
  }
}

function backendEnv(): NodeJS.ProcessEnv {
  assertTestDatabase();
  return { ...process.env, ACCOUNTABLE_DB_PATH: testDbPath, PYTHONUNBUFFERED: "1" };
}

export function readProcessIds(): ProcessIds {
  if (!fs.existsSync(processFile)) return {};
  return JSON.parse(fs.readFileSync(processFile, "utf8")) as ProcessIds;
}

export function writeProcessIds(ids: ProcessIds): void {
  fs.mkdirSync(tmpDir, { recursive: true });
  fs.writeFileSync(processFile, JSON.stringify(ids));
}

export function syncPythonEnvironment(): void {
  const result = spawnSync("uv sync --frozen", { cwd: repoRoot, shell: true, stdio: "inherit" });
  if (result.status !== 0) throw new Error("uv sync failed");
}

function startDetached(command: string, args: string[], options: { cwd: string; env: NodeJS.ProcessEnv; logName: string }): number {
  fs.mkdirSync(tmpDir, { recursive: true });
  const log = fs.openSync(path.join(tmpDir, options.logName), "a");
  const child = spawn(command, args, {
    cwd: options.cwd,
    env: options.env,
    detached: true,
    windowsHide: true,
    stdio: ["ignore", log, log],
  });
  child.unref();
  if (child.pid === undefined) throw new Error(`Could not start ${command}`);
  return child.pid;
}

/** True if something answers at `url` within a second. */
export async function isAnswering(url: string): Promise<boolean> {
  try {
    await fetch(url, { signal: AbortSignal.timeout(1_000) });
    return true;
  } catch {
    return false;
  }
}

export async function waitForUrl(url: string, timeoutMs = 60_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function waitForPortToClose(url: string, timeoutMs = 20_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      await fetch(url);
    } catch {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`The server at ${url} did not stop`);
}

export function stopProcess(pid: number | undefined): void {
  if (pid === undefined) return;
  try {
    if (process.platform === "win32") {
      spawnSync(`taskkill /pid ${pid} /T /F`, { shell: true, stdio: "ignore" });
    } else {
      process.kill(-pid, "SIGTERM");
    }
  } catch {
    // already stopped
  }
}

export async function startBackend(): Promise<number> {
  const pid = startDetached(
    pythonPath,
    ["-m", "uvicorn", "app.main:app", "--app-dir", "backend", "--port", String(apiPort)],
    { cwd: repoRoot, env: backendEnv(), logName: "backend.log" },
  );
  await waitForUrl(`${apiUrl}/api/health`);
  return pid;
}

export async function startFrontend(): Promise<number> {
  const viteBin = path.join(repoRoot, "node_modules", "vite", "bin", "vite.js");
  const pid = startDetached(process.execPath, [viteBin, "--bypass-lock"], {
    cwd: path.join(repoRoot, "frontend"),
    env: {
      ...process.env,
      API_TARGET: apiUrl,
      WEB_PORT: String(webPort),
      VITE_CACHE_DIR: path.join(tmpDir, "vite-cache"),
    },
    logName: "frontend.log",
  });
  await waitForUrl(webUrl);
  return pid;
}

/** Stops the backend and starts a new one on the same database, as a restart would. */
export async function restartBackend(): Promise<void> {
  const ids = readProcessIds();
  stopProcess(ids.backend);
  await waitForPortToClose(`${apiUrl}/api/health`);
  const backend = await startBackend();
  writeProcessIds({ ...readProcessIds(), backend });
}

/** Resets the test database to the sample data with the real seed command (R3). */
export function reseed(extraArgs: string[] = []): void {
  const result = spawnSync(pythonPath, [path.join("backend", "seed.py"), ...extraArgs], {
    cwd: repoRoot,
    env: backendEnv(),
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`Seed failed: ${result.stderr || result.stdout}`);
  }
}

export async function api<T = unknown>(pathAndQuery: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}${pathAndQuery}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!response.ok) {
    throw new Error(`${init?.method ?? "GET"} ${pathAndQuery} returned ${response.status}: ${await response.text()}`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
