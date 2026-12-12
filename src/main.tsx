import { useState, useEffect, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { useLiveQuery } from "dexie-react-hooks";
import {
  House,
  Users,
  Trophy,
  History,
  Settings,
  Plus,
  Trash2,
  Pencil,
  Heart,
  CalendarDays,
  Clock,
  ChevronLeft,
  X,
  ChartNoAxesCombined,
} from "lucide-react";
import {
  db,
  creator,
  saveLike,
  removeCreator,
  backup,
  restore,
  snapshot,
  csv,
  day,
  shift,
  dateOf,
  total,
  range,
  rank,
  translator,
  type Creator,
  type Like,
} from "./data";
import { Trend, Report } from "./charts";
import "./style.css";
const localTime = (d: Date) => day(d) + "T" + d.toTimeString().slice(0, 8);
function download(content: string, ext: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], {
      type: ext === "csv" ? "text/csv;charset=utf-8" : "application/json",
    }),
  );
  a.download = "LikeLog-" + day(new Date()) + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function Avatar({ c }: { c: Creator }) {
  const [failed, set] = useState("");
  return c.avatar && failed !== c.avatar ? (
    <img
      referrerPolicy="no-referrer"
      className="avatar"
      src={c.avatar}
      alt=""
      onError={() => set(c.avatar)}
    />
  ) : (
    <span className="avatar">{Array.from(c.nickname)[0]}</span>
  );
}
function App() {
  const [en, english] = useState(localStorage.lang === "en"),
    [light, theme] = useState(localStorage.theme === "light");
  const t = translator(en);
  const [quickStart, startQuick] = useState(false);
  const [page, setPage] = useState(0),
    [detail, view] = useState(""),
    [editor, edit] = useState<"creator" | "like" | "">(""),
    [id, select] = useState("");
  const [query, search] = useState(""),
    [filter, by] = useState(""),
    [date, onDay] = useState(""),
    [sort, order] = useState(0),
    [batch, choose] = useState<string[] | null>(null);
  const [period, setPeriod] = useState(0),
    [replace, overwrite] = useState(false),
    [now, tick] = useState(new Date());
  useEffect(() => {
    const update = () => tick(new Date());
    const timer = setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  useEffect(() => {
    localStorage.lang = document.documentElement.lang = en ? "en" : "zh-CN";
    localStorage.theme = document.documentElement.className = light
      ? "light"
      : "dark";
    document.title = t("LikeLog · 赞迹", "LikeLog");
    document
      .querySelector("meta[name=theme-color]")
      ?.setAttribute("content", light ? "#f2f6fb" : "#080e1a");
  }, [en, light]);
  const data = useLiveQuery(snapshot, []);
  if (!data) return <p className="empty">LikeLog …</p>;
  const { Creator: cs, LikeRecord: rs } = data;
  const names = new Map(cs.map((c) => [c.id, c]));
  const c = names.get(detail),
    current = names.get(id),
    like = rs.find((r) => r.id === id);
  const today = day(now),
    week = day(shift(now, -((now.getDay() + 6) % 7))),
    month = today.slice(0, 8) + "01";
  const recent = (n: number) => day(shift(now, 1 - n));
  const all = total(rs),
    rows = rank(cs, rs);
  const titles = [
    t("首页", "Home"),
    t("创作者", "Creators"),
    t("排行榜", "Ranking"),
    t("历史", "History"),
    t("设置", "Settings"),
    t("点赞报告", "Like report"),
  ];
  const controls = [House, Users, Trophy, History, Settings];
  const cancel = t("取消", "Cancel"),
    save = t("保存", "Save"),
    del = t("删除", "Delete"),
    modify = t("编辑", "Edit"),
    add = t("新增创作者", "Add creator"),
    quick = t("记录点赞", "Add likes"),
    likes = t("点赞量", "Likes"),
    note = t("备注", "Note"),
    empty = t("暂无数据", "No data yet"),
    allCreators = t("全部创作者", "All creators");
  function go(n: number) {
    setPage(n);
    view("");
    search("");
    by("");
    onDay("");
    order(0);
    choose(null);
    window.scrollTo(0, 0);
  }
  function open(kind: typeof editor, key = "") {
    startQuick(false);
    select(key);
    edit(kind);
  }
  async function run(fn: () => Promise<unknown>) {
    try {
      await fn();
      tick(new Date());
    } catch {
      alert(
        t(
          "操作失败，请检查数据格式、网址或存储空间。",
          "Operation failed. Check data, URLs or available storage.",
        ),
      );
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      get = (k: string) => String(f.get(k) ?? "").trim();
    const fields = { id: id || crypto.randomUUID(), note: get("note") };
    void run(async () => {
      if (editor === "creator")
        await db.Creator.put(
          creator.parse({
            ...fields,
            nickname: get("nickname"),
            douyinId: get("douyinId"),
            profileUrl: get("profileUrl"),
            avatar: get("avatar"),
            createdAt: current?.createdAt || new Date().toISOString(),
          }),
        );
      else {
        const time = new Date(get("createdAt"));
        if (time > new Date())
          return alert(t("时间不能晚于现在", "Future times are not allowed"));
        await saveLike({
          ...fields,
          creatorId: get("creatorId"),
          quantity: +get("quantity"),
          videoTitle: get("videoTitle"),
          videoUrl: get("videoUrl"),
          createdAt:
            like && get("createdAt") === localTime(new Date(like.createdAt))
              ? like.createdAt
              : time.toISOString(),
          source: like?.source || "manual",
        });
      }
      if (quickStart) open("like");
      else edit("");
      choose(null);
    });
  }
  function remove(ids: string[]) {
    if (
      confirm(
        t(
          "永久删除 " + ids.length + " 条记录？",
          "Permanently delete " + ids.length + " entries?",
        ),
      )
    )
      void run(async () => {
        await db.LikeRecord.bulkDelete(ids);
        choose(null);
      });
  }
  const matches = (...values: string[]) =>
    values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const list = rows.filter((c) => matches(c.nickname, c.douyinId, c.note));
  if (sort === 1) list.sort((a, b) => a.nickname.localeCompare(b.nickname));
  if (sort === 2) list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const history = rs.filter(
    (r) =>
      (!filter || filter === r.creatorId) &&
      (!date || dateOf(r) === date) &&
      matches(
        names.get(r.creatorId)?.nickname || "",
        r.videoTitle,
        r.videoUrl,
        r.note,
      ),
  );
  if (sort) history.reverse();
  const searchBox = (
    <input
      type="search"
      placeholder={t("搜索", "Search")}
      value={query}
      onChange={(e) => {
        search(e.target.value);
        choose(null);
      }}
    />
  );
  const options = rows.map((r) => (
    <option key={r.id} value={r.id}>
      {r.nickname}
      {r.douyinId ? " · " + r.douyinId : ""}
    </option>
  ));
  function menu(items: string[], value: number, set: (n: number) => void) {
    return (
      <select
        aria-label={items[0]}
        value={value}
        onChange={(e) => set(+e.target.value)}
      >
        {items.map((s, i) => (
          <option key={i} value={i}>
            {s}
          </option>
        ))}
      </select>
    );
  }
  function metrics(labels: string[], values: (number | string)[]) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {labels.map((s, i) => {
          const Icon = [Heart, Clock, CalendarDays, Users][i];
          return (
            <section className="metric" key={s}>
              <small>
                <Icon size={16} />
                {s}
              </small>
              <strong>{values[i].toLocaleString()}</strong>
            </section>
          );
        })}
      </div>
    );
  }
  function people(items: typeof rows, sum = all, ranked = true) {
    return items.length ? (
      items.map((r, i) => (
        <button
          className="person"
          key={r.id}
          onClick={() => {
            view(r.id);
            window.scrollTo(0, 0);
          }}
        >
          {ranked && (
            <b
              className="place"
              style={{ color: ["#efb638", "#94abc9", "#cf8057"][i] }}
            >
              {i + 1}
            </b>
          )}
          <Avatar c={r} />
          <span className="grow text-left truncate">
            {r.nickname}
            {!ranked && <small>{r.douyinId}</small>}
          </span>
          <b>{r.count.toLocaleString()}</b>
          {ranked && page === 2 && (
            <small>{(sum ? (r.count * 100) / sum : 0).toFixed(1)}%</small>
          )}
        </button>
      ))
    ) : (
      <p className="empty">{empty}</p>
    );
  }
  function entries(items: Like[]) {
    return items.length ? (
      items.map((r) => (
        <article key={r.id} className="row">
          {batch && !c && (
            <input
              aria-label={r.videoTitle || likes}
              type="checkbox"
              checked={batch.includes(r.id)}
              onChange={(e) =>
                choose(
                  e.target.checked
                    ? [...batch, r.id]
                    : batch.filter((x) => x !== r.id),
                )
              }
            />
          )}
          <div className="grow min-w-0">
            <b>{names.get(r.creatorId)?.nickname}</b> <em>+{r.quantity}</em>
            <small>
              {new Date(r.createdAt).toLocaleString(en ? "en-US" : "zh-CN")}
            </small>
            {r.videoUrl ? (
              <a target="_blank" rel="noreferrer" href={r.videoUrl}>
                {r.videoTitle || t("视频", "Video")}
              </a>
            ) : (
              r.videoTitle
            )}
            <small>{r.note}</small>
          </div>
          {(!batch || c) && (
            <div className="flex">
              <button aria-label={modify} onClick={() => open("like", r.id)}>
                <Pencil />
              </button>
              <button aria-label={del} onClick={() => remove([r.id])}>
                <Trash2 />
              </button>
            </div>
          )}
        </article>
      ))
    ) : (
      <p className="empty">{empty}</p>
    );
  }
  const own = rs.filter((r) => r.creatorId === detail),
    sum = total(own);
  const scoped = period
    ? range(rs, ["", today, week, month, recent(30)][period], today)
    : rs;
  const addCreator = (
    <button className="primary" onClick={() => open("creator")}>
      <Plus />
      {add}
    </button>
  );
  function field(
    name: string,
    label: string,
    value = "",
    type = "text",
    required = false,
  ) {
    return (
      <label>
        {label}
        <input
          name={name}
          type={type}
          required={required}
          defaultValue={value}
          max={type === "number" ? 999999999 : undefined}
          min={
            type === "number"
              ? 1
              : type === "datetime-local"
                ? "1000-01-01T00:00"
                : undefined
          }
          step={type === "datetime-local" ? 1 : undefined}
        />
      </label>
    );
  }
  return (
    <>
      <main>
        <header className="row">
          <div className="flex items-center gap-2">
            <img width="36" src="/LikeLog/icon192.png" alt="" />
            LikeLog
          </div>
          <button onClick={() => go(5)}>
            <ChartNoAxesCombined />
            {t("报告", "Report")}
          </button>
        </header>
        {(c || page === 5) && (
          <button onClick={() => (c ? view("") : go(0))}>
            <ChevronLeft />
            {t("返回", "Back")}
          </button>
        )}
        {!c && (
          <div className="row">
            <h1>{titles[page]}</h1>
            {page === 1 ? (
              addCreator
            ) : page === 0 ? (
              <small>{today}</small>
            ) : null}
          </div>
        )}
        {c ? (
          <>
            <section>
              <div className="row">
                <Avatar c={c} />
                <h2 className="grow">{c.nickname}</h2>
                <button
                  aria-label={modify}
                  onClick={() => open("creator", detail)}
                >
                  <Pencil />
                </button>
                <button
                  aria-label={del}
                  onClick={() => {
                    if (
                      confirm(
                        t(
                          "删除创作者及其全部 " +
                            own.length +
                            " 条记录？无法撤销。",
                          "Permanently delete creator and all " +
                            own.length +
                            " entries?",
                        ),
                      )
                    )
                      void run(async () => {
                        await removeCreator(detail);
                        view("");
                        by("");
                      });
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              <small>{c.douyinId}</small>
              {c.profileUrl && (
                <a href={c.profileUrl} target="_blank" rel="noreferrer">
                  {t("个人主页", "Profile")}
                </a>
              )}
              <p>{c.note}</p>
              <button className="primary" onClick={() => open("like")}>
                {quick}
              </button>
            </section>
            {metrics(
              [
                likes,
                t("近7天", "7 days"),
                t("近30天", "30 days"),
                t("占比", "Share"),
              ],
              [
                sum,
                total(range(own, recent(7), today)),
                total(range(own, recent(30), today)),
                (all ? (100 * sum) / all : 0).toFixed(1) + "%",
              ],
            )}
            <Trend rs={own} t={t} />
            <section>
              <h2>{t("最近记录", "Recent entries")}</h2>
              {entries(own.slice(0, 10))}
            </section>
          </>
        ) : page === 0 ? (
          <>
            {metrics(
              [
                t("累计点赞", "Total likes"),
                t("今日", "Today"),
                t("本周", "This week"),
                titles[1],
              ],
              [
                all,
                total(range(rs, today, today)),
                total(range(rs, week, today)),
                cs.length,
              ],
            )}
            <Trend rs={rs} t={t} />
            <section>
              <div className="row">
                <h2>TOP 5</h2>
                <button onClick={() => go(2)}>{titles[2]} →</button>
              </div>
              {cs.length
                ? people(rows.filter((r) => r.count).slice(0, 5))
                : addCreator}
            </section>
            <button
              className="fab primary"
              aria-label={quick}
              onClick={() => {
                open(cs.length ? "like" : "creator");
                startQuick(!cs.length);
              }}
            >
              <Plus size={28} />
            </button>
          </>
        ) : page === 1 ? (
          <section>
            <div className="row">
              {searchBox}
              {menu(
                [likes, t("昵称", "Name"), t("最新添加", "Newest")],
                sort,
                order,
              )}
            </div>
            {people(list, all, false)}
          </section>
        ) : page === 2 ? (
          <section>
            {menu(
              [
                t("全部历史", "All time"),
                t("今日", "Today"),
                t("本周", "This week"),
                t("本月", "This month"),
                t("近30天", "30 days"),
              ],
              period,
              setPeriod,
            )}
            {people(
              rank(cs, scoped).filter((r) => r.count),
              total(scoped),
            )}
          </section>
        ) : page === 3 ? (
          <section>
            <div className="row">
              {searchBox}
              {menu(
                [t("最新优先", "Newest"), t("最早优先", "Oldest")],
                sort,
                order,
              )}
            </div>
            <div className="row">
              <input
                aria-label={t("日期", "Date")}
                type="date"
                value={date}
                onChange={(e) => {
                  onDay(e.target.value);
                  choose(null);
                }}
              />
              <select
                aria-label={allCreators}
                value={filter}
                onChange={(e) => {
                  by(e.target.value);
                  choose(null);
                }}
              >
                <option value="">{allCreators}</option>
                {options}
              </select>
            </div>
            <div className="flex flex-wrap">
              <button onClick={() => go(3)}>{t("重置", "Reset")}</button>
              <button onClick={() => choose(batch ? null : [])}>
                {batch ? cancel : t("批量管理", "Select")}
              </button>
              {batch && (
                <>
                  <button onClick={() => choose(history.map((r) => r.id))}>
                    {t("全选", "All")}
                  </button>
                  <button
                    disabled={!batch.length}
                    onClick={() => remove(batch)}
                  >
                    {del} ({batch.length})
                  </button>
                </>
              )}
            </div>
            {entries(history)}
          </section>
        ) : page === 5 ? (
          rs.length ? (
            <>
              <Trend rs={rs} t={t} />
              <Report rows={rows} rs={rs} t={t} />
            </>
          ) : (
            <section>{empty}</section>
          )
        ) : (
          <>
            <section>
              <div className="row">
                {t("语言", "Language")}
                <button onClick={() => english(!en)}>
                  {en ? "简体中文" : "English"}
                </button>
              </div>
              <div className="row">
                {t("外观", "Appearance")}
                <button onClick={() => theme(!light)}>
                  {light
                    ? t("切换深色", "Use dark")
                    : t("切换浅色", "Use light")}
                </button>
              </div>
            </section>
            <section>
              <h2>{t("数据管理", "Manage data")}</h2>
              <p>
                {t(
                  "数据仅保存在本机，不会自动同步。清理浏览器数据可能导致丢失，请定期备份。",
                  "Local only. No automatic sync. Clearing browser data can erase entries. Back up regularly.",
                )}
              </p>
              <div className="flex flex-wrap">
                <button
                  onClick={() =>
                    download(JSON.stringify(backup(cs, rs), null, 2), "json")
                  }
                >
                  {t("备份 JSON", "Back up JSON")}
                </button>
                <button onClick={() => download(csv(cs, rs), "csv")}>
                  {t("导出 CSV", "Export CSV")}
                </button>
              </div>
              {menu(
                [t("合并", "Merge"), t("覆盖", "Replace")],
                Number(replace),
                (n) => overwrite(!!n),
              )}
              <label>
                {t("导入 / 恢复 JSON", "Import / restore JSON")}
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (
                      file &&
                      confirm(
                        replace
                          ? t("用备份替换全部数据？", "Replace all data?")
                          : t(
                              "合并数据？同一 ID 以备份为准。",
                              "Merge? Backup wins for matching IDs.",
                            ),
                      )
                    )
                      void run(async () => {
                        await restore(JSON.parse(await file.text()), replace);
                        alert(t("恢复成功", "Restored"));
                      });
                  }}
                />
              </label>
              <button
                className="danger"
                onClick={() => {
                  if (
                    confirm(t("清空全部数据？", "Erase all data?")) &&
                    confirm(
                      t(
                        "无法撤销，确认清空？",
                        "This cannot be undone. Confirm?",
                      ),
                    )
                  )
                    void run(() => restore(backup([], []), true));
                }}
              >
                {t("清空数据", "Erase data")}
              </button>
            </section>
            <section>
              <h2>LikeLog v1.0.0</h2>
              <p>
                {t(
                  "在 iPhone Safari 打开网站，轻点分享 → 添加到主屏幕。首次从主屏幕联网打开，完成缓存后即可离线使用。",
                  "Open in iPhone Safari. Tap Share → Add to Home Screen. Launch online once from Home Screen to cache for offline use.",
                )}
              </p>
            </section>
          </>
        )}
      </main>
      <nav>
        {controls.map((Icon, i) => (
          <button
            key={i}
            className={page === i ? "active" : ""}
            onClick={() => go(i)}
          >
            <Icon />
            {titles[i]}
          </button>
        ))}
      </nav>
      {editor && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => edit("")}
        >
          <form onSubmit={submit}>
            <div className="row">
              <h2>{id ? modify : editor === "creator" ? add : quick}</h2>
              <button
                type="button"
                aria-label={cancel}
                onClick={() => edit("")}
              >
                <X />
              </button>
            </div>
            {quickStart && (
              <p>
                {t(
                  "先创建一位创作者，随后记录点赞。",
                  "Create a creator first, then log likes.",
                )}
              </p>
            )}
            {editor === "creator" ? (
              <>
                {field(
                  "nickname",
                  t("昵称", "Nickname"),
                  current?.nickname,
                  "text",
                  true,
                )}
                {field("douyinId", t("抖音号", "Douyin ID"), current?.douyinId)}
                {field(
                  "profileUrl",
                  t("主页链接", "Profile URL"),
                  current?.profileUrl,
                  "url",
                )}
                {field(
                  "avatar",
                  t("头像链接", "Avatar URL"),
                  current?.avatar,
                  "url",
                )}
              </>
            ) : (
              <>
                <label>
                  {titles[1]}
                  <select
                    required
                    name="creatorId"
                    defaultValue={like?.creatorId || detail || rows[0]?.id}
                  >
                    {options}
                  </select>
                </label>
                {field(
                  "quantity",
                  likes,
                  String(like?.quantity || 1),
                  "number",
                  true,
                )}
                {field(
                  "videoTitle",
                  t("视频标题", "Video title"),
                  like?.videoTitle,
                )}
                {field(
                  "videoUrl",
                  t("视频链接", "Video URL"),
                  like?.videoUrl,
                  "url",
                )}
                {field(
                  "createdAt",
                  t("点赞时间", "Time"),
                  localTime(like ? new Date(like.createdAt) : new Date()),
                  "datetime-local",
                  true,
                )}
              </>
            )}
            {field("note", note, current?.note || like?.note)}
            <button className="primary w-full" type="submit">
              {save}
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
