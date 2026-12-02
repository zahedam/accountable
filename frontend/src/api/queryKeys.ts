// Query keys, grouped so a change can refresh everything that might show it.
export type ListQuery = {
  q?: string;
  sort?: string;
  order?: "asc" | "desc";
  page?: number;
  page_size?: number;
  status?: string;
  stage?: string;
};

export const queryKeys = {
  organizations: ["organizations"] as const,
  organizationList: (query: ListQuery) => ["organizations", "list", query] as const,
  organization: (id: number) => ["organizations", "detail", id] as const,
  organizationOptions: (q: string) => ["organizations", "options", q] as const,
  industries: ["organizations", "industries"] as const,

  contacts: ["contacts"] as const,
  contactList: (query: ListQuery) => ["contacts", "list", query] as const,
  contact: (id: number) => ["contacts", "detail", id] as const,
  contactTimeline: (id: number) => ["contacts", "timeline", id] as const,
  contactOptions: (q: string, organizationId: number | null) => ["contacts", "options", q, organizationId] as const,

  deals: ["deals"] as const,
  dealList: (query: ListQuery) => ["deals", "list", query] as const,
  deal: (id: number) => ["deals", "detail", id] as const,
  dealTimeline: (id: number) => ["deals", "timeline", id] as const,

  pipeline: ["pipeline"] as const,
  pipelineBoard: (closedDays: string) => ["pipeline", closedDays] as const,

  dashboard: ["dashboard"] as const,

  deleteImpact: (kind: string, id: number) => ["delete-impact", kind, id] as const,
};

/** Everything a record change can affect. Refetching is cheap, and stale figures would mislead. */
export const everythingAffectedByChanges = [
  queryKeys.organizations,
  queryKeys.contacts,
  queryKeys.deals,
  queryKeys.pipeline,
  queryKeys.dashboard,
];
