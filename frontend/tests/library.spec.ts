import { expect, test } from "@playwright/test";

const password = "Lantern!Quartz7351";

async function registerAndLogin(page: import("@playwright/test").Page) {
  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  await page.goto("/register");
  await page.getByLabel("Username").fill(`library_fan_${suffix}`);
  await page
    .getByLabel("Email", { exact: true })
    .fill(`library_fan_${suffix}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page
    .getByLabel("Email or username")
    .fill(`library_fan_${suffix}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

test("add and update a movie, add TV, record viewing, refresh library and diary", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await registerAndLogin(page);

  await page.goto("/movie/11");
  await expect(page.getByRole("heading", { name: /Star Wars/ })).toBeVisible();
  await page.getByRole("button", { name: "Add to library" }).click();
  await expect(page.getByLabel("Library status")).toHaveValue("WANT_TO_WATCH");
  await page.getByLabel("Library status").selectOption("WATCHED");
  await expect(page.getByLabel("Library status")).toHaveValue("WATCHED");

  await page.goto("/tv/1399");
  await expect(
    page.getByRole("heading", { name: /Game of Thrones/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add to library" }).click();
  await expect(page.getByLabel("Library status")).toHaveValue("WANT_TO_WATCH");

  await page.goto("/diary");
  await page.getByLabel("TMDB ID").fill("11");
  await page.getByLabel("Notes").fill("Watched on the family cinema night.");
  await page.getByRole("button", { name: "Record viewing" }).click();
  await expect(
    page.getByText("Watched on the family cinema night."),
  ).toBeVisible();

  await page.goto("/library");
  await expect(page.getByText("Star Wars").first()).toBeVisible();
  await expect(page.getByText("Game of Thrones").first()).toBeVisible();

  await page.reload();
  await expect(page.getByText("Star Wars").first()).toBeVisible();
  await expect(page.getByText("Game of Thrones").first()).toBeVisible();

  await page.goto("/diary");
  await page.reload();
  await expect(
    page.getByText("Watched on the family cinema night."),
  ).toBeVisible();
});
