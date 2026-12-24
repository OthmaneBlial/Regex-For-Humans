/** @typedef {import('../src/race.js').Job} Job */
/** @typedef {import('../src/speed.js').Outcome} Outcome */

/** Runs one job at a time in a worker, and stops it when it says nothing for a second.
 * A new job replaces the one still running: nobody waits for its answer anymore.
 * @returns {(job: Job) => Promise<Outcome>}
 */
export function createRunner() {
  /** @type {Worker|undefined} */
  let idle;
  /** @type {(() => void)|undefined} */
  let stop;
  return (job) => {
    stop?.();
    const worker =
      idle ?? new Worker(new URL("./race-worker.js", import.meta.url), { type: "module" });
    const warm = worker === idle;
    idle = undefined;
    return new Promise((resolve, reject) => {
      /** @type {any[]} */
      const messages = [];
      let timer = 0;
      const limit = window.setTimeout(() => finish("late"), 12_000);
      const finish = (/** @type {Outcome['end']} */ end) => {
        window.clearTimeout(timer);
        window.clearTimeout(limit);
        stop = undefined;
        worker.onmessage = null;
        worker.onerror = null;
        if (end === "done") idle = worker;
        else worker.terminate();
        resolve({ messages, end });
      };
      const wait = (/** @type {number} */ milliseconds) => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => finish("stuck"), milliseconds);
      };
      stop = () => finish("late");
      // Loading the worker takes time once; a trace is one regex on one text.
      const patience = job.kind === "find" ? 1500 : job.kind === "trace" ? 1000 : 5000;
      wait(warm ? patience : 5000);
      worker.onmessage = ({ data }) => {
        if (data === "done") return finish("done");
        messages.push(data);
        wait(data.milliseconds === null ? 1000 : patience);
      };
      worker.onerror = (event) => {
        finish("stuck");
        reject(new Error(event.message || "The test worker could not start."));
      };
      worker.postMessage(job);
    });
  };
}
