import assert from "node:assert/strict";
import test from "node:test";
import { createApp, demoQueue } from "./server.mjs";

const request = async (queue) => {
  const server = createApp({ queue }).listen(0);
  const response = await fetch(`http://127.0.0.1:${server.address().port}/exports`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  server.close();
  return response;
};

test("202 urmează după enqueue așteptat și identifică starea queued", async () => {
  let settled = false;
  const response = await request({
    async add() {
      await new Promise((r) => setTimeout(r, 10));
      settled = true;
      return { id: "j1" };
    },
  });
  assert.equal(settled, true);
  assert.equal(response.status, 202);
  assert.equal(response.headers.get("location"), "/jobs/j1");
  assert.deepEqual(await response.json(), { id: "j1", status: "queued" });
});

test("eșecul enqueue nu poate produce o acceptare falsă", async () =>
  assert.equal(
    (
      await request({
        async add() {
          throw new Error("offline");
        },
      })
    ).status,
    503,
  ));

test("Location identifică doar joburile acceptate", async (t) => {
  const server = createApp({ queue: demoQueue }).listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const submit = (fail) =>
    fetch(base + "/exports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format: "json", simulation: { fail } }),
    });
  const success = await submit(false);
  assert.equal(success.status, 202);
  const location = success.headers.get("location");
  const job = await success.json();
  assert.equal(location, "/jobs/" + job.id);
  assert.deepEqual(await (await fetch(base + location)).json(), job);
  const failure = await submit(true);
  assert.equal(failure.status, 503);
  assert.equal(failure.headers.has("location"), false);
  assert.deepEqual(await failure.json(), { error: "queue_unavailable" });
});
