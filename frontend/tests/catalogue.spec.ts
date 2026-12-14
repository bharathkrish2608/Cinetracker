import { expect, test } from "@playwright/test";

const envelope = (data: unknown) => ({ data, error: null });

test("homepage renders live catalogue shelves from the API", async ({
  page,
}) => {
  await page.route("**/api/v1/catalogue/**", async (route) => {
    const url = new URL(route.request().url());
    const title = url.pathname.includes("tv/")
      ? "Quiet Harbour"
      : "Paper Moons";
    await route.fulfill({
      json: envelope({
        page: 1,
        total_pages: 1,
        total_results: 1,
        results: [
          {
            id: title === "Paper Moons" ? 7101 : 7102,
            title,
            name: title,
            display_title: title,
            media_type: url.pathname.includes("tv/") ? "tv" : "movie",
            poster_url: null,
            vote_average: 7.4,
            release_date: "2024-04-05",
          },
        ],
      }),
    });
  });

  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Trending movies" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Popular movies" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Trending television" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Coming soon" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "This product uses the TMDB API but is not endorsed or certified by TMDB.",
    ),
  ).toBeVisible();
});

test("debounced search opens movie details and trailer", async ({ page }) => {
  await page.route("**/api/v1/catalogue/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/search/")) {
      expect(url.searchParams.get("query")).toBe("Harbour Light");
      await route.fulfill({
        json: envelope({
          page: 1,
          total_pages: 1,
          total_results: 1,
          results: [
            {
              id: 7201,
              title: "Harbour Light",
              display_title: "Harbour Light",
              media_type: "movie",
              poster_url: null,
              release_date: "2024-09-10",
            },
          ],
        }),
      });
      return;
    }
    if (url.pathname.includes("/trending/")) {
      await route.fulfill({
        json: envelope({
          page: 1,
          total_pages: 1,
          total_results: 0,
          results: [],
        }),
      });
      return;
    }
    if (url.pathname.endsWith("/credits/")) {
      await route.fulfill({
        json: envelope({
          cast: [],
          crew: [{ id: 2, name: "Ari North", job: "Director" }],
        }),
      });
      return;
    }
    if (url.pathname.endsWith("/videos/")) {
      await route.fulfill({
        json: envelope({
          id: 7201,
          results: [
            {
              key: "trailer7201",
              name: "Official Trailer",
              site: "YouTube",
              type: "Trailer",
              official: true,
            },
          ],
        }),
      });
      return;
    }
    await route.fulfill({
      json: envelope({
        id: 7201,
        title: "Harbour Light",
        display_title: "Harbour Light",
        original_title: "La lumière du port",
        overview: "A keeper finds a message carried in by the tide.",
        release_date: "2024-09-10",
        runtime: 108,
        vote_average: 8.1,
        genres: [{ id: 18, name: "Drama" }],
        poster_url: null,
        backdrop_url: null,
      }),
    });
  });

  await page.goto("/explore");
  await page.getByLabel("Search titles").fill("Harbour Light");
  await expect(
    page.getByRole("link", { name: "View Harbour Light" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "View Harbour Light" }).click();

  await expect(
    page.getByRole("heading", { name: "Harbour Light (2024)" }),
  ).toBeVisible();
  await expect(
    page.getByText("A keeper finds a message carried in by the tide."),
  ).toBeVisible();
  await expect(page.getByText("Ari North")).toBeVisible();
  await expect(page.getByTitle("Harbour Light official trailer")).toBeVisible();
});

test("TV detail displays seasons, episode count, dates, and status", async ({
  page,
}) => {
  await page.route("**/api/v1/catalogue/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/credits/")) {
      await route.fulfill({ json: envelope({ cast: [], crew: [] }) });
      return;
    }
    await route.fulfill({
      json: envelope({
        id: 7301,
        name: "Far Meridian",
        display_title: "Far Meridian",
        first_air_date: "2022-01-12",
        last_air_date: "2025-03-19",
        number_of_seasons: 4,
        number_of_episodes: 32,
        status: "Ended",
        overview: "A research crew charts an unknown coast.",
        vote_average: 7.6,
        genres: [{ id: 18, name: "Drama" }],
        poster_url: null,
        backdrop_url: null,
      }),
    });
  });

  await page.goto("/tv/7301");

  await expect(
    page.getByRole("heading", { name: "Far Meridian (2022)" }),
  ).toBeVisible();
  await expect(page.getByText("Returning", { exact: false })).not.toBeVisible();
  await expect(
    page.locator("dd").filter({ hasText: "2025-03-19" }),
  ).toBeVisible();
  await expect(page.locator("dd").filter({ hasText: "4" })).toBeVisible();
  await expect(page.locator("dd").filter({ hasText: "32" })).toBeVisible();
  await expect(page.locator("dd").filter({ hasText: "Ended" })).toBeVisible();
});
