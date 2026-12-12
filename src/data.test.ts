import "fake-indexeddb/auto";
import { beforeEach, test, expect } from "vitest";
import {
  day,
  db,
  creator,
  rank,
  removeCreator,
  saveLike,
  total,
  range,
  backup,
  restore,
  csv,
  snapshot,
  translator,
} from "./data";
const createdAt = new Date().toISOString();
const c = creator.parse({
  id: crypto.randomUUID(),
  nickname: "雪",
  createdAt,
  profileUrl: "",
  avatar: "",
  douyinId: "",
  note: "",
});
const r = {
  id: crypto.randomUUID(),
  creatorId: c.id,
  createdAt,
  quantity: 3,
  videoTitle: 'a,"b"',
  videoUrl: "",
  note: "",
  source: "manual",
};
beforeEach(async () => {
  await restore(backup([c], [r]), true);
});
test("create creator", async () => {
  await db.Creator.add({ ...c, id: crypto.randomUUID() });
  expect(await db.Creator.count()).toBe(2);
});
test("cascade", async () => {
  await removeCreator(c.id);
  expect(await snapshot()).toEqual({ Creator: [], LikeRecord: [] });
});
test("log likes", async () => {
  await saveLike({ ...r, id: crypto.randomUUID() });
  expect(await db.LikeRecord.count()).toBe(2);
});
test("sum", () => expect(total([r, r])).toBe(6));
test("rank", () =>
  expect(rank([{ ...c, id: "other" }, c], [r])[0].count).toBe(3));
test("local dates", () => {
  const d = day(new Date(createdAt));
  expect(range([r], d, d)).toHaveLength(1);
  expect(range([r], "2000", "2001")).toHaveLength(0);
});
test("edit", async () => {
  await saveLike({ ...r, quantity: 8 });
  expect(total((await snapshot()).LikeRecord)).toBe(8);
});
test("delete", async () => {
  await db.LikeRecord.bulkDelete([r.id]);
  expect(await db.LikeRecord.count()).toBe(0);
});
test("CSV escaping", () => expect(csv([c], [r])).toContain('"a,""b"""'));
test("merge by id", async () => {
  await restore(backup([c], [{ ...r, quantity: 5 }]), false);
  expect(total((await snapshot()).LikeRecord)).toBe(5);
});
test("JSON export", () =>
  expect(JSON.parse(JSON.stringify(backup([c], [r])))).toMatchObject({
    version: 1,
    Creator: [c],
    LikeRecord: [r],
  }));
test("restore", async () => {
  await removeCreator(c.id);
  await restore(backup([c], [r]), true);
  expect((await snapshot()).LikeRecord).toEqual([r]);
});
test("language", () =>
  expect([true, false].map((en) => translator(en)("赞", "Like"))).toEqual([
    "Like",
    "赞",
  ]));
test("persist across reopen", async () => {
  db.close();
  await db.open();
  expect(await db.Creator.get(c.id)).toEqual(c);
});
test("reject invalid backups before mutation", async () => {
  for (const data of [
    backup([], [r]),
    backup([c], [r, r]),
    backup([c], [{ ...r, quantity: -2 }]),
    backup([{ ...c, profileUrl: "javascript:alert(1)" }], []),
  ])
    expect(() => restore(data, true)).toThrow();
  expect((await snapshot()).LikeRecord).toEqual([r]);
});
test("reject orphan writes", async () => {
  await expect(
    saveLike({ ...r, creatorId: crypto.randomUUID() }),
  ).rejects.toThrow();
  expect(await db.LikeRecord.get(r.id)).toEqual(r);
});
