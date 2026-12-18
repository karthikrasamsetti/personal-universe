import { expect, test } from "@playwright/test";

test.describe("Personal Universe Security & Core Contract", () => {
  test("public landing page & PWA assets return 200", async ({ request }) => {
    const home = await request.get("/");
    expect(home.status()).toBe(200);
    const html = await home.text();
    expect(html).toContain("Personal Universe");

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    const manifestJson = await manifest.json();
    expect(manifestJson.short_name).toBe("Universe");

    const icon = await request.get("/icon.svg");
    expect(icon.status()).toBe(200);

    const sw = await request.get("/sw.js");
    expect(sw.status()).toBe(200);
  });

  test("private workspace routes redirect unauthenticated users to /sign-in", async ({
    request,
  }) => {
    for (const route of ["/pulse", "/quick", "/vaults", "/jobs", "/studio", "/ai", "/settings"]) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect([302, 303, 307, 308]).toContain(res.status());
      const location = res.headers()["location"] ?? "";
      expect(location).toContain("/sign-in");
    }
  });

  test("protected API routes reject unauthenticated access with 401", async ({
    request,
  }) => {
    for (const apiPath of [
      "/api/vaults",
      "/api/jobs",
      "/api/posts",
      "/api/preferences",
      "/api/portfolio",
      "/api/resources",
      "/api/export",
      "/api/tracker",
    ]) {
      const res = await request.get(apiPath);
      expect(res.status()).toBe(401);
    }

    const digestRes = await request.post("/api/notifications/digest");
    expect(digestRes.status()).toBe(401);

    const extCapture = await request.post("/api/capture/external", {
      data: { transcript: "weight 74kg" },
    });
    expect(extCapture.status()).toBe(401);

    const aiEval = await request.post("/api/ai/eval", {
      data: { prompt: "test" },
    });
    expect(aiEval.status()).toBe(401);
  });

  test("sign-in page renders cleanly", async ({ request }) => {
    const signIn = await request.get("/sign-in");
    expect(signIn.status()).toBe(200);
    const html = await signIn.text();
    expect(html).toContain("Personal Universe");
  });

  test("health endpoint reports database & cache architecture telemetry while cache revalidate requires auth", async ({
    request,
  }) => {
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    const body = await health.json();
    expect(body.ok).toBe(true);
    expect(body.database.status).toBe("healthy");
    expect(typeof body.database.latencyMs).toBe("number");
    expect(Array.isArray(body.architecture.cacheTags)).toBe(true);
    expect(body.architecture.cacheTags).toContain("pulse");

    const revalidate = await request.post("/api/cache/revalidate");
    expect(revalidate.status()).toBe(401);
  });
});
