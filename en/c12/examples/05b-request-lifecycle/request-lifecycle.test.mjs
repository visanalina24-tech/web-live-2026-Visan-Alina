import assert from "node:assert/strict";
import test from "node:test";
import { start } from "./console-demo.mjs";

for (const outcome of [
  "completed",
  "failed",
  "aborted",
  "timeout",
  "closed",
  "disposed",
]) {
  test(outcome, async (t) => {
    const clear = t.mock.method(globalThis, "clearTimeout");
    const controller = new AbortController();
    const request = start(controller.signal, 20);
    assert.deepEqual(request.inspect(), {
      outcome: "pending",
      timers: 1,
      listeners: 1,
    });
    if (outcome === "aborted") {
      controller.abort();
    } else if (outcome === "timeout") {
      await new Promise((resolve) => setTimeout(resolve, 40));
    } else {
      request.finish(outcome);
    }
    assert.deepEqual(request.inspect(), { outcome, timers: 0, listeners: 0 });
    assert.equal(clear.mock.callCount(), 1);
    assert.equal(request.finish("late"), false);
    assert.equal(request.inspect().outcome, outcome);
  });
}
