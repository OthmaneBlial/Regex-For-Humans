import { Worker } from "node:worker_threads";

/** @param {string} source @param {string} flags @param {string[]} samples
 * @returns {Promise<Array<{value: string, index: number}|null>>}
 */
export function checkExamples(source, flags, samples) {
  if (samples.some((sample) => sample.length > 2048)) {
    throw new Error("Keep test text within 2,048 UTF-16 code units.");
  }
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./regex-check-worker.js", import.meta.url), {
      workerData: { source, flags, samples },
    });
    const timer = setTimeout(() => {
      void worker.terminate();
      reject(new Error("Testing stopped after 1.2 seconds."));
    }, 1200);
    worker.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    worker.once("message", (matches) => {
      clearTimeout(timer);
      resolve(matches);
    });
    worker.once("exit", () => {
      clearTimeout(timer);
      reject(new Error("The test worker stopped before returning a result."));
    });
  });
}
