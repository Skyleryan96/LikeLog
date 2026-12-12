import { test, expect } from "@playwright/test";
test("mobile journal and offline restart", async ({
  page,
  context,
  browserName,
}) => {
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("./");
  await click("新增创作者");
  await page.locator("[name=nickname]").fill("Luna");
  await click("保存");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await click("记录点赞");
  await page.locator("[name=quantity]").fill("8");
  await click("保存");
  await expect(page.locator("strong").first()).toHaveText("8");
  await click("排行榜");
  await page.getByText("Luna").click();
  await expect(page.getByText("+8")).toBeVisible();
  await click("报告");
  await expect(page.locator(".recharts-responsive-container")).toHaveCount(5);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (browserName === "chromium") await context.setOffline(true);
  await page.reload();
  await click("历史");
  await click("编辑");
  await page.locator("[name=quantity]").fill("3");
  await click("保存");
  await expect(page.getByText("+3")).toBeVisible();
  await click("首页");
  await expect(page.locator("strong").first()).toHaveText("3");
  await click("设置");
  await click("English");
  await click("Use light");
  await page.reload();
  await click("History");
  await click("Select");
  await click("All");
  page.once("dialog", (dialog) => dialog.accept());
  await click("Delete (1)");
  await expect(page.getByText("No data yet")).toBeVisible();
});
