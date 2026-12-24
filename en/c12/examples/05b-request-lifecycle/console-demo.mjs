// Isolate one request. Watch which event wins and count the timer and abort listener immediately afterwards.
import { getEventListeners } from "node:events";

import { start as startRequest } from "./request-lifecycle.mjs";

// Node can independently count listeners on this dedicated signal.
export function start(signal, timeoutMs) {
  const request = startRequest(signal, timeoutMs);
  return {
    finish: request.finish,
    inspect: () => ({
      ...request.inspect(),
      listeners: getEventListeners(signal, "abort").length,
    }),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const controller = new AbortController();
  const request = start(controller.signal, 1000);
  console.table([request.inspect()]);
  controller.abort();
  console.log("Late reply accepted?", request.finish("completed"));
  console.table([request.inspect()]);
}
