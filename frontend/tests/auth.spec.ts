import { expect, test } from "@playwright/test";

const password = "River!Quartz6821";

test("register, sign in, refresh expired access, update profile, restrict admin route, and sign out", async ({
  page,
}) => {
  const suffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const username = `film_fan_${suffix}`;
  const email = `film_fan_${suffix}@example.test`;

  await page.goto("/register");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("status")).toContainText("Your account is ready");
  await page.getByLabel("Email or username").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL(/\/profile$/);
  await expect(
    page.getByRole("heading", { name: "Your details." }),
  ).toBeVisible();
  const refreshBefore = (
    await page.context().cookies("http://localhost:8000")
  ).find((cookie) => cookie.name === "cinetrack_refresh")?.value;
  await page.context().addCookies([
    {
      name: "cinetrack_access",
      value: "expired-access-token",
      url: "http://localhost:8000",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Your details." }),
  ).toBeVisible();
  const refreshAfter = (
    await page.context().cookies("http://localhost:8000")
  ).find((cookie) => cookie.name === "cinetrack_refresh")?.value;
  expect(refreshAfter).toBeTruthy();
  expect(refreshAfter).not.toBe(refreshBefore);

  await page.getByLabel("First name").fill("Mira");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status")).toContainText("Profile saved");

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/app\/explore$/);

  await page.getByRole("link", { name: "Library" }).click();
  await expect(page).toHaveURL(/\/library$/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
});
