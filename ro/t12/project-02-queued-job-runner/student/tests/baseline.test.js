import assert from "node:assert/strict";
import test from "node:test";
import { processExport } from "../src/export-processor.js";
import { loadRedisConfig } from "../src/queue-runtime.js";
import { createStatusStore } from "../src/status-store.js";
import { fixture, withApp } from "./helpers.js";

test("procesorul furnizat raportează progresul și întoarce un descriptor sigur", async () => { const progress = []; const result = await processExport({ id: "j1", data: { reportId: "r1" }, updateProgress: async (value) => progress.push(value) }); assert.deepEqual(progress, [25, 75]); assert.deepEqual(result, { downloadId: "download-j1", format: "csv" }); });
test("configurația Redis și store-ul de stare furnizate sunt izolate", () => { assert.deepEqual(loadRedisConfig({ REDIS_URL: "redis://localhost:6387/2" }), { host: "localhost", port: 6387, db: 2, maxRetriesPerRequest: null }); assert.throws(() => loadRedisConfig({})); const one = createStatusStore(); const two = createStatusStore(); one.set("j", { jobId: "j", status: "queued" }); assert.equal(two.get("j"), null); });
test("infrastructura aplicației furnizate pornește cu un ciclu de viață passthrough", async () => { const { app } = fixture(); await withApp(app, async (url) => assert.equal((await fetch(`${url}/health`)).status, 200)); });
