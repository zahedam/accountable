// Shapes the backend returns. Money is in cents; dates are YYYY-MM-DD; times are YYYY-MM-DDTHH:MM:SS.
import type { ContactStatus, Stage } from "../lib/deals";

export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};

export type Organization = {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type OrganizationRow = Organization & {
  contact_count: number;
  open_deal_count: number;
  open_pipeline_cents: number;
};

export type Contact = {
  id: number;
  first_name: string;
  last_name: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: ContactStatus;
  created_at: string;
  updated_at: string;
};

export type ContactPage = Page<Contact> & {
  status_counts: Record<ContactStatus | "all", number>;
};

export type Deal = {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  main_contact_id: number | null;
  main_contact_name: string | null;
  stage: Stage;
  value_cents: number;
  probability: number;
  expected_revenue_cents: number;
  close_date: string;
  position: number;
  is_late: boolean;
  created_at: string;
  updated_at: string;
};

export type OrganizationDetail = Organization & {
  contacts: Contact[];
  deals: Deal[];
  summary: {
    open_pipeline_cents: number;
    expected_revenue_cents: number;
    won_to_date_cents: number;
  };
};

export type ContactDetail = Contact & { deals: Deal[] };

export type UserActivityType = "note" | "call" | "email";
export type ActivityType = UserActivityType | "stage_change";

export type Activity = {
  id: number;
  type: ActivityType;
  contact_id: number | null;
  deal_id: number | null;
  contact_name: string | null;
  deal_name: string | null;
  deal_main_contact_name?: string | null;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  done: boolean;
  editable: boolean;
};

export type DeleteImpact = {
  organization: { name: string; contact_count: number; deal_count: number };
  contact: { name: string; deal_count: number; activity_count: number };
  deal: { name: string; activity_count: number };
};

export type PipelineColumn = { stage: Stage; deals: Deal[]; hidden_count: number };
export type PipelineBoard = { closed_days: string; columns: PipelineColumn[] };

export type FunnelRow = {
  stage: Stage;
  deal_count: number;
  value_cents: number;
  expected_revenue_cents: number;
  probability: number;
};

export type MonthResult = {
  month: string;
  label: string;
  revenue_won_cents: number;
  deals_won: number;
  deals_lost: number;
};

export type Dashboard = {
  today: string;
  headline: {
    open_pipeline_cents: number;
    open_deal_count: number;
    expected_revenue_cents: number;
    won_this_month_cents: number;
    won_last_month_cents: number;
    won_change_percent: number | null;
    deals_won_this_month: number;
    deals_won_last_month: number;
    deals_lost_this_month: number;
  };
  monthly: MonthResult[];
  funnel: FunnelRow[];
  follow_ups: { overdue: Activity[]; due_today: Activity[]; upcoming: Activity[] };
  recent_activity: Activity[];
};

export type OrganizationOption = { id: number; name: string };
export type ContactOption = {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  at_organization: boolean;
};
