/*
 * Selenium smoke test. Drives a real (headless) Chrome against a running Acadify and checks the pages that
 * need no database: the sign-in page and the sign-in gate in front of the dashboards.
 *
 *   npm run build && npm run start -- --port 3100     (in one terminal)
 *   npm run test:e2e                                   (in another)
 *
 * Set E2E_BASE_URL to point somewhere else (default http://localhost:3100).
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const WAIT = 20_000;

describe("Acadify in a real browser", () => {
  let driver;

  before(async () => {
    const options = new chrome.Options().addArguments("--headless=new", "--no-sandbox", "--disable-gpu", "--window-size=1280,900");
    driver = await new Builder().forBrowser("chrome").setChromeOptions(options).build();
  });

  after(async () => {
    await driver?.quit();
  });

  it("shows the sign-in form with email and password fields", async () => {
    await driver.get(`${BASE}/login`);
    assert.match(await driver.getTitle(), /Sign In.*Acadify/);

    const email = await driver.wait(until.elementLocated(By.css('input[name="email"]')), WAIT);
    assert.ok(await email.isDisplayed(), "email field is visible");

    const password = await driver.findElement(By.css('input[type="password"]'));
    assert.ok(await password.isDisplayed(), "password field is visible");
  });

  it("lets the user type into the sign-in form", async () => {
    await driver.get(`${BASE}/login`);
    const email = await driver.wait(until.elementLocated(By.css('input[name="email"]')), WAIT);
    await email.sendKeys("teacher@example.com");
    assert.equal(await email.getAttribute("value"), "teacher@example.com");
  });

  it("sends a signed-out visitor from the dashboard to the sign-in page", async () => {
    await driver.get(`${BASE}/dashboard`);
    await driver.wait(until.urlContains("/login"), WAIT);
    assert.match(await driver.getCurrentUrl(), /\/login/);
  });

  it("sends a signed-out visitor from the super admin console to the sign-in page", async () => {
    await driver.get(`${BASE}/admin`);
    await driver.wait(until.urlContains("/login"), WAIT);
    assert.match(await driver.getCurrentUrl(), /\/login/);
  });

  it("serves the legal pages without signing in", async () => {
    await driver.get(`${BASE}/privacy`);
    const heading = await driver.wait(until.elementLocated(By.css("h1")), WAIT);
    assert.ok((await heading.getText()).trim().length > 0, "privacy page has a heading");
  });
});
