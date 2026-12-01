import fs from "node:fs";
import { startBackend, startFrontend, stopProcess, readProcessIds, syncPythonEnvironment, testDbPath, tmpDir, writeProcessIds } from "./helpers/app";

export default async function globalSetup(): Promise<void> {
  fs.mkdirSync(tmpDir, { recursive: true });
  const leftover = readProcessIds();
  stopProcess(leftover.backend);
  stopProcess(leftover.frontend);
  for (const suffix of ["", "-wal", "-shm"]) {
    fs.rmSync(`${testDbPath}${suffix}`, { force: true });
  }
  syncPythonEnvironment();
  const backend = await startBackend();
  writeProcessIds({ backend });
  const frontend = await startFrontend();
  writeProcessIds({ backend, frontend });
}
