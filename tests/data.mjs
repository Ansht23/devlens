import { test } from "node:test";
import assert from "node:assert/strict";
const url = (process.env.BASE_URL || "http://localhost:3000") + "/api/data";
function visitor() {
  let cookie = "";
  return async (data, status = 200) => {
    const r = await fetch(url, {
      method: data ? "POST" : "GET",
      headers: {
        "Content-Type": "application/json",
        "x-app": "devlens",
        cookie,
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    if (r.headers.get("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    const result = await r.json();
    assert.equal(
      r.status,
      status,
      (data?.action || "home") + " " + (result.error || ""),
    );
    return result;
  };
}
test("Load snapshots, persist watchlist and isolate visitors", async () => {
  const a = visitor(),
    b = visitor(),
    repo = "vercel/next.js";
  const r = await a({ action: "repo", repo: "https://github.com/" + repo });
  assert.equal(r.data.name, repo);
  assert.ok(r.data.commits.length <= 100);
  assert.ok(r.data.pulls.length <= 30);
  assert.ok(r.data.readme.words > 0);
  await a({ action: "bookmark", repo, add: true });
  assert.deepEqual((await a({ action: "repo", repo })).saved, [repo]);
  assert.deepEqual((await b({ action: "repo", repo })).saved, []);
  await a({ action: "repo", repo: "not a repository" }, 400);
  assert.deepEqual(
    (await a({ action: "bookmark", repo, add: false })).saved,
    [],
  );
});

test("Comparison loads both snapshots and retains the first when the second is invalid", async () => {
  const api = visitor();
  const ok = await api({
    action: "repo",
    repo: "vercel/next.js",
    vs: "react/react",
  });
  assert.equal(ok.comparison.data.name, "react/react");
  const partial = await api({
    action: "repo",
    repo: "vercel/next.js",
    vs: "?",
  });
  assert.equal(partial.data.name, "vercel/next.js");
  assert.equal(partial.comparison, null);
});
