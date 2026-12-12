import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
  PieChart,
  Pie,
} from "recharts";
import { useState } from "react";
import {
  type Like,
  day,
  dateOf,
  shift,
  range,
  total,
  rank,
  translator,
} from "./data";
type Props = { rs: Like[]; t: ReturnType<typeof translator> };
const colors = [
  "#3ee1ed",
  "#588fff",
  "#b696ff",
  "#fa93b4",
  "#edb356",
  "#4cd7ac",
];
function group(rs: Like[], key: (r: Like) => string) {
  const values = new Map<string, number>();
  for (const r of rs)
    values.set(key(r), (values.get(key(r)) || 0) + r.quantity);
  return values;
}
type Point = { name: string; value: number; fill?: string };
function Chart({
  data,
  label,
  kind = "line",
}: {
  data: Point[];
  label: string;
  kind?: string;
}) {
  const horizontal = kind === "top";
  const tip = (
    <Tooltip
      contentStyle={{
        background: "var(--panel)",
        border: "1px solid var(--border)",
        borderRadius: 12,
      }}
      itemStyle={{ color: "var(--text)" }}
      cursor={{ stroke: "#53819a", fill: "#7192bb18" }}
    />
  );
  const grid = (
    <CartesianGrid
      vertical={false}
      stroke="var(--border)"
      strokeDasharray="4 5"
    />
  );
  const x = (
    <XAxis dataKey="name" minTickGap={24} tickLine={false} axisLine={false} />
  );
  const y = (
    <YAxis width={40} allowDecimals={false} tickLine={false} axisLine={false} />
  );
  return (
    <ResponsiveContainer
      width="100%"
      height={horizontal ? Math.max(150, data.length * 36) : 200}
    >
      {kind === "line" ? (
        <AreaChart data={data} margin={{ right: 16, top: 10 }}>
          <defs>
            <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#22d3ee" stopOpacity=".4" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
            </linearGradient>
          </defs>
          {grid}
          {x}
          {y}
          {tip}
          <Area
            type="monotone"
            name={label}
            dataKey="value"
            stroke="var(--accent)"
            strokeWidth={3}
            dot={data.length <= 7}
            fill="url(#area)"
          />
        </AreaChart>
      ) : kind === "pie" ? (
        <PieChart>
          <Pie
            data={data}
            name={label}
            dataKey="value"
            innerRadius={58}
            outerRadius={88}
            stroke="var(--panel)"
          />
          {tip}
        </PieChart>
      ) : (
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"}>
          {horizontal ? <XAxis type="number" allowDecimals={false} /> : x}
          {horizontal ? (
            <YAxis
              type="category"
              width={85}
              dataKey="name"
              tickFormatter={(s) => String(s).slice(0, 9)}
            />
          ) : (
            y
          )}
          {tip}
          <Bar
            name={label}
            dataKey="value"
            fill="var(--accent)"
            radius={5}
            maxBarSize={22}
          />
        </BarChart>
      )}
    </ResponsiveContainer>
  );
}
export function Trend({ rs, t }: Props) {
  const now = new Date(),
    today = day(now);
  const [period, set] = useState(7),
    [from, start] = useState(day(shift(now, -6))),
    [to, end] = useState(today);
  const a =
    period > 0
      ? day(shift(now, 1 - period))
      : period === 0 && rs.length
        ? dateOf(rs[rs.length - 1])
        : from;
  const b = period < 0 ? to : today;
  const monthly = Date.parse(b) - Date.parse(a) > 86400000 * 730;
  const counts = group(
    range(rs, a, b),
    monthly ? (r) => dateOf(r).slice(0, 7) : dateOf,
  );
  const data: Point[] = [];
  if (monthly) {
    for (const [name, value] of [...counts].sort()) data.push({ name, value });
  } else if (counts.size)
    for (let d = new Date(a + "T12:00"); day(d) <= b; d = shift(d, 1)) {
      const k = day(d);
      data.push({
        name: a.slice(0, 4) === b.slice(0, 4) ? k.slice(5) : k,
        value: counts.get(k) || 0,
      });
    }
  return (
    <section>
      <div className="row">
        <h2>{t("点赞趋势", "Like trend")}</h2>
        <select
          aria-label={t("周期", "Period")}
          value={period}
          onChange={(e) => set(+e.target.value)}
        >
          {[7, 30, 90, 0, -1].map((n) => (
            <option key={n} value={n}>
              {n > 0
                ? t("最近 " + n + " 天", "Last " + n + " days")
                : n === 0
                  ? t("全部历史", "All time")
                  : t("自定义", "Custom")}
            </option>
          ))}
        </select>
      </div>
      {period < 0 && (
        <div className="row">
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => start(e.target.value)}
          />
          <input
            type="date"
            value={to}
            min={from}
            max={today}
            onChange={(e) => end(e.target.value)}
          />
        </div>
      )}
      {monthly && (
        <small>
          {t("超过两年，按有记录的月份展示", "Over two years · active months")}
        </small>
      )}
      {data.length ? (
        <Chart data={data} label={t("点赞", "Likes")} />
      ) : (
        <p className="empty">
          {t("该时段暂无点赞记录", "No likes in this period")}
        </p>
      )}
    </section>
  );
}
export function Report({
  rs,
  t,
  rows,
}: Props & { rows: ReturnType<typeof rank> }) {
  const hour = group(rs, (r) => String(new Date(r.createdAt).getHours()));
  const month = group(rs, (r) => dateOf(r).slice(0, 7));
  const points = rows
    .filter((r) => r.count)
    .map((r, i) => ({ name: r.nickname, value: r.count, fill: colors[i % 6] }));
  const distribution = points.slice(0, 5);
  if (points.length > 5)
    distribution.push({
      name: t("其他", "Others"),
      value: points.slice(5).reduce((s, p) => s + p.value, 0),
      fill: colors[5],
    });
  const label = t("点赞", "Likes");
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section>
        <h2>{t("创作者分布", "Creator share")}</h2>
        <Chart kind="pie" label={label} data={distribution} />
        {distribution.map((p, i) => (
          <div key={i} className="row">
            <span>
              <b style={{ color: p.fill }}>● </b>
              {p.name}
            </span>
            {((100 * p.value) / total(rs)).toFixed(1)}%
          </div>
        ))}
      </section>
      <section>
        <h2>{t("每日时段分布", "Likes by hour")}</h2>
        <Chart
          kind="bar"
          label={label}
          data={Array.from({ length: 24 }, (_, i) => ({
            name: i + ":00",
            value: hour.get(String(i)) || 0,
          }))}
        />
      </section>
      <section>
        <h2>{t("月度统计", "Monthly likes")}</h2>
        <Chart
          kind="bar"
          label={label}
          data={[...month].sort().map(([name, value]) => ({ name, value }))}
        />
      </section>
      <section>
        <h2>TOP 10</h2>
        <Chart kind="top" label={label} data={points.slice(0, 10)} />
      </section>
    </div>
  );
}
