import { Worker } from "node:worker_threads";

/** Run a job from src/race.js, and stop it when it says nothing for a second.
 * @type {import('../src/speed.js').Runner}
 */
export function runJob(job) {
  return new Promise((resolve, reject) => {
    /** @type {any[]} */
    const messages = [];
    const worker = new Worker(new URL("./race-worker.js", import.meta.url), { workerData: job });
    /** @type {NodeJS.Timeout|undefined} */
    let timer;
    const limit = setTimeout(() => end("late"), 12_000);
    const end = (/** @type {import('../src/speed.js').Outcome['end']} */ how) => {
      clearTimeout(timer);
      clearTimeout(limit);
      void worker.terminate();
      resolve({ messages, end: how });
    };
    // Starting a worker takes longer than a second on a busy machine, so the first wait is longer.
    const wait = (/** @type {number} */ milliseconds) => {
      clearTimeout(timer);
      timer = setTimeout(() => end("stuck"), milliseconds);
    };
    wait(5000);
    worker.on("message", (message) => {
      if (message === "done") end("done");
      else {
        messages.push(message);
        wait(message.milliseconds === null ? 1000 : 5000);
      }
    });
    worker.once("error", (error) => {
      clearTimeout(timer);
      clearTimeout(limit);
      reject(error);
    });
  });
}
