import { test, expect } from "@playwright/test";
test("first entry, backdate, offline creation and cascade", async ({
  page,
  context,
  browserName,
}) => {
  const click = async (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await page.goto("./");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (browserName === "chromium") {
    await context.setOffline(true);
    await page.reload();
  }
  await click("记录点赞");
  await page.locator("[name=nickname]").fill("A");
  await click("保存");
  await page.locator("[name=createdAt]").fill("2023-01-02T10:30");
  await click("保存");
  await expect(page.locator("strong").first()).toHaveText("1");
  await expect(page.locator("strong").nth(1)).toHaveText("0");
  await page.locator("select").selectOption("0");
  await expect(page.locator(".recharts-responsive-container")).toBeVisible();
  await click("排行榜");
  await expect(page.getByText("100.0%")).toBeVisible();
  await click("创作者");
  await page.locator(".person").click();
  await page.getByLabel("编辑", { exact: true }).first().click();
  await page.locator("[name=nickname]").fill("Renamed");
  await click("保存");
  await expect(page.getByRole("heading", { name: "Renamed" })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("删除", { exact: true }).first().click();
  await click("历史");
  await expect(page.getByText("暂无数据")).toBeVisible();
});
