// The landing page (R60-R63), laid out as mockup A. Every figure comes from GET /api/dashboard,
// refetched each time the page opens.
import { parseISO } from "date-fns";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useDashboard } from "../api/hooks";
import type { Dashboard as DashboardData } from "../api/types";
import { DealForm } from "../components/DealForm";
import { FollowUpList } from "../components/FollowUpList";
import { LOST_COLOR, RevenueLineChart, WON_COLOR, WonLostBarChart } from "../components/dashboard/charts";
import { PipelineFunnel } from "../components/dashboard/PipelineFunnel";
import { RecentActivity } from "../components/dashboard/RecentActivity";
import { StatCard } from "../components/dashboard/StatCard";
import { formatLongDate, formatMoney, formatNumber, greeting, pluralize } from "../lib/format";

export function monthLabel(month: string): string {
  return parseISO(`${month}-01`).toLocaleDateString("en-US", { month: "long" });
}

export function headlineNotes(data: DashboardData) {
  const { headline, monthly } = data;
  const lastMonth = monthLabel(monthly[monthly.length - 2]?.month ?? data.today.slice(0, 7));
  const change = headline.won_change_percent;
  return {
    openNote: `${pluralize(headline.open_deal_count, "open deal")}`,
    changeText:
      change === null ? `Nothing won in ${lastMonth}` : `${change > 0 ? "+" : ""}${change}%`,
    changeDirection: change === null ? "none" : change < 0 ? "down" : "up",
    lastMonth,
    wonNote: `${formatNumber(headline.deals_won_last_month)} in ${lastMonth}, ${formatNumber(headline.deals_lost_this_month)} lost this month`,
  } as const;
}

export default function Dashboard() {
  const dashboard = useDashboard();
  const [adding, setAdding] = useState(false);
  const data = dashboard.data;
  const now = new Date();

  return (
    <>
      <header className="page-header dashboard-header">
        <div>
          <h1 className="greeting">{greeting(now)}. Here's how sales are going.</h1>
          <div className="muted">{formatLongDate(now)}</div>
        </div>
        <button type="button" className="button button-primary" onClick={() => setAdding(true)}>
          <Plus size={16} aria-hidden="true" /> Add deal
        </button>
      </header>

      {dashboard.error ? (
        <div className="error-box">Couldn't load the dashboard. Check the server is running, then refresh.</div>
      ) : !data ? (
        <div className="loading">Loading the dashboard</div>
      ) : (
        <DashboardBody data={data} />
      )}
      <DealForm open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

function DashboardBody({ data }: { data: DashboardData }) {
  const { headline } = data;
  const notes = headlineNotes(data);
  return (
    <>
      <div className="stats">
        <StatCard label="Open pipeline" value={formatMoney(headline.open_pipeline_cents)} note={notes.openNote} testId="stat-open-pipeline" />
        <StatCard
          label="Expected revenue"
          value={formatMoney(headline.expected_revenue_cents)}
          note="Value times probability of close"
          testId="stat-expected"
        />
        <StatCard
          label="Won this month"
          value={formatMoney(headline.won_this_month_cents)}
          unit="USD"
          testId="stat-won-month"
          note={
            notes.changeDirection === "none" ? (
              notes.changeText
            ) : (
              <>
                <span className={notes.changeDirection}>{notes.changeText}</span> on {notes.lastMonth}
              </>
            )
          }
        />
        <StatCard label="Deals won this month" value={formatNumber(headline.deals_won_this_month)} note={notes.wonNote} testId="stat-deals-won" />
      </div>

      <div className="dashboard-grid">
        <section className="panel card" aria-label="Revenue won, last 12 months">
          <div className="card-head">
            <h2>Revenue won, last 12 months</h2>
            <span className="muted">By close date</span>
          </div>
          <RevenueLineChart months={data.monthly} />
        </section>
        <section className="panel card" aria-label="Pipeline">
          <div className="card-head">
            <h2>Pipeline</h2>
            <span className="muted">Open deals by stage</span>
          </div>
          <PipelineFunnel rows={data.funnel} />
        </section>
      </div>

      <div className="dashboard-grid">
        <section className="panel card" aria-label="Deals won and lost per month">
          <div className="card-head">
            <h2>Deals won and lost per month</h2>
            <div className="legend" aria-hidden="true">
              <span>
                <i style={{ background: WON_COLOR }} />
                Won
              </span>
              <span>
                <i style={{ background: LOST_COLOR }} />
                Lost
              </span>
            </div>
          </div>
          <WonLostBarChart months={data.monthly} />
        </section>
        <section className="panel card" aria-label="Follow-ups">
          <div className="card-head">
            <h2>Follow-ups</h2>
            {data.follow_ups.overdue.length > 0 && <span className="muted">{data.follow_ups.overdue.length} overdue</span>}
          </div>
          <FollowUpList key={data.today + data.follow_ups.overdue.length} followUps={data.follow_ups} />
        </section>
      </div>

      <section className="panel card" aria-label="Recent activity">
        <div className="card-head">
          <h2>Recent activity</h2>
          <span className="muted">Latest 10</span>
        </div>
        <RecentActivity entries={data.recent_activity} />
      </section>
    </>
  );
}
