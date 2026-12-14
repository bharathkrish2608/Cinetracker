import { expect, test } from "@playwright/test";

const password = "Velvet!Harbour8420";

async function registerAndLogin(page: import("@playwright/test").Page) {
  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const email = `dash_fan_${suffix}@example.test`;
  await page.goto("/register");
  await page.getByLabel("Username").fill(`dash_fan_${suffix}`);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 });

  await page.getByLabel("Email or username").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/profile$/, { timeout: 15_000 });
}

test("rate and review title, manage collection, and view personal dashboard statistics", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await registerAndLogin(page);

  await page.goto("/movie/11");
  await expect(page.getByRole("heading", { name: /Star Wars/ })).toBeVisible();

  await page.getByLabel("Your rating", { exact: true }).selectOption("9");
  await page
    .getByLabel("Personal review")
    .fill("Timeless adventure with memorable craft.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Update" })).toBeVisible();
  await expect(
    page.getByText("Timeless adventure with memorable craft."),
  ).toBeVisible();

  await page.goto("/collections");
  await page.getByLabel("Collection name").fill("Space Classics");
  await page.getByRole("button", { name: "Create collection" }).click();
  await expect(page.getByRole("heading", { name: "Space Classics" })).toBeVisible();
  await page.getByRole("link", { name: /Space Classics/ }).click();

  await page.getByLabel("TMDB ID").fill("11");
  await page.getByRole("button", { name: "Add title" }).click();
  await expect(page.getByText("Star Wars").first()).toBeVisible();

  await page.goto("/diary");
  await page.getByLabel("TMDB ID").fill("11");
  await page.getByLabel("Notes").fill("Dashboard verification watch.");
  await page.getByRole("button", { name: "Record viewing" }).click();
  await expect(page.getByText("Dashboard verification watch.")).toBeVisible();

  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Your viewing ledger." }),
  ).toBeVisible();
  await expect(page.getByText("9.0 / 10")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Star Wars/ }).first(),
  ).toBeVisible();
});
