import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "vite";

for (const [app, port, title] of [
  ["web", 5173, "AgentWatch"],
  ["store", 5174, "Form &amp; Field"],
]) {
  test(`${app} serves a standalone React entry on its assigned origin`, async (t) => {
    const server = await createServer({ root: `apps/${app}`, logLevel: "error" });
    t.after(() => server.close());
    assert.equal(server.config.server.port, port);
    assert.equal(server.config.server.strictPort, true);
    assert.equal(server.config.server.host, "127.0.0.1");

    // Use an ephemeral port so this test can run alongside pnpm dev.
    await server.listen(0);
    const origin = server.resolvedUrls.local[0];
    const page = await fetch(origin);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.ok(html.includes(`<title>${title}</title>`));
    assert.ok(html.includes('id="root"'));

    const entryPath = "/src/main.tsx";
    assert.ok(html.includes(`src="${entryPath}"`));
    const entry = await fetch(new URL(entryPath, origin));
    assert.equal(entry.status, 200);
    assert.match(entry.headers.get("content-type"), /javascript/);
  });
}
