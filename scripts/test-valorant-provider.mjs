/**
 * Deterministic service regression checks; no network access is used.
 * Run with: node scripts/test-valorant-provider.mjs
 */

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const projectRoot = path.resolve(import.meta.dirname, "..");
const tempRoot = await mkdtemp(path.join(os.tmpdir(), "valorix-service-tests-"));
const compile = async (sourcePath, outputPath, replacements = []) => {
  let source = await readFile(path.join(projectRoot, sourcePath), "utf8");
  for (const [from, to] of replacements) source = source.replaceAll(from, to);
  const result = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: sourcePath,
  });
  await writeFile(path.join(tempRoot, outputPath), result.outputText);
};

try {
  await compile("lib/valorant-catalog.ts", "valorant-catalog.mjs");
  await compile("services/valorant.ts", "valorant.mjs", [
    ['import "server-only";', ""],
    ['"@/lib/valorant-catalog"', '"./valorant-catalog.mjs"'],
  ]);
  const service = await import(pathToFileURL(path.join(tempRoot, "valorant.mjs")));
  const { listValorantCatalog, getValorantCatalogDetail, ValorantApiError } = service;
  const realFetch = globalThis.fetch;
  let requests = [];
  let respond = () => new Response(JSON.stringify({ status: 200, data: [] }), { status: 200 });
  globalThis.fetch = async (input, init) => {
    requests.push({ url: new URL(input), init });
    return respond(input, init);
  };

  const test = async (name, fn) => {
    await fn();
    console.log(`OK ${name}`);
    requests = [];
  };
  const rejectsApi = async (fn, matcher) => {
    await assert.rejects(fn, (error) => {
      assert.ok(error instanceof ValorantApiError, `expected ValorantApiError, got ${error}`);
      if (matcher) matcher(error);
      return true;
    });
  };

  try {
    await test("upstream 503 surfaces status and endpoint", async () => {
      respond = () => new Response("unavailable", { status: 503 });
      await rejectsApi(() => listValorantCatalog("agents"), (error) => {
        assert.equal(error.status, 503);
        assert.equal(error.endpoint, "/v1/agents");
      });
      assert.equal(requests.length, 1);
    });

    await test("malformed JSON is reported", async () => {
      respond = () => new Response("not-json", { status: 200 });
      await rejectsApi(() => listValorantCatalog("agents"), (error) => {
        assert.match(error.message, /invalid JSON/);
      });
    });

    await test("malformed envelopes are rejected", async () => {
      for (const payload of [null, [], { status: 200 }, { data: [] }, { status: "200", data: [] }]) {
        respond = () => new Response(JSON.stringify(payload), { status: 200 });
        await rejectsApi(() => listValorantCatalog("agents"));
      }
    });

    await test("missing UUID is rejected before fetch", async () => {
      await rejectsApi(() => getValorantCatalogDetail("agent", ""), (error) => {
        assert.match(error.message, /Invalid Valorant catalog UUID/);
      });
      assert.equal(requests.length, 0);
    });

    await test("nested detail path is composed and encoded", async () => {
      respond = () => new Response(JSON.stringify({ status: 200, data: { uuid: "item" } }), { status: 200 });
      await getValorantCatalogDetail("buddy-level", "a b");
      assert.equal(requests[0].url.pathname, "/v1/buddies/levels/a%20b");
    });

    await test("unsupported locale and filter are rejected before fetch", async () => {
      await rejectsApi(() => listValorantCatalog("agents", { language: "xx-XX" }));
      await rejectsApi(() => listValorantCatalog("agents", { filters: { unexpected: "x" } }));
      await rejectsApi(() => listValorantCatalog("agents", { filters: { isPlayableCharacter: "sometimes" } }));
      assert.equal(requests.length, 0);
    });

    await test("empty collection is a valid list", async () => {
      respond = () => new Response(JSON.stringify({ status: 200, data: [] }), { status: 200 });
      const result = await listValorantCatalog("agents");
      assert.deepEqual(result.data, []);
    });

    await test("null detail item is treated as not found", async () => {
      respond = () => new Response(JSON.stringify({ status: 200, data: null }), { status: 200 });
      await rejectsApi(() => getValorantCatalogDetail("agent", "missing"), (error) => {
        assert.equal(error.status, 404);
        assert.match(error.message, /not found/);
      });
    });
  } finally {
    globalThis.fetch = realFetch;
  }
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}

console.log("PASS: 8 deterministic Valorant service regression checks");
