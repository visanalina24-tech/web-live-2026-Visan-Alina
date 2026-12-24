import assert from "node:assert/strict";
import test from "node:test";
import { Dispatcher } from "./ws-dispatcher.mjs";
import { runPair } from "./console-demo.mjs";

test(
  "răspunsurile inversate păstrează ordinea apelanților",
  { timeout: 3000 },
  async () => {
    assert.deepEqual(await runPair(), {
      arrivals: [
        ["r2", 1],
        ["r1", 0],
      ],
      results: [10, 20],
    });
  },
);

test("un ID cunoscut cu tipul greșit de răspuns rămâne în așteptare", async () => {
  const socket = new EventTarget();
  let command;
  socket.send = (data) => {
    command = JSON.parse(data);
  };
  const dispatcher = new Dispatcher(socket);
  const result = dispatcher.request("sum", { a: 10, b: 20 });
  function reply(type, value) {
    const data = JSON.stringify({ type, requestId: command.requestId, result: value });
    socket.dispatchEvent(new MessageEvent("message", { data }));
  }
  reply("export.completed", 999);
  assert.equal(dispatcher.pendingCount, 1);
  reply("sum.completed", 30);
  assert.equal(dispatcher.pendingCount, 0);
  assert.equal(await result, 30);
});
