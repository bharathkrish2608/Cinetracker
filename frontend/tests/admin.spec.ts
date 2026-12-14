import { expect, test } from "@playwright/test";

const envelope = (data: unknown) => ({ data, error: null });

test("admin overview, user management, and catalogue metadata management", async ({
  page,
}) => {
  let targetStatus: "ACTIVE" | "SUSPENDED" = "ACTIVE";
  let movieTitle = "Original Title";

  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const method = route.request().method();

    if (url.pathname.endsWith("/auth/csrf/")) {
      await route.fulfill({ json: envelope({ csrfToken: "test-csrf" }) });
      return;
    }
    if (url.pathname.endsWith("/auth/me/")) {
      await route.fulfill({
        json: envelope({
          user: {
            id: 1,
            username: "cinetrack-admin",
            email: "admin@cinetrack.local",
            first_name: "Admin",
            last_name: "User",
            role: "ADMIN",
            account_status: "ACTIVE",
            date_joined: "2026-01-01T00:00:00Z",
          },
        }),
      });
      return;
    }
    if (url.pathname.endsWith("/admin/stats/")) {
      await route.fulfill({
        json: envelope({
          totalUsers: 2,
          activeUsers: targetStatus === "ACTIVE" ? 2 : 1,
          suspendedUsers: targetStatus === "SUSPENDED" ? 1 : 0,
          adminUsers: 1,
          totalMovies: 1,
          totalTvShows: 0,
          totalLibraryEntries: 4,
          totalReviews: 2,
          recentUsers: [
            {
              id: 2,
              username: "mira_viewer",
              role: "USER",
              account_status: targetStatus,
              date_joined: "2026-12-10T10:00:00Z",
            },
          ],
        }),
      });
      return;
    }
    if (url.pathname.endsWith("/admin/users/")) {
      await route.fulfill({
        json: envelope({
          count: 1,
          results: [
            {
              id: 2,
              username: "mira_viewer",
              email: "mira@example.test",
              first_name: "Mira",
              last_name: "Vale",
              role: "USER",
              account_status: targetStatus,
              is_active: targetStatus === "ACTIVE",
              date_joined: "2026-12-10T10:00:00Z",
              last_login: null,
            },
          ],
        }),
      });
      return;
    }
    if (url.pathname.endsWith("/admin/users/2/")) {
      if (method === "PATCH") {
        const body = route.request().postDataJSON() as {
          account_status?: "ACTIVE" | "SUSPENDED";
        };
        if (body.account_status) targetStatus = body.account_status;
      }
      await route.fulfill({
        json: envelope({
          user: {
            id: 2,
            username: "mira_viewer",
            email: "mira@example.test",
            first_name: "Mira",
            last_name: "Vale",
            role: "USER",
            account_status: targetStatus,
            is_active: targetStatus === "ACTIVE",
            date_joined: "2026-12-10T10:00:00Z",
            last_login: null,
          },
          activity: {
            libraryCount: 3,
            watchHistoryCount: 2,
            reviewCount: 1,
            collectionCount: 1,
          },
        }),
      });
      return;
    }
    if (url.pathname.endsWith("/admin/catalogue/")) {
      await route.fulfill({
        json: envelope({
          count: 1,
          results: [
            {
              id: 10,
              media_type: "MOVIE",
              tmdb_id: 11,
              title: movieTitle,
              release_date: "1977-05-25",
              runtime: 121,
              number_of_seasons: null,
              status: "",
              vote_average: 8.2,
              poster_url: null,
              metadata_updated_at: "2026-12-12T12:00:00Z",
            },
          ],
        }),
      });
      return;
    }
    if (url.pathname.endsWith("/admin/catalogue/movie/10/")) {
      if (method === "PATCH") {
        const body = route.request().postDataJSON() as { title?: string };
        if (body.title) movieTitle = body.title;
      }
      await route.fulfill({
        json: envelope({
          item: {
            id: 10,
            media_type: "MOVIE",
            tmdb_id: 11,
            title: movieTitle,
            original_title: movieTitle,
            overview: "Space opera.",
            release_date: "1977-05-25",
            runtime: 121,
            original_language: "en",
            vote_average: "8.20",
            popularity: "50.0000",
            poster_path: "",
            poster_url: null,
            backdrop_path: "",
            genres: ["Adventure"],
            metadata_updated_at: "2026-12-12T12:00:00Z",
          },
        }),
      });
      return;
    }
    await route.fulfill({ status: 404, json: { data: null, error: null } });
  });

  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Platform overview." }),
  ).toBeVisible();
  await expect(page.getByText("mira_viewer")).toBeVisible();

  await page.getByRole("link", { name: "Users", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/users$/);
  await page.getByRole("button", { name: "Details" }).click();
  await expect(page.getByText("mira@example.test").nth(1)).toBeVisible();
  await page.getByRole("button", { name: "Suspend" }).click();
  await expect(page.getByRole("status")).toContainText("Updated mira_viewer");

  await page.getByRole("link", { name: "Catalogue", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/catalogue$/);
  await page.getByRole("button", { name: "Inspect / Edit" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Star Wars: A New Hope");
  await page.getByRole("button", { name: "Save metadata" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Saved metadata for Star Wars: A New Hope",
  );
});
