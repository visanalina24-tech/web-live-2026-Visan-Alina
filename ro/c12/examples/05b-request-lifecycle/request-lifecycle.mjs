// Urmărește o singură cerere. Identifică primul eveniment terminal și numără imediat temporizatoarele și ascultătorii de anulare rămași.
export function start(signal, timeoutMs, onFinish = () => {}) {
  let timer;
  let outcome;
  let listening = false;
  const abort = () => finish("aborted");

  function finish(reason) {
    if (outcome) {
      return false;
    }
    outcome = reason;
    clearTimeout(timer);
    timer = undefined;
    signal.removeEventListener("abort", abort);
    listening = false;
    onFinish(reason);
    return true;
  }

  if (signal.aborted) {
    abort();
  } else {
    signal.addEventListener("abort", abort);
    listening = true;
    timer = setTimeout(() => finish("timeout"), timeoutMs);
  }

  return {
    finish,
    inspect: () => ({
      outcome: outcome ?? "pending",
      timers: Number(timer !== undefined),
      listeners: Number(listening),
    }),
  };
}
