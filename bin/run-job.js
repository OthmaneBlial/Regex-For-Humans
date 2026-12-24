import { Worker } from "node:worker_threads";

/** Run a job from src/race.js, and stop it when it says nothing for a second.
 * @param {import('../src/race.js').Job} job @param {string|URL} [file] The worker, when a bundle moved it
 * @returns {Promise<import('../src/speed.js').Outcome>}
 */
export function runJob(job, file = new URL("./race-worker.js", import.meta.url)) {
  return new Promise((resolve, reject) => {
    /** @type {any[]} */
    const messages = [];
    const worker = new Worker(file, { workerData: job });
    /** @type {NodeJS.Timeout|undefined} */
    let timer;
    const limit = setTimeout(() => end("late"), 12_000);
    const end = (/** @type {import('../src/speed.js').Outcome['end']} */ how) => {
      clearTimeout(timer);
      clearTimeout(limit);
      void worker.terminate();
      resolve({ messages, end: how });
    };
    const wait = (/** @type {number} */ milliseconds) => {
      clearTimeout(timer);
      timer = setTimeout(() => end("stuck"), milliseconds);
    };
    // Starting a worker can take seconds on a busy machine.
    wait(5000);
    // "find" reports after every text; the other jobs can be busy without news.
    const patience = job.kind === "find" ? 1500 : 5000;
    worker.on("message", (message) => {
      if (message === "done") return end("done");
      if (message !== "ready") messages.push(message);
      wait(message.milliseconds === null ? 1000 : patience);
    });
    worker.once("error", (error) => {
      clearTimeout(timer);
      clearTimeout(limit);
      reject(error);
    });
  });
}
