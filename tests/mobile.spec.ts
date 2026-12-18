import fs from "node:fs";
import { chromium, expect, test } from "@playwright/test";

const SYSTEM_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function launchBrowser() {
  return chromium.launch({
    headless: true,
    ...(fs.existsSync(SYSTEM_CHROME) ? { executablePath: SYSTEM_CHROME } : {}),
  });
}

test.describe("Mobile Viewport & Public Share / Push Contracts (412x915)", () => {
  test("public / and /sign-in have zero horizontal overflow on Nothing Phone 2a (412x915)", async ({
    baseURL,
  }) => {
    const browser = await launchBrowser();
    try {
      const context = await browser.newContext({
        viewport: { width: 412, height: 915 },
        isMobile: true,
        hasTouch: true,
      });
      const page = await context.newPage();
      const pageErrors: string[] = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      for (const route of ["/", "/sign-in", "/portfolio"]) {
        await page.goto(`${baseURL}${route}`, { waitUntil: "networkidle" });
        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          bodyWidth: document.body.scrollWidth,
        }));
        expect(
          metrics.scrollWidth,
          `${route} scrollWidth (${metrics.scrollWidth}) exceeded innerWidth (${metrics.innerWidth})`
        ).toBeLessThanOrEqual(metrics.innerWidth);
        expect(
          metrics.bodyWidth,
          `${route} body.scrollWidth (${metrics.bodyWidth}) exceeded innerWidth (${metrics.innerWidth})`
        ).toBeLessThanOrEqual(metrics.innerWidth);
      }

      expect(pageErrors).toEqual([]);
      await context.close();
    } finally {
      await browser.close();
    }
  });

  test("public share route handles private/missing notes cleanly without login redirect", async ({
    request,
  }) => {
    const res = await request.get("/share/non-existent-share-id", {
      maxRedirects: 0,
    });
    expect([200, 404]).toContain(res.status());
    expect(res.headers()["location"] ?? "").not.toContain("/sign-in");
    const html = await res.text();
    expect(html).toContain("Private or Unavailable");
  });

  test("web-push subscription endpoint rejects unauthenticated requests", async ({
    request,
  }) => {
    expect((await request.get("/api/notifications/subscribe")).status()).toBe(401);
    expect(
      (
        await request.post("/api/notifications/subscribe", {
          data: { endpoint: "https://example.com", keys: { p256dh: "a", auth: "b" } },
        })
      ).status()
    ).toBe(401);
    expect((await request.put("/api/notifications/subscribe", { data: {} })).status()).toBe(
      401
    );
  });
});
