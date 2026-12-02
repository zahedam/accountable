import fs from "node:fs";
import {
  apiPort,
  apiUrl,
  isAnswering,
  readProcessIds,
  startBackend,
  startFrontend,
  stopProcess,
  syncPythonEnvironment,
  testDbPath,
  tmpDir,
  webPort,
  webUrl,
  writeProcessIds,
} from "./helpers/app";

export default async function globalSetup(): Promise<void> {
  fs.mkdirSync(tmpDir, { recursive: true });

  // Two runs at once share the test ports and the test database, and break each other:
  // each one resets the database and takes over the other's servers. So never start beside one.
  if ((await isAnswering(`${apiUrl}/api/health`)) || (await isAnswering(webUrl))) {
    throw new Error(
      `Another end-to-end test run is already using ports ${apiPort} and ${webPort}. ` +
        "Wait for it to finish, or stop it, then run the tests again.",
    );
  }

  // Nothing answers, so any servers recorded by an earlier run are gone or stuck: clear them up.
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
