// node --test test/offline.test.mjs     What the model reads when OpenSERP is not running.
import assert from "node:assert/strict";
import { test } from "node:test";

process.env.PI_OPENSERP_URL = "http://127.0.0.1:9"; // nothing listens there
const tools = {};
(await import("../src/web-search.ts")).default({ registerTool: (t) => (tools[t.name] = t) });
test("web_search says how to start OpenSERP", async () => {
  await assert.rejects(tools.web_search.execute("1", { query: "x" }), /did not answer at http:\/\/127\.0\.0\.1:9\. Start it with: docker run/);
});
