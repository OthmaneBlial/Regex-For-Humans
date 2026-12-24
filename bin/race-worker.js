import { parentPort, workerData } from "node:worker_threads";
import { work } from "../src/race.js";

work(workerData, (message) => parentPort?.postMessage(message));
parentPort?.postMessage("done");
