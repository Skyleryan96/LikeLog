import Dexie, { type Table } from "dexie";
import { z } from "zod";
const link = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);
const base = {
  id: z.uuid(),
  createdAt: z.iso
    .datetime()
    .refine(
      (s) => Date.parse(s) <= Date.now() && new Date(s).getFullYear() >= 1000,
    )
    .transform((s) => new Date(s).toISOString()),
  note: z.string(),
};
export const creator = z.strictObject({
  ...base,
  nickname: z.string().trim().min(1),
  douyinId: z.string(),
  profileUrl: link,
  avatar: link,
});
export const record = z.strictObject({
  ...base,
  creatorId: z.uuid(),
  quantity: z.int().positive().max(999999999),
  videoTitle: z.string(),
  videoUrl: link,
  source: z.string().min(1),
});
export type Creator = z.infer<typeof creator>;
export type Like = z.infer<typeof record>;
export const db = new Dexie("LikeLog") as Dexie & {
  Creator: Table<Creator, string>;
  LikeRecord: Table<Like, string>;
};
db.version(1).stores({
  Creator: "id,nickname",
  LikeRecord: "id,creatorId,createdAt",
});
export function saveLike(value: Like) {
  const item = record.parse(value);
  return db.transaction("rw", db.tables, async () => {
    if (!(await db.Creator.get(item.creatorId))) throw Error("Missing creator");
    await db.LikeRecord.put(item);
  });
}
export function removeCreator(id: string) {
  return db.transaction("rw", db.tables, async () => {
    await db.LikeRecord.where("creatorId").equals(id).delete();
    await db.Creator.delete(id);
  });
}
export async function snapshot() {
  return db.transaction("r", db.tables, async () => ({
    Creator: await db.Creator.toArray(),
    LikeRecord: await db.LikeRecord.orderBy("createdAt").reverse().toArray(),
  }));
}
export function backup(Creator: Creator[], LikeRecord: Like[]) {
  return {
    version: 1 as const,
    backupTime: new Date().toISOString(),
    Creator,
    LikeRecord,
  };
}
const schema = z
  .strictObject({
    version: z.literal(1),
    backupTime: z.iso.datetime(),
    Creator: z.array(creator),
    LikeRecord: z.array(record),
  })
  .refine((v) => {
    const ids = new Set(v.Creator.map((c) => c.id));
    return (
      ids.size === v.Creator.length &&
      new Set(v.LikeRecord.map((r) => r.id)).size === v.LikeRecord.length &&
      v.LikeRecord.every((r) => ids.has(r.creatorId))
    );
  });
export function restore(raw: unknown, replace: boolean) {
  const data = schema.parse(raw);
  return db.transaction("rw", db.tables, async () => {
    if (replace) {
      await db.LikeRecord.clear();
      await db.Creator.clear();
    }
    await db.Creator.bulkPut(data.Creator);
    await db.LikeRecord.bulkPut(data.LikeRecord);
  });
}
export function csv(cs: Creator[], rs: Like[]) {
  const names = new Map(cs.map((c) => [c.id, c.nickname]));
  const quote = (v: unknown) =>
    '"' +
    String(v)
      .replace(/^[\s]*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  return (
    "\uFEFF" +
    [
      [
        "id",
        "creatorId",
        "nickname",
        "quantity",
        "createdAt",
        "videoTitle",
        "videoUrl",
        "note",
        "source",
      ],
      ...rs.map((r) => [
        r.id,
        r.creatorId,
        names.get(r.creatorId),
        r.quantity,
        r.createdAt,
        r.videoTitle,
        r.videoUrl,
        r.note,
        r.source,
      ]),
    ]
      .map((row) => row.map(quote).join(","))
      .join("\r\n")
  );
}
export const day = (d: Date) =>
  [
    String(d.getFullYear()).padStart(4, "0"),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export function shift(d: Date, n: number) {
  const date = new Date(d);
  date.setDate(d.getDate() + n);
  return date;
}
export const dateOf = (r: Like) => day(new Date(r.createdAt));
export const range = (rs: Like[], start: string, end: string) =>
  rs.filter((r) => dateOf(r) >= start && dateOf(r) <= end);
export const total = (rs: Like[]) => rs.reduce((s, r) => s + r.quantity, 0);
export function rank(cs: Creator[], rs: Like[]) {
  const counts = new Map<string, number>();
  for (const r of rs)
    counts.set(r.creatorId, (counts.get(r.creatorId) || 0) + r.quantity);
  return cs
    .map((c) => ({ ...c, count: counts.get(c.id) || 0 }))
    .sort((a, b) => b.count - a.count || a.nickname.localeCompare(b.nickname));
}
export const translator = (en: boolean) => (zh: string, english: string) =>
  en ? english : zh;
