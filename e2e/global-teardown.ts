import fs from "node:fs";
import { processFile, readProcessIds, stopProcess } from "./helpers/app";

export default async function globalTeardown(): Promise<void> {
  const ids = readProcessIds();
  stopProcess(ids.frontend);
  stopProcess(ids.backend);
  fs.rmSync(processFile, { force: true });
}
