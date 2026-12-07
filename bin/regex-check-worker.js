import { parentPort, workerData } from "node:worker_threads";

const { source, flags, samples } = workerData;
parentPort?.postMessage(
  samples.map((/** @type {string} */ sample) => {
    const match = new RegExp(source, flags).exec(sample);
    return match ? { value: match[0], index: match.index } : null;
  }),
);
