// Opens a real Chrome window so the owner can sign in to the demo Jira site once.
// The profile lives in /tmp (never in the repo); shoot.mjs reuses it headless.
import { chromium } from "playwright";

const SITE = "https://tickmark-dev.atlassian.net";
const ctx = await chromium.launchPersistentContext("/tmp/tickmark-chrome-profile", {
  channel: "chrome", headless: false, viewport: { width: 1400, height: 900 },
});
const page = ctx.pages()[0] || (await ctx.newPage());
await page.goto(SITE + "/jira/projects");
console.log("Sign in in the Chrome window. Waiting...");
for (let i = 0; i < 300; i++) {
  const ok = await page.evaluate(async () => {
    try { return (await fetch("/rest/api/3/myself", { headers: { Accept: "application/json" } })).ok; } catch { return false; }
  }).catch(() => false);
  if (ok && page.url().startsWith("https://tickmark-dev.atlassian.net")) { console.log("Signed in."); break; }
  await page.waitForTimeout(2000);
}
await ctx.close();
