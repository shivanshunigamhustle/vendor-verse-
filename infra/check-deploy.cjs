// Checks that deployed web and mobile can reach the deployed backend.
// Usage: node infra/check-deploy.cjs <api base> <site origin> [<site origin> ...]
// e.g.   node infra/check-deploy.cjs https://vendor-verse-backend-server.onrender.com https://vendor-verse-hlba.onrender.com https://vendor-verse-web.onrender.com
// Checks: backend liveness and database readiness, then for each site: the browser CORS preflight for the OTP call, and that the
// site's built JavaScript contains the API URL (otherwise it is running on the in-memory mock).
async function checkDeploy(args, fetchImpl = fetch, log = console.log) {
  const [api, ...sites] = args.map((v) => v.replace(/\/+$/, ""));
  if (!api || sites.length === 0) {
    log("Usage: node infra/check-deploy.cjs <api base> <site origin> [...]");
    return 2;
  }
  let failed = false;
  const report = (ok, text) => {
    log(`${ok ? "PASS" : "FAIL"}  ${text}`);
    if (!ok) failed = true;
  };
  const get = (url, init) => fetchImpl(url, { signal: AbortSignal.timeout(90000), ...init });
  for (const endpoint of ["live", "ready"]) {
    try {
      const health = await get(`${api}/v1/health/${endpoint}`);
      report(health.ok, `backend ${endpoint} ${api}/v1/health/${endpoint} -> ${health.status}`);
    } catch (e) {
      report(false, `backend ${endpoint} unreachable (${e.message}); a sleeping free instance can need a retry`);
    }
  }
  for (const site of sites) {
    try {
      const pre = await get(`${api}/v1/auth/otp/request`, {
        method: "OPTIONS",
        headers: { Origin: site, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type" },
      });
      const allowed = pre.headers.get("access-control-allow-origin");
      const methods = pre.headers.get("access-control-allow-methods") ?? "";
      const headers = pre.headers.get("access-control-allow-headers") ?? "";
      const hasToken = (value, token) => value.split(",").some((v) => v.trim().toLowerCase() === token);
      report(pre.ok && allowed === site && hasToken(methods, "post") && hasToken(headers, "content-type"),
        `CORS ${site} -> HTTP ${pre.status}, origin ${allowed ?? "not allowed"}, methods ${methods || "missing"}, headers ${headers || "missing"}`);
    } catch (e) {
      report(false, `CORS ${site}: ${e.message}`);
    }
    try {
      const page = await get(site);
      if (!page.ok) throw new Error(`site returned HTTP ${page.status}`);
      const html = await page.text();
      const scripts = [...html.matchAll(/\bsrc=["']([^"']+\.js(?:\?[^"']*)?)["']/g)].map((m) => new URL(m[1], site + "/").href);
      let found = false;
      for (const src of scripts) {
        const response = await get(src);
        if (!response.ok) throw new Error(`script returned HTTP ${response.status}: ${src}`);
        if ((await response.text()).includes(`${api}/v1`)) found = true;
      }
      report(found, `${site} bundle ${found ? "contains" : "does NOT contain"} ${api}/v1${found ? "" : " (VITE_API_BASE_URL missing at build; rebuild)"}`);
    } catch (e) {
      report(false, `${site} bundle: ${e.message}`);
    }
  }
  return failed ? 1 : 0;
}

if (require.main === module) {
  checkDeploy(process.argv.slice(2)).then((code) => { process.exitCode = code; });
}

module.exports = { checkDeploy };
