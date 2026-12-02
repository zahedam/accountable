// The dashboard's line and bar charts (Recharts). Brand colors carry identity; text stays in the text inks,
// every chart has a tooltip, and a table of the same figures for screen readers.
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import type { MonthResult } from "../../api/types";
import { formatMoney, formatMoneyShort } from "../../lib/format";

const AXIS_TICK = { fill: "var(--ink-muted)", fontFamily: "var(--mono)", fontSize: 11 };
const GRID_COLOR = "#e8eef0";
export const WON_COLOR = "#06d6a0";
export const LOST_COLOR = "#8fa5ac";

function monthName(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function ChartTooltip({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload as MonthResult;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{monthName(row.month)}</div>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className="chart-tooltip-row">
          <span className="chart-swatch" style={{ background: entry.color }} aria-hidden="true" />
          <span>{entry.name}</span>
          <b className="mono">{entry.dataKey === "revenue_won_cents" ? formatMoney(Number(entry.value)) : entry.value}</b>
        </div>
      ))}
    </div>
  );
}

function ChartTable({ caption, rows, columns }: { caption: string; rows: MonthResult[]; columns: [string, (row: MonthResult) => string][] }) {
  return (
    <table className="visually-hidden">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th>Month</th>
          {columns.map(([label]) => (
            <th key={label}>{label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.month}>
            <td>{monthName(row.month)}</td>
            {columns.map(([label, value]) => (
              <td key={label}>{value(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Round steps for the money axis ($100k, $250k, ...), four of them, covering the largest value. */
export function moneyAxisTicks(largestCents: number): number[] {
  const roughStep = Math.max(largestCents, 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= roughStep)!;
  return [0, 1, 2, 3, 4].map((index) => index * step);
}

/** Revenue won per month, last 12 months: Sea Green line with the dashboard's one soft area fill. */
export function RevenueLineChart({ months }: { months: MonthResult[] }) {
  const lastIndex = months.length - 1;
  // Put the latest figure where the line isn't: below the point when the line comes down into it.
  const falling = lastIndex > 0 && months[lastIndex - 1].revenue_won_cents > months[lastIndex].revenue_won_cents;
  const ticks = moneyAxisTicks(Math.max(...months.map((month) => month.revenue_won_cents)));
  return (
    <div className="chart" data-testid="revenue-chart">
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={months} margin={{ top: 24, right: 16, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={WON_COLOR} stopOpacity={0.22} />
              <stop offset="100%" stopColor={WON_COLOR} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID_COLOR} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <YAxis
            ticks={ticks}
            domain={[0, ticks[ticks.length - 1]]}
            tickFormatter={(value: number) => formatMoneyShort(value)}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            width={52}
          />
          <Tooltip content={ChartTooltip} cursor={{ stroke: "var(--sea-mist)", strokeWidth: 1 }} />
          <Area
            type="linear"
            dataKey="revenue_won_cents"
            name="Revenue won"
            stroke={WON_COLOR}
            strokeWidth={2}
            fill="url(#revenue-fill)"
            dot={(props: { cx?: number; cy?: number; index?: number }) =>
              props.index === lastIndex ? (
                <circle key="last" cx={props.cx} cy={props.cy} r={5} fill={WON_COLOR} stroke="#ffffff" strokeWidth={2} />
              ) : (
                <g key={props.index} />
              )
            }
            activeDot={{ r: 5, stroke: "#ffffff", strokeWidth: 2 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="revenue_won_cents"
              content={({ x, y, value, index }) =>
                index === lastIndex ? (
                  <text
                    x={Number(x) - 6}
                    y={falling ? Number(y) + 20 : Number(y) - 10}
                    textAnchor="end"
                    className="chart-direct-label"
                  >
                    {formatMoney(Number(value))}
                  </text>
                ) : null
              }
            />
          </Area>
        </AreaChart>
      </ResponsiveContainer>
      <ChartTable caption="Revenue won per month" rows={months} columns={[["Revenue won", (row) => formatMoney(row.revenue_won_cents)]]} />
    </div>
  );
}

/** Deals won per month, with deals lost alongside in grey. */
export function WonLostBarChart({ months }: { months: MonthResult[] }) {
  return (
    <div className="chart" data-testid="won-lost-chart">
      <ResponsiveContainer width="100%" height={380}>
        <BarChart data={months} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke={GRID_COLOR} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={AXIS_TICK} tickLine={false} axisLine={false} width={32} />
          <Tooltip content={ChartTooltip} cursor={{ fill: "rgba(7, 59, 76, 0.04)" }} />
          <Bar dataKey="deals_won" name="Won" fill={WON_COLOR} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
          <Bar dataKey="deals_lost" name="Lost" fill={LOST_COLOR} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
      <ChartTable
        caption="Deals won and lost per month"
        rows={months}
        columns={[
          ["Won", (row) => String(row.deals_won)],
          ["Lost", (row) => String(row.deals_lost)],
        ]}
      />
    </div>
  );
}
