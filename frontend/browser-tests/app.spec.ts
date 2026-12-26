import { expect, test, type Page } from "@playwright/test";

const MESSAGES = [
  { text: "Absolutely loved it, best meal in years.", label: "positive" },
  { text: "The parcel is due on Tuesday.", label: "neutral" },
  { text: "Third time it broke. I want my money back.", label: "negative" },
  { text: "This is awful😡", label: "negative" },
];

function readShares(result: string): number[] {
  return ["Positive", "Neutral", "Negative"].map((label) =>
    Number(result.match(new RegExp(`${label}\\s*(\\d+\\.\\d)%`))?.[1]),
  );
}

async function openTab(page: Page, name: string) {
  await page.getByRole("tab", { name }).click();
  return page.getByRole("tabpanel", { name });
}

test("scores each message with three shares that add up to 100", async ({ page }) => {
  await page.goto("/");
  const result = page.getByLabel("Result", { exact: true });

  for (const { text, label } of MESSAGES) {
    await page.getByLabel("Text to analyse").fill(text);
    await expect(result).toContainText(`Reads ${label}`);
    const total = readShares(await result.innerText()).reduce((sum, share) => sum + share, 0);
    expect(total).toBeCloseTo(100, 5);
  }
});

test("scores the example messages as a batch", async ({ page }) => {
  await page.goto("/");
  const batch = await openTab(page, "Batch");

  await batch.getByRole("button", { name: "Examples" }).click();

  await expect(batch.getByRole("row").nth(10)).toContainText("%");
});

test("loads the example messages into the library's database", async ({ page }) => {
  await page.goto("/");
  const lab = await openTab(page, "Model lab");

  await lab.getByRole("button", { name: "Examples" }).click();

  await expect(lab).toContainText("30 passages");
});

test("keeps a long chart over time inside the page", async ({ page }) => {
  await page.goto("/");
  const batch = await openTab(page, "Batch");
  const rows = ["2026-10-05,Loved it", "2026-10-14,Never again"];

  await batch.locator("input[type=file]").setInputFiles({
    name: "reviews.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(["date,review", ...rows].join("\n")),
  });
  await batch.getByRole("button", { name: "Analyse 2 messages" }).click();
  await expect(batch.getByRole("group", { name: "Chart over time" })).toBeVisible();

  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(page.viewportSize()!.width);
});
