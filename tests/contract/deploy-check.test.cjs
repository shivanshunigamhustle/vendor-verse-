const { test } = require("node:test");
const assert = require("node:assert/strict");
const { checkDeploy } = require("../../infra/check-deploy.cjs");

const api = "https://api.example.test";
const site = "https://site.example.test";
const okHeaders = {
  "access-control-allow-origin": site,
  "access-control-allow-methods": "GET, POST",
  "access-control-allow-headers": "content-type",
};

function mockFetch({ readyStatus = 200, preflightStatus = 204, headers = okHeaders, siteStatus = 200, scriptStatus = 200, bundle = `${api}/v1` } = {}) {
  return async (url, init) => {
    if (url.endsWith("/health/live")) return new Response(null, { status: 200 });
    if (url.endsWith("/health/ready")) return new Response(null, { status: readyStatus });
    if (init.method === "OPTIONS") {
      assert.equal(init.headers["Access-Control-Request-Headers"], "content-type");
      return new Response(null, { status: preflightStatus, headers });
    }
    if (url === site) return new Response("<script src='/assets/app.js?v=1'></script>", { status: siteStatus });
    if (url === `${site}/assets/app.js?v=1`) return new Response(bundle, { status: scriptStatus });
    throw new Error(`Unexpected URL ${url}`);
  };
}

test("deployment check succeeds when health, CORS and bundle are valid", async () => {
  assert.equal(await checkDeploy([api, site], mockFetch(), () => {}), 0);
});

test("deployment check fails for unhealthy dependencies, invalid preflight and failed assets", async () => {
  for (const options of [
    { readyStatus: 503 },
    { preflightStatus: 403 },
    { headers: { ...okHeaders, "access-control-allow-headers": "authorization" } },
    { siteStatus: 404 },
    { scriptStatus: 404 },
    { bundle: "no API URL" },
  ]) {
    assert.equal(await checkDeploy([api, site], mockFetch(options), () => {}), 1, JSON.stringify(options));
  }
});

test("deployment check requires both API and site", async () => {
  assert.equal(await checkDeploy([api], mockFetch(), () => {}), 2);
});
