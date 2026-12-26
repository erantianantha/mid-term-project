import { test, expect } from "@playwright/test";
const base = Date.UTC(2026, 0, 1) / 1000;
const series = (n: number, value: number) => Array(n).fill(value);
const data = {
  timezone: "UTC",
  current: {
    time: base + 23 * 3600,
    temperature_2m: 20,
    apparent_temperature: 18,
    relative_humidity_2m: 68,
    wind_speed_10m: 16,
    wind_direction_10m: 180,
    surface_pressure: 1001,
    weather_code: 0,
    is_day: 0,
    cloud_cover: 3,
  },
  hourly: {
    time: series(48, 0).map((_, i) => base + 3600 * i),
    temperature_2m: series(48, 20),
    precipitation_probability: series(48, 55),
    wind_speed_10m: series(48, 16),
  },
  daily: {
    time: series(7, 0).map((_, i) => base + 86400 * i),
    temperature_2m_max: series(7, 24),
    temperature_2m_min: series(7, 15),
    weather_code: series(7, 2),
    precipitation_probability_max: series(7, 55),
    sunrise: series(7, base + 21600),
    sunset: series(7, base + 64800),
  },
};
for (const width of [375, 1280])
  test("dashboard at " + width, async ({ page, context }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 12.97165, longitude: 77.5911 });
    await page.setViewportSize({ width, height: 810 });
    await page.route("https://api.open-meteo.com/**", (r) =>
      r.fulfill({ json: data }),
    );
    await page.route("https://geocoding-api.open-meteo.com/**", (r) =>
      r.fulfill({
        json: {
          results: [
            {
              name: "York",
              country: "United Kingdom",
              latitude: 53,
              longitude: -1,
            },
          ],
        },
      }),
    );
    await page.goto("/");
    await expect(page.locator(".chart button")).toHaveCount(24);
    await expect(page.locator(".week button")).toHaveCount(7);
    await page.locator(".week button").nth(1).click();
    await expect(page.locator(".sun")).toContainText("2 Jan");
    await page.getByText("Precip.", { exact: true }).click();
    await page.locator(".chart button").nth(1).click();
    await expect(page.locator(".hourly p")).toContainText("00:00 · 55%");
    await page.getByLabel("City", { exact: true }).fill("York");
    await page.getByLabel("City", { exact: true }).press("Enter");
    await page.getByText("York, United Kingdom").click();
    await page.getByLabel("Save city", { exact: true }).click();
    await page.getByLabel("Change units").click();
    await page.reload();
    await expect(page.locator("h1")).toContainText("York");
    await expect(page.locator(".degrees")).toContainText("68°");
    await page.getByLabel("Remove saved city").click();
    const request = page.waitForRequest("https://api.open-meteo.com/**");
    await page.getByText("Use my location").click();
    expect(new URL((await request).url()).searchParams.get("latitude")).toBe(
      "12.97",
    );
    await expect(page.locator("h1")).toHaveText("Current location");
    await expect(page.locator(".hero")).toBeVisible();
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
test("request failure and permission denial", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: (_: unknown, deny: () => void) => deny() },
    }),
  );
  await page.route("https://api.open-meteo.com/**", (r) =>
    r.fulfill({ json: data }),
  );
  await page.route("https://api.open-meteo.com/**", (r) => r.abort(), {
    times: 1,
  });
  await page.goto("/");
  await page.getByText("Try again").click();
  await expect(page.locator(".hero")).toBeVisible();
  await page.getByText("Use my location").click();
  await expect(page.getByText(/Location unavailable/)).toBeVisible();
});
