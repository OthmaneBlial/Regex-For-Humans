import { work } from "../src/race.js";

self.onmessage = ({ data }) => {
  work(data, (message) => self.postMessage(message));
  self.postMessage("done");
};
