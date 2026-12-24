import { parentPort, workerData } from "node:worker_threads";
import { work } from "../src/race.js";

parentPort?.postMessage("ready");
work(workerData, (message) => parentPort?.postMessage(message));
parentPort?.postMessage("done");
