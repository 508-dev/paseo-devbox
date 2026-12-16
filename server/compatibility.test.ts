import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { URL } from "node:url";
import type { PluginServerContext } from "@getpaseo/plugin/server";
import contribute from "../index.server.ts";
import { workspaceInventoryRpc } from "../shared/inventory.ts";

test("the SDK being tested satisfies the published Paseo minimum", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("../paseo-plugin.json", import.meta.url), "utf8"),
  );
  const sdk = JSON.parse(
    await readFile(
      new URL("../node_modules/@getpaseo/plugin/package.json", import.meta.url),
      "utf8",
    ),
  );
  const range = manifest.requirements.paseo;
  assert.match(range, /^>=\d+\.\d+\.\d+$/);
  const minimum = range.slice(2).split(".").map(Number);
  const version = sdk.version.split(".").map(Number);
  assert.ok(version.every(Number.isInteger));
  for (let i = 0; i < 3; i++) {
    if (version[i] !== minimum[i]) {
      assert.ok(version[i] > minimum[i], `SDK ${sdk.version} is below ${range}`);
      break;
    }
  }
});

test("the registered RPC scopes discovery to the requested workspace and rejects near matches", async () => {
  let invoke: (input: { workspaceId: string }, context: unknown) => Promise<unknown> = async () =>
    assert.fail("RPC not registered");
  const stop = contribute({
    handle(contract: unknown, handler: typeof invoke) {
      assert.equal(contract, workspaceInventoryRpc);
      invoke = handler;
    },
  } as unknown as PluginServerContext);
  const calls: unknown[] = [];
  const list = async (options: unknown) => {
    calls.push(options);
    return { entries: [{ id: "wks_api_copy" }], pageInfo: {} };
  };
  try {
    const result = await invoke({ workspaceId: "wks_api" }, { paseo: { workspaces: { list } } });
    assert.deepEqual(calls, [
      { includeBackground: true, filter: { query: "wks_api" }, page: { limit: 200 } },
    ]);
    assert.deepEqual(result, {
      status: "workspace_unavailable",
      services: [],
      declaredServices: [],
      workspace: null,
    });
  } finally {
    stop();
  }
});
