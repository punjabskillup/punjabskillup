import { expect, test } from "@playwright/test";

test("email authentication supports sign-in and account creation", async ({
  page,
}) => {
  await page.goto("/auth");

  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();

  await page.getByRole("tab", { name: "Create account" }).click();
  await expect(
    page.getByRole("heading", { name: "Create your account" }),
  ).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeVisible();
  await expect(page.getByLabel("I agree to the Terms and Privacy Policy")).toBeVisible();
});

test("forgot password route offers a safe return to sign-in", async ({
  page,
}) => {
  await page.goto("/auth/forgot-password");

  await expect(
    page.getByRole("heading", { name: "Forgot password?" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await page.getByRole("button", { name: "Back to sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
});

test("landing sign-in opens the current authentication experience", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in", exact: true }).click();

  await expect(page).toHaveURL(/\/auth\?mode=login$/);
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("landing join-free action opens account creation", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }),
  ).toBeVisible();
  const joinLink = page.locator(
    'header.navbar a.navbar-join-button[href="/auth?mode=signup"]',
  );
  await expect(joinLink).toBeVisible();
  await expect(joinLink).toHaveAttribute("href", "/auth?mode=signup");
  await joinLink.click();

  await expect(page).toHaveURL(/\/auth\?mode=signup$/);
  await expect(
    page.getByRole("heading", { name: "Create your account" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
});

test("signup resends verification for an existing unverified address", async ({
  page,
}) => {
  let resendRequested = false;
  await page.route("**/auth/v1/signup**", (route) =>
    route.fulfill({
      json: {
        user: { id: "existing-user", identities: [] },
        session: null,
      },
    }),
  );
  await page.route("**/auth/v1/resend**", (route) => {
    resendRequested = true;
    return route.fulfill({ json: {} });
  });

  await page.goto("/auth?mode=signup");
  await page.getByLabel("Full name").fill("Test Learner");
  await page.getByLabel("Email").fill("existing@example.com");
  await page.getByPlaceholder("At least 8 characters").fill("valid-test-password");
  await page.getByLabel("I agree to the Terms and Privacy Policy").check();
  await page.locator(".lms-auth-submit").click();

  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText(
    "new confirmation email is on its way",
  );
  expect(resendRequested).toBe(true);
});

test("signed-in learner can submit an instructor application", async ({
  page,
}) => {
  const email = process.env.ADMIN_SECURITY_TEST_USER_EMAIL;
  const password = process.env.ADMIN_SECURITY_TEST_USER_PASSWORD;
  test.skip(!email || !password, "Requires a local authenticated test user.");

  await page.goto("/auth");
  await page.getByPlaceholder("you@example.com").fill(email!);
  await page.getByPlaceholder("Your password").fill(password!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).not.toHaveURL(/\/auth/);

  await page.goto("/teach/apply");
  await expect(
    page.getByRole("heading", { name: "Share what you know" }),
  ).toBeVisible();
  await page
    .getByLabel("What subjects would you like to teach?")
    .fill("Applied mathematics");
  await page
    .getByLabel("Relevant teaching or professional experience")
    .fill("Five years of teaching experience.");
  await page
    .getByLabel("Why would you like to teach on PunjabSkillUp?")
    .fill("I want to help more learners build practical skills.");
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(
    page.getByRole("heading", { name: "Application submitted" }),
  ).toBeVisible();
});
