import assert from "node:assert/strict";
import test from "node:test";
import { Dispatcher } from "./ws-dispatcher.mjs";
import { runPair } from "./console-demo.mjs";

test("reversed replies preserve caller order", { timeout: 3000 }, async () => {
  assert.deepEqual(await runPair(), {
    arrivals: [
      ["r2", 1],
      ["r1", 0],
    ],
    results: [10, 20],
  });
});

test("a known ID with the wrong reply type stays pending", async () => {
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
