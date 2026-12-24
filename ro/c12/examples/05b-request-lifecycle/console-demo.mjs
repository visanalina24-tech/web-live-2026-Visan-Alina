// Urmărește o singură cerere. Identifică primul eveniment terminal și numără imediat temporizatoarele și ascultătorii de anulare rămași.
import { getEventListeners } from "node:events";

import { start as startRequest } from "./request-lifecycle.mjs";

// Node poate număra independent ascultătorii acestui semnal dedicat.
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
  console.log("Răspuns întârziat acceptat?", request.finish("completed"));
  console.table([request.inspect()]);
}
