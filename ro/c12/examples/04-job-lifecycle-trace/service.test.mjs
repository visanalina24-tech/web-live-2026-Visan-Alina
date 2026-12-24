import assert from "node:assert/strict";
import test from "node:test";
import { createJobService } from "./service.mjs";

test("BullMQ → HTTP + SSE", { timeout: 5000 }, async (t) => {
  const service = createJobService({ stepMs: 200 });
  t.after(() => service.close());
  const server = service.app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  await service.queue.pause();
  const response = await fetch(base + "/jobs", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "report" }),
  });
  assert.equal(response.status, 202);
  const { id, status } = await response.json();
  assert.equal(status, "queued");
  const url = base + response.headers.get("location");
  async function events(resume = false) {
    const response = await fetch(url + "/events");
    assert.match(response.headers.get("content-type"), /text\/event-stream/);
    if (resume) {
      await service.queue.resume();
    }
    return (await response.text())
      .trim()
      .split("\n\n")
      .map((line) => JSON.parse(line.slice(6)));
  }
  const views = await events(true);
  assert.ok(views.every((view) => view.id === id));
  assert.ok(views.some((view) => view.progress === 50));
  const final = {
    id,
    status: "completed",
    progress: 100,
    result: { message: "Processed report" },
  };
  assert.deepEqual(views.at(-1), final);
  assert.deepEqual(await (await fetch(url)).json(), final);
  assert.deepEqual(await events(), [final]);
});

test("progresul întârziat nu redeschide un job finalizat", async (t) => {
  const service = createJobService();
  t.after(() => service.close());
  await service.worker.waitUntilReady();
  const job = { id: "done" };
  service.worker.emit("completed", job, { message: "ok" });
  service.worker.emit("progress", job, 30);
  assert.equal(service.projections.get(job.id).status, "completed");
  service.worker.emit("failed", job);
  assert.deepEqual(service.projections.get(job.id), {
    id: "done",
    status: "completed",
    progress: 100,
    result: { message: "ok" },
  });
});

test("progresul nu scade, iar eșecul este definitiv", async (t) => {
  const service = createJobService();
  t.after(() => service.close());
  await service.worker.waitUntilReady();
  const job = { id: "export", progress: 30 };
  service.worker.emit("progress", job, 80);
  service.worker.emit("progress", job, 30);
  assert.equal(service.projections.get(job.id).progress, 80);
  service.worker.emit("failed", job);
  service.worker.emit("completed", job, { message: "late" });
  service.worker.emit("progress", job, 95);
  assert.deepEqual(service.projections.get(job.id), {
    id: "export",
    status: "failed",
    progress: 80,
    error: "job_failed",
  });
});
