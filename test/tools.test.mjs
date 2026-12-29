// node --test test/tools.test.mjs     The two tools, against a fake OpenSERP on this computer.
import assert from "node:assert/strict";
import http from "node:http";
import { after, test } from "node:test";

const asked = [];
const server = http.createServer((q, r) => {
  asked.push(new URL(q.url, "http://x"));
  r.setHeader("content-type", "application/json");
  r.end(JSON.stringify({ results: [{ title: "Pi\u200b docs", url: "https://pi.dev/", snippet: "about pi" }, { title: "no link" }] }));
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
after(() => server.close());
process.env.PI_OPENSERP_URL = `http://127.0.0.1:${server.address().port}/`;
process.env.PI_OPENSERP_ENGINES = "bing";
const tools = {};
(await import("../src/web-search.ts")).default({ registerTool: (t) => (tools[t.name] = t) });
const run = async (name, params) => (await tools[name].execute("1", params)).content[0].text;

test("web_search asks the configured server and engines", async () => {
  const text = await run("web_search", { query: "pi agent", count: 3 });
  assert.match(text, /1\. Pi docs\n {3}https:\/\/pi\.dev\/\n {3}about pi/);
  assert.match(text, /untrusted text from the web/);
  assert.doesNotMatch(text, /no link/);
  assert.equal(asked[0].pathname, "/mega/search");
  assert.deepEqual(["text", "limit", "engines"].map((k) => asked[0].searchParams.get(k)), ["pi agent", "3", "bing"]);
});
test("web_read refuses this computer and the local network", async () => {
  for (const url of [process.env.PI_OPENSERP_URL, "http://localhost/", "http://[::1]/", "http://192.168.1.1/", "http://[::ffff:127.0.0.1]/", "http://[64:ff9b::7f00:1]/", "http://169.254.169.254/"]) {
    await assert.rejects(run("web_read", { url }), /local network/, url);
  }
  await assert.rejects(run("web_read", { url: "file:///etc/passwd" }), /Only http/);
});
