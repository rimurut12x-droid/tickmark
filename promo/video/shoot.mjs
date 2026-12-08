// Captures real screenshots of Tickmark running on the demo Jira site for the video.
// Reuses the signed-in Chrome profile made by login.mjs (kept in /tmp, never in the repo).
import { chromium } from "playwright";

const SITE = "https://tickmark-dev.atlassian.net";
const PROJECT_PAGE = `${SITE}/jira/software/projects/PAY/apps/05411e8e-a074-4b6b-9687-73d5a0ff3281/a3153dbd-3cdc-4004-8015-a288505a7592`;
const OUT = "public/shots";
const only = process.argv[2];

const ctx = await chromium.launchPersistentContext("/tmp/tickmark-chrome-profile", {
  channel: "chrome", headless: false, viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2, timezoneId: "UTC",
});
const page = ctx.pages()[0] || (await ctx.newPage());
// Wait (up to 10 min) until this window is signed in to the demo site.
await page.goto(SITE + "/jira/projects");
for (let i = 0; ; i++) {
  const pages = ctx.pages();
  let ok = false;
  for (const pg of pages) {
    if (!pg.url().startsWith(SITE)) continue;
    ok = await pg.evaluate(async () => (await fetch("/rest/api/3/myself", { headers: { Accept: "application/json" } })).ok).catch(() => false);
    if (ok) break;
  }
  if (ok) break;
  if (i === 0) console.log("Sign in in the Chrome window (tick Remember me). Waiting...");
  if (i % 5 === 0) console.log("pages:", ctx.pages().map((pg) => pg.url().slice(0, 70)).join(" | "));
  if (i > 300) throw new Error("Timed out waiting for sign-in");
  await page.waitForTimeout(2000);
}
console.log("Signed in, capturing.");
const shot = async (name) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log("shot", name);
};
const app = () => page.frameLocator('iframe[title^="Embedded app content"]').first();

async function openPanel(key) {
  await page.goto(`${SITE}/browse/${key}`);
  await page.getByRole("heading", { level: 1 }).first().waitFor({ timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2500);
  if (!(await page.locator('iframe[title^="Embedded app content"]').count())) {
    await page.getByRole("button", { name: "View app actions" }).first().click();
    await page.getByRole("menuitem", { name: /Tickmark audit check/ }).click();
  }
  await app().getByText(/audit attributes clear/).waitFor({ timeout: 45000 });
  await page.waitForTimeout(800);
}

async function scrollPanelTo(text, offset = 140) {
  const el = app().getByText(text).first();
  await el.evaluate((n, off) => {
    // scroll the outer issue view so the element sits near the top
    n.scrollIntoView({ block: "start" });
  }, offset).catch(() => {});
  const frame = page.locator('iframe[title^="Embedded app content"]').first();
  await frame.evaluate((f) => f.scrollIntoView({ block: "start" }));
  await page.mouse.wheel(0, -offset);
  await page.waitForTimeout(600);
}

if (!only || only === "project") {
  await page.goto(PROJECT_PAGE);
  await page.getByRole("tab", { name: "Test a sample" }).waitFor({ timeout: 45000 });
  await page.getByLabel("Seed").fill("Q4-FY26");
  await shot("project-form");
  await page.getByRole("button", { name: "Draw sample and test" }).click();
  await page.getByText(/Tested PAY-|Sampled \d+ of/).first().waitFor({ timeout: 30000 });
  await shot("project-progress");
  await page.getByRole("button", { name: "File workpaper in Jira" }).waitFor({ timeout: 90000 });
  await page.getByText("Population", { exact: true }).first().scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 380);
  await shot("project-results");
  await page.getByRole("heading", { name: "Exceptions" }).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 260);
  await shot("project-exceptions");
  await page.getByRole("button", { name: "File workpaper in Jira" }).click();
  await page.getByText("Workpaper filed").waitFor({ timeout: 45000 });
  await page.getByText("Workpaper filed").scrollIntoViewIfNeeded();
  await shot("project-workpaper");
  const link = await page.getByText("Workpaper filed").locator("xpath=..").getByRole("link").first().getAttribute("href").catch(() => null);
  await page.getByRole("tab", { name: "Sign-off ledger" }).click();
  await page.getByText(/Ledger intact|Ledger broken/).waitFor({ timeout: 30000 });
  await page.mouse.wheel(0, -2000);
  await shot("project-ledger");
  await page.getByRole("tab", { name: "Method" }).click();
  await page.getByText("Default sample sizes").waitFor();
  await shot("project-method");
  if (link) {
    await page.goto(link.startsWith("http") ? link : SITE + link);
    await page.waitForTimeout(6000);
    await shot("workpaper-issue");
    await page.mouse.wheel(0, 500);
    await shot("workpaper-issue-2");
  }
}

if (!only || only === "panels") {
  await openPanel("PAY-1");
  await scrollPanelTo("A. Authorized");
  await shot("panel-clean");
  await openPanel("PAY-9");
  await scrollPanelTo("A. Authorized");
  await shot("panel-scope");
  await openPanel("PAY-14");
  await scrollPanelTo("Who touched this change");
  await shot("panel-blocked");
  await openPanel("PAY-13");
  await scrollPanelTo("Who touched this change");
  const box = app().getByLabel("What did you review?");
  if (await box.count()) {
    await box.fill("Reviewed threshold change with Treasury; rollback is a config flip.");
    await shot("panel-signoff-typed");
    await app().getByRole("button", { name: "Sign off this change" }).click();
    await app().getByText(/Sign-off sealed/).waitFor({ timeout: 45000 });
    await scrollPanelTo("Independent sign-off", 300);
    await shot("panel-signoff-done");
  }
}

await ctx.close();
